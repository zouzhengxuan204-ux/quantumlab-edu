export type Role = "student" | "lecturer" | "administrator";
export type LoginIssue =
  | "missing"
  | "unavailable"
  | "disabled"
  | "invalid"
  | "expired"
  | "cancelled"
  | "redirect";
export const safePath = (value: string | null) => {
  if (!value || value.length > 2048 || /[\x00-\x1f\\#]/.test(value)) return "/";
  const [base] = value.split("?");
  return /^\/(?:Classroom|Academy|BB84|PQC|Progress|lecturer\/(?:dashboard|courses|students|lessons|experiments|assignments|quizzes|submissions|grades|analytics|classroom|reports|settings)|admin)?$/.test(
    base,
  )
    ? value
    : "/";
};
export function providerIssue(
  settings: {
    external?: Record<string, boolean>;
    disable_signup?: boolean;
    anonymous_users?: boolean;
    mailer_autoconfirm?: boolean;
  },
  emailOtp = false,
): LoginIssue | undefined {
  const providers = settings?.external;
  if (providers?.google !== true) return "disabled";
  if (
    settings.anonymous_users ||
    (emailOtp && providers.email && settings.mailer_autoconfirm === true) ||
    Object.entries(providers).some(
      ([p, on]) =>
        p !== "google" && !(emailOtp && p === "email") && on === true,
    )
  )
    return "invalid";
}
export const isRole = (value: unknown): value is Role =>
  ["student", "lecturer", "administrator"].includes(String(value)) &&
  typeof value === "string";
