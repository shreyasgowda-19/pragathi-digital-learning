import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { normalizeRole } from "@/lib/auth";

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : null;

    if (!token) {
      return NextResponse.json(
        { error: "You must be logged in as a Super Admin." },
        { status: 401 }
      );
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    if (!url || !publishableKey) {
      return NextResponse.json(
        { error: "Supabase environment variables are missing." },
        { status: 500 }
      );
    }

    // Authenticated client scoped to the requesting Super Admin's JWT (enforces RLS).
    const superAdminClient = createClient(url, publishableKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    });

    const { data: authData, error: authError } =
      await superAdminClient.auth.getUser(token);

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: "Invalid or expired login session." },
        { status: 401 }
      );
    }

    const { data: callerProfile, error: callerProfileError } =
      await superAdminClient
        .from("profiles")
        .select("id, role, is_active")
        .eq("id", authData.user.id)
        .maybeSingle();

    if (
      callerProfileError ||
      !callerProfile ||
      normalizeRole(callerProfile.role) !== "Super Admin" ||
      callerProfile.is_active === false
    ) {
      return NextResponse.json(
        { error: "Only an active Super Admin can register a school." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const schoolName = String(body.schoolName || "").trim();
    const schoolCode = String(body.schoolCode || "").trim();
    const address = String(body.address || "").trim();
    const district = String(body.district || "").trim();
    const schoolEmail = String(body.schoolEmail || "").trim().toLowerCase();
    const schoolPhone = String(body.schoolPhone || "").trim();

    const adminFullName = String(body.adminFullName || "").trim();
    const adminEmail = String(body.adminEmail || "").trim().toLowerCase();
    const adminPassword = String(body.adminPassword || "");
    const adminLanguage =
      body.adminLanguage === "Kannada" ? "Kannada" : "English";

    if (!schoolName || !schoolCode || !address || !district) {
      return NextResponse.json(
        {
          error:
            "Please enter school name, school code, address, and district.",
        },
        { status: 400 }
      );
    }

    if (schoolEmail && !schoolEmail.includes("@")) {
      return NextResponse.json(
        { error: "Please enter a valid school email address." },
        { status: 400 }
      );
    }

    if (
      !adminFullName ||
      !adminEmail ||
      !adminEmail.includes("@") ||
      adminPassword.length < 8
    ) {
      return NextResponse.json(
        {
          error:
            "Enter a valid School Admin name, email, and password of at least 8 characters.",
        },
        { status: 400 }
      );
    }

    // 1. Create the school in Pending status under the Super Admin's RLS session.
    const { data: createdSchool, error: schoolError } = await superAdminClient
      .from("schools")
      .insert({
        school_name: schoolName,
        school_code: schoolCode,
        address,
        district,
        email: schoolEmail || null,
        phone: schoolPhone || null,
        status: "Pending",
      })
      .select()
      .single();

    if (schoolError || !createdSchool) {
      return NextResponse.json(
        { error: schoolError?.message || "Unable to register school." },
        { status: 400 }
      );
    }

    // 2. Sign up the initial School Admin using an isolated non-persisting public client.
    const signupClient = createClient(url, publishableKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { data: signUpData, error: signUpError } =
      await signupClient.auth.signUp({
        email: adminEmail,
        password: adminPassword,
        options: {
          data: {
            full_name: adminFullName,
            role: "School Admin",
            school_id: createdSchool.id,
            preferred_language: adminLanguage,
          },
        },
      });

    if (signUpError || !signUpData.user) {
      await superAdminClient
        .from("schools")
        .delete()
        .eq("id", createdSchool.id);

      return NextResponse.json(
        {
          error:
            signUpError?.message ||
            "Unable to create the initial School Admin account.",
        },
        { status: 400 }
      );
    }

    if (
      Array.isArray(signUpData.user.identities) &&
      signUpData.user.identities.length === 0
    ) {
      await superAdminClient
        .from("schools")
        .delete()
        .eq("id", createdSchool.id);

      return NextResponse.json(
        {
          error:
            "An account with this School Admin email already exists. Please use a different email.",
        },
        { status: 409 }
      );
    }

    // 3. Create or update the School Admin profile linked to the newly created school.
    const profilePayload = {
      id: signUpData.user.id,
      school_id: createdSchool.id,
      full_name: adminFullName,
      email: adminEmail,
      role: "School Admin",
      preferred_language: adminLanguage,
      is_active: true,
    };

    let savedProfile: Record<string, unknown> | null = null;
    let profileSaveError: { code?: string; message?: string } | null = null;

    const { data: insertedProfile, error: insertError } = await superAdminClient
      .from("profiles")
      .insert(profilePayload)
      .select()
      .maybeSingle();

    if (!insertError && insertedProfile) {
      savedProfile = insertedProfile;
    } else if (insertError?.code === "23505") {
      // Handle cases where a Supabase auth trigger already created the profile row.
      const { data: updatedProfile, error: updateError } =
        await superAdminClient
          .from("profiles")
          .update({
            school_id: createdSchool.id,
            full_name: adminFullName,
            email: adminEmail,
            role: "School Admin",
            preferred_language: adminLanguage,
            is_active: true,
          })
          .eq("id", signUpData.user.id)
          .select()
          .maybeSingle();

      if (!updateError && updatedProfile) {
        savedProfile = updatedProfile;
      } else {
        profileSaveError = updateError;
      }
    } else {
      profileSaveError = insertError;
    }

    // Fallback: if Super Admin RLS cannot insert into profiles and email confirmation
    // is disabled (session returned by signUp), insert using the new user's own session.
    if (!savedProfile && signUpData.session?.access_token) {
      const newUserClient = createClient(url, publishableKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
        global: {
          headers: {
            Authorization: `Bearer ${signUpData.session.access_token}`,
          },
        },
      });

      const { data: upsertedProfile, error: selfUpsertError } =
        await newUserClient
          .from("profiles")
          .upsert(profilePayload, { onConflict: "id" })
          .select()
          .maybeSingle();

      if (!selfUpsertError && upsertedProfile) {
        savedProfile = upsertedProfile;
        profileSaveError = null;
      } else if (selfUpsertError) {
        profileSaveError = selfUpsertError;
      }
    }

    if (!savedProfile) {
      await superAdminClient
        .from("schools")
        .delete()
        .eq("id", createdSchool.id);

      return NextResponse.json(
        {
          error:
            profileSaveError?.message ||
            "School Admin auth user was created, but saving their profile failed due to database RLS permissions. Configure a Super Admin INSERT/UPDATE policy on profiles or an auth trigger.",
        },
        { status: 500 }
      );
    }

    const emailConfirmationRequired = !signUpData.session;

    return NextResponse.json(
      {
        success: true,
        school: createdSchool,
        adminProfile: savedProfile,
        emailConfirmationRequired,
        message: emailConfirmationRequired
          ? "School registered with Pending status and School Admin account created. The School Admin must confirm their email before signing in after approval."
          : "School registered with Pending status and initial School Admin account created successfully.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register school error:", error);

    return NextResponse.json(
      { error: "An unexpected server error occurred while registering school." },
      { status: 500 }
    );
  }
}
