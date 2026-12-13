import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { normalizeRole } from "@/lib/auth";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function parseValidRetryAfter(
  rawHeader: string | null
): { headerValue: string; seconds: number | null } | null {
  if (!rawHeader) return null;
  const trimmed = rawHeader.trim();
  if (!trimmed) return null;

  if (/^\d+$/.test(trimmed)) {
    const seconds = Number(trimmed);
    if (Number.isSafeInteger(seconds) && seconds >= 0) {
      return { headerValue: trimmed, seconds };
    }
    return null;
  }

  const parsedMs = Date.parse(trimmed);
  if (Number.isFinite(parsedMs)) {
    const seconds = Math.max(0, Math.ceil((parsedMs - Date.now()) / 1000));
    return { headerValue: trimmed, seconds };
  }

  return null;
}

function isRlsError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  if (error.code === "42501") return true;
  const msg = (error.message || "").toLowerCase();
  return (
    msg.includes("row-level security") ||
    msg.includes("permission denied") ||
    msg.includes("violates row-level security policy")
  );
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : null;

    if (!token) {
      return NextResponse.json(
        { error: "You must be logged in as a School Admin." },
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

    // Authenticated client scoped to the requesting School Admin's JWT (enforces RLS).
    const schoolAdminClient = createClient(url, publishableKey, {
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
      await schoolAdminClient.auth.getUser(token);

    if (authError || !authData.user) {
      return NextResponse.json(
        { error: "Invalid or expired login session." },
        { status: 401 }
      );
    }

    const { data: adminProfile, error: profileError } =
      await schoolAdminClient
        .from("profiles")
        .select("id, school_id, role, is_active")
        .eq("id", authData.user.id)
        .maybeSingle();

    if (profileError) {
      if (isRlsError(profileError)) {
        return NextResponse.json(
          {
            error:
              "Unable to verify your School Admin profile due to Row-Level Security (RLS) permissions on profiles.",
          },
          { status: 403 }
        );
      }

      return NextResponse.json(
        { error: "Unable to verify your School Admin profile." },
        { status: 500 }
      );
    }

    if (!adminProfile) {
      return NextResponse.json(
        { error: "School Admin profile not found." },
        { status: 403 }
      );
    }

    if (normalizeRole(adminProfile.role) !== "School Admin") {
      return NextResponse.json(
        { error: "Only a School Admin can register Teachers and Students." },
        { status: 403 }
      );
    }

    if (adminProfile.is_active === false) {
      return NextResponse.json(
        { error: "Your School Admin account is inactive." },
        { status: 403 }
      );
    }

    if (!adminProfile.school_id) {
      return NextResponse.json(
        { error: "Your School Admin account is not linked to a school." },
        { status: 403 }
      );
    }

    const { data: school, error: schoolError } = await schoolAdminClient
      .from("schools")
      .select("id, status")
      .eq("id", adminProfile.school_id)
      .maybeSingle();

    if (schoolError) {
      if (isRlsError(schoolError)) {
        return NextResponse.json(
          {
            error:
              "Unable to verify your school due to Row-Level Security (RLS) permissions on schools.",
          },
          { status: 403 }
        );
      }

      return NextResponse.json(
        { error: "Unable to verify your school record." },
        { status: 500 }
      );
    }

    if (!school) {
      return NextResponse.json(
        { error: "Your linked school record was not found." },
        { status: 403 }
      );
    }

    if (school.status !== "Approved") {
      return NextResponse.json(
        {
          error:
            school.status === "Pending"
              ? "Your school is pending Super Admin approval and cannot register users yet."
              : school.status === "Rejected"
                ? "Your school registration was rejected and cannot register users."
                : "Your school is not approved to register users.",
        },
        { status: 403 }
      );
    }

    let body: Record<string, unknown>;
    try {
      const parsed = await request.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return NextResponse.json(
          { error: "Invalid request payload." },
          { status: 400 }
        );
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { error: "Invalid request payload." },
        { status: 400 }
      );
    }

    const requestedSchoolId =
      typeof body.schoolId === "string"
        ? body.schoolId.trim()
        : typeof body.school_id === "string"
          ? body.school_id.trim()
          : "";

    if (requestedSchoolId && requestedSchoolId !== adminProfile.school_id) {
      return NextResponse.json(
        { error: "School Admins cannot register users for another school." },
        { status: 403 }
      );
    }

    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const rawRole = typeof body.role === "string" ? body.role.trim() : "";
    const language = body.language === "Kannada" ? "Kannada" : "English";

    if (!fullName) {
      return NextResponse.json(
        { error: "Please enter the user's full name." },
        { status: 400 }
      );
    }

    if (!email || !EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long." },
        { status: 400 }
      );
    }

    if (rawRole !== "Teacher" && rawRole !== "Student") {
      return NextResponse.json(
        {
          error:
            "School Admins can only register Teacher or Student accounts.",
        },
        { status: 403 }
      );
    }

    const allowedRole: "Teacher" | "Student" = rawRole;

    // Isolated public signup client so the School Admin's browser/API session is never replaced.
    // Captures any valid Retry-After header returned by Supabase Auth on rate limits.
    let rawRetryAfterHeader: string | null = null;
    const signupClient = createClient(url, publishableKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
      global: {
        fetch: async (input, init) => {
          const res = await fetch(input, init);
          const retryHeader = res.headers.get("retry-after");
          if (retryHeader) {
            rawRetryAfterHeader = retryHeader;
          }
          return res;
        },
      },
    });

    const { data: signUpData, error: signUpError } =
      await signupClient.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

    if (signUpError) {
      const msg = (signUpError.message || "").toLowerCase();

      if (
        signUpError.code === "user_already_exists" ||
        signUpError.code === "email_exists" ||
        msg.includes("already registered") ||
        msg.includes("already exists")
      ) {
        return NextResponse.json(
          { error: "An account with this email address already exists." },
          { status: 409 }
        );
      }

      const isEmailRateLimit =
        signUpError.code === "over_email_send_rate_limit" ||
        msg.includes("email rate limit");
      const isGeneralRateLimit =
        signUpError.status === 429 ||
        signUpError.code === "over_request_rate_limit" ||
        msg.includes("rate limit") ||
        msg.includes("too many");

      if (isEmailRateLimit || isGeneralRateLimit) {
        const validRetryAfter = parseValidRetryAfter(rawRetryAfterHeader);
        const rateLimitType = isEmailRateLimit ? "email" : "requests";
        const code = isEmailRateLimit
          ? "EMAIL_RATE_LIMIT"
          : "REQUEST_RATE_LIMIT";

        const errorMessage = isEmailRateLimit
          ? "Supabase email-send quota exceeded. Please wait for the quota to reset or review your Supabase Auth SMTP configuration before creating more accounts."
          : "Too many registration requests were sent in a short time. Please wait a moment and try again.";

        return NextResponse.json(
          {
            error: errorMessage,
            code,
            rateLimitType,
            ...(validRetryAfter?.seconds !== null &&
            validRetryAfter?.seconds !== undefined
              ? { retryAfterSeconds: validRetryAfter.seconds }
              : {}),
          },
          {
            status: 429,
            ...(validRetryAfter
              ? { headers: { "Retry-After": validRetryAfter.headerValue } }
              : {}),
          }
        );
      }

      if (
        signUpError.code === "signup_disabled" ||
        msg.includes("signups not allowed")
      ) {
        return NextResponse.json(
          {
            error:
              "New user signups are currently disabled in Supabase Auth settings.",
          },
          { status: 403 }
        );
      }

      if (signUpError.code === "weak_password" || msg.includes("password")) {
        return NextResponse.json(
          {
            error:
              signUpError.message ||
              "Password does not meet security requirements.",
          },
          { status: 400 }
        );
      }

      if (
        signUpError.code === "email_address_invalid" ||
        signUpError.code === "invalid_email" ||
        msg.includes("email")
      ) {
        return NextResponse.json(
          { error: signUpError.message || "Invalid email address." },
          { status: 400 }
        );
      }

      return NextResponse.json(
        { error: signUpError.message || "Account creation failed." },
        { status: 400 }
      );
    }

    if (!signUpData.user) {
      return NextResponse.json(
        { error: "Account creation failed. No user record was returned." },
        { status: 400 }
      );
    }

    // Supabase returns empty identities for existing emails when email enumeration protection is enabled.
    if (
      Array.isArray(signUpData.user.identities) &&
      signUpData.user.identities.length === 0
    ) {
      return NextResponse.json(
        { error: "An account with this email address already exists." },
        { status: 409 }
      );
    }

    // Always bind role, school_id, and active status on the server from the verified School Admin's own school.
    const profilePayload = {
      id: signUpData.user.id,
      school_id: adminProfile.school_id,
      full_name: fullName,
      email,
      role: allowedRole,
      preferred_language: language,
      is_active: true,
    };

    let savedProfile: Record<string, unknown> | null = null;
    let profileSaveError: { code?: string; message?: string } | null = null;

    const { data: insertedProfile, error: insertError } =
      await schoolAdminClient
        .from("profiles")
        .insert(profilePayload)
        .select(
          "id, school_id, full_name, email, role, preferred_language, is_active"
        )
        .maybeSingle();

    if (!insertError && insertedProfile) {
      savedProfile = insertedProfile;
    } else if (insertError?.code === "23505" || isRlsError(insertError)) {
      // Handle cases where an auth.users trigger already created a baseline profile row
      // (or RLS permits School Admin UPDATE on an existing triggered row rather than INSERT).
      const { data: updatedProfile, error: updateError } =
        await schoolAdminClient
          .from("profiles")
          .update({
            school_id: adminProfile.school_id,
            full_name: fullName,
            email,
            role: allowedRole,
            preferred_language: language,
            is_active: true,
          })
          .eq("id", signUpData.user.id)
          .select(
            "id, school_id, full_name, email, role, preferred_language, is_active"
          )
          .maybeSingle();

      if (!updateError && updatedProfile) {
        savedProfile = updatedProfile;
      } else if (updateError) {
        profileSaveError = updateError;
      } else {
        profileSaveError = insertError;
      }
    } else {
      profileSaveError = insertError;
    }

    if (!savedProfile) {
      if (isRlsError(profileSaveError)) {
        return NextResponse.json(
          {
            error:
              "Auth user was created in Supabase Auth, but saving the profile was blocked by Row-Level Security (RLS) on profiles. The Auth user was NOT rolled back or deleted because no Service Role Key is used. Configure a School Admin RLS INSERT/UPDATE policy on public.profiles scoped to their own approved school_id and Teacher/Student roles.",
          },
          { status: 403 }
        );
      }

      return NextResponse.json(
        {
          error: `Auth user was created in Supabase Auth (and was NOT rolled back or deleted without a Service Role Key), but linking the profile failed: ${
            profileSaveError?.message || "Unknown database error."
          }`,
        },
        { status: 500 }
      );
    }

    const emailConfirmationRequired = !signUpData.session;

    return NextResponse.json(
      {
        success: true,
        emailConfirmationRequired,
        profile: savedProfile,
        message: emailConfirmationRequired
          ? `${allowedRole} account created and linked to your school. The user must confirm their email address before signing in.`
          : `${allowedRole} account created and linked to your school successfully.`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Register user error:", error);

    return NextResponse.json(
      { error: "An unexpected server error occurred." },
      { status: 500 }
    );
  }
}
