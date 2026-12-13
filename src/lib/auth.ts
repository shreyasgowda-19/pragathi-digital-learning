import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

export type UserRole =
  | "Student"
  | "Teacher"
  | "School Admin"
  | "Super Admin";

export type AuthorizedProfile = {
  id: string;
  school_id: string | null;
  full_name: string | null;
  email: string | null;
  role: UserRole;
  preferred_language: string | null;
  is_active: boolean | null;
};

const ROLE_ROUTE_MAP: Record<UserRole, string> = {
  Student: "/student/dashboard",
  Teacher: "/teacher/dashboard",
  "School Admin": "/school-admin/dashboard",
  "Super Admin": "/super-admin/dashboard",
};

export function normalizeRole(role: string | null | undefined): UserRole | null {
  const cleaned = String(role || "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ");

  if (cleaned === "student") return "Student";
  if (cleaned === "teacher") return "Teacher";
  if (cleaned === "school admin") return "School Admin";
  if (cleaned === "super admin") return "Super Admin";
  return null;
}

export function getDashboardRouteForRole(role: UserRole): string {
  return ROLE_ROUTE_MAP[role];
}

export type VerifyAccessResult =
  | {
      status: "authorized";
      user: User;
      profile: AuthorizedProfile;
    }
  | {
      status: "wrong_role";
      user: User;
      profile: AuthorizedProfile;
      redirectTo: string;
    }
  | {
      status: "unauthenticated";
      redirectTo: "/login";
      message: string;
    }
  | {
      status: "denied";
      redirectTo: "/login";
      message: string;
    };

/**
 * Verifies the active Supabase user, profile, active status,
 * school approval (for School Admin), and optional expected role.
 * Signs out users who should not have dashboard access.
 */
export async function verifyUserAccess(
  expectedRole?: UserRole
): Promise<VerifyAccessResult> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      status: "unauthenticated",
      redirectTo: "/login",
      message: "Please sign in to access your dashboard.",
    };
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("id, school_id, full_name, email, role, preferred_language, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    await supabase.auth.signOut();
    return {
      status: "denied",
      redirectTo: "/login",
      message:
        "Your account profile was not found. Please contact your administrator.",
    };
  }

  const normalizedRole = normalizeRole(profile.role);

  if (!normalizedRole) {
    await supabase.auth.signOut();
    return {
      status: "denied",
      redirectTo: "/login",
      message:
        "Your account role is not configured properly. Please contact your administrator.",
    };
  }

  if (profile.is_active === false) {
    await supabase.auth.signOut();
    return {
      status: "denied",
      redirectTo: "/login",
      message: "Your account is inactive. Please contact your administrator.",
    };
  }

  if (normalizedRole === "School Admin") {
    if (!profile.school_id) {
      await supabase.auth.signOut();
      return {
        status: "denied",
        redirectTo: "/login",
        message: "Your School Admin account is not linked to a school.",
      };
    }

    const { data: school, error: schoolError } = await supabase
      .from("schools")
      .select("id, status")
      .eq("id", profile.school_id)
      .maybeSingle();

    if (schoolError || !school) {
      await supabase.auth.signOut();
      return {
        status: "denied",
        redirectTo: "/login",
        message:
          "Unable to verify your school approval status. Please contact your administrator.",
      };
    }

    if (school.status !== "Approved") {
      await supabase.auth.signOut();
      const message =
        school.status === "Pending"
          ? "Your school registration is pending Super Admin approval."
          : school.status === "Rejected"
            ? "Your school registration has been rejected. Please contact the platform administrator."
            : "Your school is not approved for dashboard access.";

      return {
        status: "denied",
        redirectTo: "/login",
        message,
      };
    }
  }

  const authorizedProfile: AuthorizedProfile = {
    id: profile.id,
    school_id: profile.school_id ?? null,
    full_name: profile.full_name ?? null,
    email: profile.email ?? user.email ?? null,
    role: normalizedRole,
    preferred_language: profile.preferred_language ?? null,
    is_active: profile.is_active ?? true,
  };

  if (expectedRole && normalizedRole !== expectedRole) {
    return {
      status: "wrong_role",
      user,
      profile: authorizedProfile,
      redirectTo: getDashboardRouteForRole(normalizedRole),
    };
  }

  return {
    status: "authorized",
    user,
    profile: authorizedProfile,
  };
}
