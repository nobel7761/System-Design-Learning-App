import type { AuthUser } from "./api/types";

/**
 * Course content templates a handful of tokens (e.g. `{{userName}}`) so the
 * same lesson/quiz text reads as if it's about whoever is actually logged
 * in, instead of being hardcoded to one person's name/background.
 */
export function personalizeTemplate(
  text: string,
  user: AuthUser | null,
): string {
  const values: Record<string, string> = {
    userName: user?.name ?? "তুমি",
    yearsOfExperience:
      user?.yearsOfExperience != null
        ? String(user.yearsOfExperience)
        : "কয়েক",
    background: user?.background ?? "developer",
  };
  return text.replace(/\{\{(\w+)\}\}/g, (match, key: string) =>
    key in values ? values[key] : match,
  );
}
