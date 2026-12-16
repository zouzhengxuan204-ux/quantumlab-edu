import { useEffect, useState } from "react";
import { tr as t } from "./language";
import { loginWithGoogle, canSignInByEmail, type LoginIssue } from "./session";
import EmailLogin from "./email-login";
import "./login.css";
const setup = t(
  "Google sign-in is temporarily unavailable. Try again later or contact your instructor.",
  "Google 登录服务暂不可用，请稍后重试或联系教师。",
  "Log masuk Google tidak tersedia buat sementara. Cuba lagi atau hubungi pensyarah.",
);
const messages: Record<LoginIssue, string> = {
  missing: setup,
  disabled: setup,
  invalid: setup,
  unavailable: t(
    "We couldn't reach the sign-in service. Check your connection and retry.",
    "暂时无法连接登录服务，请检查网络后重试。",
    "Sambungan gagal. Semak rangkaian dan cuba lagi.",
  ),
  expired: t(
    "Your session expired. Sign in again.",
    "登录已过期，请重新登录。",
    "Sesi tamat. Sila log masuk semula.",
  ),
  cancelled: t(
    "Sign-in cancelled. You can try again.",
    "已取消登录，你可以重新尝试。",
    "Log masuk dibatalkan. Cuba lagi.",
  ),
  redirect: t(
    "We couldn't finish sign-in. Start again in this tab.",
    "未能完成登录，请在当前标签页重试。",
    "Log masuk gagal. Cuba lagi dalam tab ini.",
  ),
};
function Orbital() {
  return (
    <svg className="orbital" viewBox="0 0 400 400" aria-hidden="true">
      <defs>
        <radialGradient id="globe" cx=".38" cy=".35" r=".68">
          <stop stopColor="#20dafb" stopOpacity=".06" />
          <stop offset=".85" stopColor="#47c6ff" stopOpacity=".17" />
          <stop offset="1" stopColor="#6de3ff" stopOpacity=".38" />
        </radialGradient>
        <radialGradient id="spark">
          <stop stopColor="#fff" />
          <stop offset=".13" stopColor="#94fffe" />
          <stop offset=".25" stopColor="#36e4ff" stopOpacity=".7" />
          <stop offset="1" stopColor="#54cbff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g
        transform="translate(200 200) rotate(-24)"
        stroke="#82e4ff"
        strokeWidth=".85"
        fill="none"
      >
        <circle r="132" fill="url(#globe)" />
        {Array.from({ length: 9 }, (_, i) => (
          <ellipse key={i} rx={14 + i * 13} ry="132" opacity=".32" />
        ))}
        {Array.from({ length: 11 }, (_, i) => {
          const a = ((i - 5) * Math.PI) / 12;
          return (
            <ellipse
              key={i}
              cy={120 * Math.sin(a)}
              rx={132 * Math.cos(a)}
              ry={55 * Math.cos(a)}
              opacity=".34"
            />
          );
        })}
        <ellipse rx="204" ry="85" strokeDasharray="3 5" opacity=".72" />
        <ellipse rx="132" ry="55" strokeWidth="1.8" />
        <path d="M0 -175V171M-170 0H170" strokeDasharray="4 4" opacity=".8" />
        <path d="M0 0L110 -68" stroke="#9afff4" strokeWidth="3" />
        <circle r="4" fill="white" />
        <circle cx="110" cy="-68" r="34" stroke="none" fill="url(#spark)" />
        <circle cx="-198" cy="20" r="4" fill="white" />
      </g>
    </svg>
  );
}
export default function Login({ issue: initial }: { issue?: LoginIssue }) {
  const [busy, B] = useState(false),
    [issue, E] = useState<LoginIssue | undefined>(initial);
  useEffect(() => {
    const restore = () => B(false);
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  return (
    <main className="loginPage">
      <div className="loginPanel">
        <div className="loginArt" aria-hidden="true">
          <Orbital />
          <span>α |0⟩ + β |1⟩</span>
        </div>
        <div className="loginBody">
          <small>
            QUANTUMLAB /{" "}
            {t("UNIVERSITY LAB", "大学实验室", "MAKMAL UNIVERSITI")}
          </small>
          <h1>
            {t(
              "Sign in to QuantumLab",
              "登录量子实验室",
              "Log masuk ke QuantumLab",
            )}
          </h1>
          <p>
            {t(
              "Sign in to explore quantum circuits, join your class and save your work.",
              "登录后即可探索量子电路、加入课堂并保存学习进度。",
              "Sertai kelas, hantar eksperimen dan segerakkan kemajuan anda.",
            )}
          </p>
          <button
            data-testid="google-login"

            className="googleLogin"
            disabled={busy}
            aria-busy={busy}
            onClick={async () => {
              B(true);
              E(undefined);
              const error = await loginWithGoogle();
              if (error) {
                E(error);
                B(false);
              }
            }}
          >
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.93 3.27-4.77 3.27-8.09Z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.29-2.66l-3.57-2.76c-.98.66-2.23 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.11a6.63 6.63 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9Z"
              />
              <path
                fill="#EA4335"
                d="M12 5.36c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.82 6.05l3.66 2.84C6.71 7.29 9.14 5.36 12 5.36Z"
              />
            </svg>
            {busy
              ? t("Connecting…", "正在连接…", "Menyambung…")
              : t(
                  "Continue with Google",
                  "使用 Google 账号登录",
                  "Teruskan dengan Google",
                )}
          </button>
          {issue && (
            <p className="loginError" role="alert">
              {messages[issue]}
            </p>
          )}
          {canSignInByEmail() ? (
            <>
              <EmailLogin googleBusy={busy} />
              <p className="loginHint">
                {t(
                  "If your school restricts Google sign-in, use your school email to get a code.",
                  "学校限制 Google 登录时，可用学校邮箱接收验证码。",
                  "Jika sekolah menyekat log masuk Google, gunakan e-mel sekolah untuk menerima kod.",
                )}
              </p>
            </>
          ) : (
            <p className="loginHint">
              {t(
                "Use a personal Google account or your school's Google Workspace account.",
                "学校的 Google Workspace 账号须获得组织授权。",
                "Gunakan akaun Google peribadi atau akaun Google Workspace sekolah anda.",
              )}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
