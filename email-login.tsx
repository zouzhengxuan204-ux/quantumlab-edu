import { useEffect, useState } from "react";
import { tr as t } from "./language";
import { emailSignIn } from "./session";

export default function EmailLogin({ googleBusy }: { googleBusy: boolean }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(
      () => setWait((value) => Math.max(0, value - 1)),
      1000,
    );
    return () => clearTimeout(timer);
  }, [wait]);
  const run = async (verify: boolean) => {
    if (busy || googleBusy || (!verify && wait > 0)) return;
    setBusy(true);
    setError("");
    const reason = await emailSignIn(
      email.trim(),
      verify ? code.trim() : undefined,
    );
    if (reason === "limit") {
      setWait(60);
      setError(
        t(
          "Too many attempts. Wait a minute before trying again.",
          "请求过于频繁，请稍后再试。",
          "Terlalu banyak percubaan. Cuba lagi sebentar nanti.",
        ),
      );
    } else if (reason === "invalid") {
      setError(
        t(
          "That code is invalid or expired. Check the latest email.",
          "验证码错误或已过期，请使用最新邮件中的验证码。",
          "Kod tidak sah atau tamat tempoh. Semak e-mel terkini.",
        ),
      );
    } else if (reason) {
      setError(
        t(
          "Could not reach the email service. Retry or use Google.",
          "邮件服务暂时无法使用，请稍后重试或使用 Google 登录。",
          "Perkhidmatan e-mel gagal. Cuba lagi atau gunakan Google.",
        ),
      );
    } else if (!verify) {
      setCode("");
      setSent(true);
      setWait(60);
    }
    setBusy(false);
  };
  const disabled = busy || googleBusy;
  return (
    <form
      className="emailLogin"
      onSubmit={(e) => {
        e.preventDefault();
        void run(sent);
      }}
    >
      <div className="signDivider">{t("or", "或", "atau")}</div>
      {!sent ? (
        <label>
          {t(
            "School or personal email",
            "学校或个人邮箱",
            "E-mel sekolah atau peribadi",
          )}
          <input
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            value={email}
            placeholder="name@university.edu"
            disabled={disabled}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
          />
        </label>
      ) : (
        <>
          <p role="status">
            {t(
              "Enter the code sent to",
              "请输入邮件中的验证码，收件地址为",
              "Masukkan kod yang dihantar ke",
            )}{" "}
            <strong>{email}</strong>
          </p>
          <label>
            {t("Verification code", "邮箱验证码", "Kod pengesahan")}
            <input
              autoFocus
              autoComplete="one-time-code"
              inputMode="numeric"
              type="text"
              required
              pattern="[0-9]{6,10}"
              minLength={6}
              maxLength={10}
              value={code}
              disabled={disabled}
              onChange={(e) => {
                setCode(e.target.value.replace(/[^0-9]/g, ""));
                setError("");
              }}
            />
          </label>
        </>
      )}
      {error && (
        <p className="loginError" role="alert">
          {error}
        </p>
      )}
      <button
        className="emailSubmit"
        disabled={disabled || (!sent && wait > 0)}
        aria-busy={busy}
        type="submit"
      >
        {busy
          ? t("Please wait…", "请稍候…", "Sila tunggu…")
          : sent
            ? t("Verify and sign in", "验证并登录", "Sahkan dan log masuk")
            : t(
                "Email me a code",
                "发送邮箱验证码",
                "Hantar kod melalui e-mel",
              )}
        {!sent && wait > 0 ? " (" + wait + "s)" : ""}
      </button>
      {sent && (
        <div className="emailLinks">
          <button
            type="button"
            disabled={disabled}
            onClick={() => {
              setSent(false);
              setCode("");
              setError("");
              setWait(0);
            }}
          >
            {t("Change email", "更换邮箱", "Tukar e-mel")}
          </button>
          <button
            type="button"
            disabled={disabled || wait > 0}
            onClick={() => void run(false)}
          >
            {t("Resend", "重新发送", "Hantar semula")}
            {wait > 0 ? " (" + wait + "s)" : ""}
          </button>
        </div>
      )}
    </form>
  );
}
