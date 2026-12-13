import { supabase } from "@/lib/supabase";

export type SupportedLanguage = "English" | "Kannada";

export const PUBLIC_LANGUAGE_STORAGE_KEY = "pragathi-public-language";

/**
 * Normalizes stored or UI language values to the database-supported
 * values ("English" | "Kannada"), falling back safely to "English".
 */
export function normalizeLanguage(
  value: string | null | undefined
): SupportedLanguage {
  const cleaned = String(value || "")
    .trim()
    .toLowerCase();

  if (
    cleaned === "kannada" ||
    cleaned === "ಕನ್ನಡ" ||
    cleaned === "kn" ||
    cleaned === "kn-in"
  ) {
    return "Kannada";
  }

  return "English";
}

export function getDateLocale(language: SupportedLanguage): string {
  return language === "Kannada" ? "kn-IN" : "en-IN";
}

export function createTranslator(language: SupportedLanguage) {
  return (english: string, kannada: string) =>
    language === "Kannada" ? kannada : english;
}

/**
 * Reads the unauthenticated public-page language preference from localStorage.
 * Authenticated dashboards must always read from profiles.preferred_language
 * so each user's preference stays independent.
 */
export function getStoredPublicLanguage(): SupportedLanguage {
  if (typeof window === "undefined") return "English";
  try {
    return normalizeLanguage(
      window.localStorage.getItem(PUBLIC_LANGUAGE_STORAGE_KEY)
    );
  } catch {
    return "English";
  }
}

export function setStoredPublicLanguage(language: SupportedLanguage): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PUBLIC_LANGUAGE_STORAGE_KEY, language);
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export type SaveLanguageResult =
  | { ok: true; language: SupportedLanguage }
  | { ok: false; error: string };

/**
 * Persists the authenticated user's preferred_language to public.profiles.
 * Uses .select("preferred_language").single() to ensure RLS or missing rows
 * cannot silently report success when zero rows are updated.
 */
export async function saveUserPreferredLanguage(
  nextLanguage: SupportedLanguage
): Promise<SaveLanguageResult> {
  try {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return {
        ok: false,
        error:
          nextLanguage === "Kannada"
            ? "ಭಾಷೆಯನ್ನು ಉಳಿಸಲು ದಯವಿಟ್ಟು ಮತ್ತೆ ಸೈನ್ ಇನ್ ಮಾಡಿ."
            : "Please sign in again to save your language preference.",
      };
    }

    const { data, error } = await supabase
      .from("profiles")
      .update({ preferred_language: nextLanguage })
      .eq("id", user.id)
      .select("preferred_language")
      .single();

    if (error || !data) {
      return {
        ok: false,
        error:
          error?.message ||
          (nextLanguage === "Kannada"
            ? "ಪ್ರೊಫೈಲ್‌ನಲ್ಲಿ ಭಾಷೆಯ ಆದ್ಯತೆಯನ್ನು ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
            : "Unable to save language preference to your profile."),
      };
    }

    return {
      ok: true,
      language: normalizeLanguage(data.preferred_language),
    };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : nextLanguage === "Kannada"
            ? "ಭಾಷೆಯ ಆದ್ಯತೆಯನ್ನು ಉಳಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ."
            : "Unable to save language preference.",
    };
  }
}
