
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7)
      : null;

    if (!token) {
      return NextResponse.json(
        { error: "You must be logged in." },
        { status: 401 }
      );
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const publishableKey =
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!url || !publishableKey || !serviceKey) {
      return NextResponse.json(
        { error: "Server environment variables are missing." },
        { status: 500 }
      );
    }

    const authClient = createClient(url, publishableKey);
    const { data: authData, error: authError } =
      await authClient.auth.getUser(token);

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: "Invalid login session." },
        { status: 401 }
      );
    }

    const adminClient = createClient(url, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { data: adminProfile, error: profileError } =
      await adminClient
        .from("profiles")
        .select("id, school_id, role")
        .eq("id", authData.user.id)
        .single();

    if (
      profileError ||
      !adminProfile ||
      adminProfile.role !== "School Admin" ||
      !adminProfile.school_id
    ) {
      return NextResponse.json(
        { error: "Only a School Admin can register users." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const role = body.role;
    const language = body.language === "Kannada" ? "Kannada" : "English";

    if (
      !fullName ||
      !email ||
      !email.includes("@") ||
      password.length < 8 ||
      !["Teacher", "Student"].includes(role)
    ) {
      return NextResponse.json(
        {
          error:
            "Enter a valid name, email, role, and password of at least 8 characters.",
        },
        { status: 400 }
      );
    }

    const { data: createdUser, error: createError } =
      await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName },
      });

    if (createError || !createdUser.user) {
      return NextResponse.json(
        { error: createError?.message || "Account creation failed." },
        { status: 400 }
      );
    }

    const { error: insertError } = await adminClient
      .from("profiles")
      .insert({
        id: createdUser.user.id,
        school_id: adminProfile.school_id,
        full_name: fullName,
        email,
        role,
        preferred_language: language,
        is_active: true,
      });

    if (insertError) {
      await adminClient.auth.admin.deleteUser(createdUser.user.id);

      return NextResponse.json(
        { error: insertError.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `${role} account created successfully.`,
    });
  } catch (error) {    console.error("Register user error:", error);

    return NextResponse.json(
      { error: "An unexpected server error occurred." },
      { status: 500 }
    );
  }
}
