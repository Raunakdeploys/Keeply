import { useEffect, useState } from "react";
import { signInWithPopup } from "firebase/auth";
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { auth, googleProvider } from "@/lib/firebase.js";
import { apiPost, setSessionToken } from "@/lib/api.js";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";

function formatClock(totalSeconds) {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(clamped / 60)).padStart(2, "0");
  const secs = String(clamped % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export default function AuthGatePanel({ initialMode = "signin", onAuthenticated, onClose, modal = false }) {
  const [mode, setMode] = useState(initialMode); // signin | signup
  const [signupStep, setSignupStep] = useState("form"); // form | verify

  // Sign In fields
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPw, setShowLoginPw] = useState(false);

  // Sign Up fields
  const [signupName, setSignupName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [showSignupPw, setShowSignupPw] = useState(false);

  // OTP Verification state (5-minute live countdown)
  const [otpCode, setOtpCode] = useState("");
  const [expiresAtMs, setExpiresAtMs] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [resendCooldownLeft, setResendCooldownLeft] = useState(0);

  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  useEffect(() => {
    setMode(initialMode);
    setErrorMsg("");
    setInfoMsg("");
  }, [initialMode]);

  useEffect(() => {
    if (!modal) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [modal]);

  useEffect(() => {
    if (signupStep !== "verify" || !expiresAtMs) return;

    const tick = () => {
      const rem = Math.max(0, Math.ceil((expiresAtMs - Date.now()) / 1000));
      setSecondsLeft(rem);
      setResendCooldownLeft((prev) => (prev > 0 ? prev - 1 : 0));
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [signupStep, expiresAtMs]);

  const finishAuth = (payload) => {
    if (payload?.sessionToken) {
      setSessionToken(payload.sessionToken);
    }
    if (payload?.user) {
      onAuthenticated(payload.user);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg("");
    setInfoMsg("");
    setGoogleBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const idToken = await cred.user.getIdToken();
      const data = await apiPost("/v1/auth/google", { idToken });
      finishAuth(data);
    } catch (err) {
      if (err?.code === "auth/popup-closed-by-user") {
        setErrorMsg("Google sign-in popup was closed before finishing.");
      } else {
        setErrorMsg(err?.message || "Google sign-in failed.");
      }
    } finally {
      setGoogleBusy(false);
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setBusy(true);
    try {
      const data = await apiPost("/v1/auth/login", {
        email: loginEmail,
        password: loginPassword,
      });
      finishAuth(data);
    } catch (err) {
      setErrorMsg(err?.message || "Could not sign in.");
    } finally {
      setBusy(false);
    }
  };

  const handleRequestSignupCode = async (e, isResend = false) => {
    if (e) e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setBusy(true);
    try {
      const data = await apiPost("/v1/auth/signup/request-code", {
        name: signupName,
        email: signupEmail,
        password: isResend ? "" : signupPassword,
        resend: isResend,
      });
      const ttlSec = Number(data?.expires_in_seconds || 300);
      setExpiresAtMs(Date.now() + ttlSec * 1000);
      setSecondsLeft(ttlSec);
      setResendCooldownLeft(Number(data?.resend_cooldown_seconds || 60));
      setOtpCode("");
      setSignupStep("verify");
      setInfoMsg(`6-digit verification code sent to ${data.email}. Enter it before the 5:00 timer runs out.`);
    } catch (err) {
      setErrorMsg(err?.message || "Could not send verification code.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifySignupCode = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    if (secondsLeft <= 0) {
      setErrorMsg("Verification code expired after 5 minutes. Request a new code to continue.");
      return;
    }
    setBusy(true);
    try {
      const data = await apiPost("/v1/auth/signup/verify-code", {
        email: signupEmail,
        code: otpCode,
      });
      finishAuth(data);
    } catch (err) {
      setErrorMsg(err?.message || "Incorrect or expired verification code.");
    } finally {
      setBusy(false);
    }
  };

  const card = (
    <div
      data-testid="auth-gate-card"
      className={`w-full max-w-md rounded-3xl bg-white p-7 shadow-[0_24px_60px_rgba(0,0,0,0.1)] sm:p-9 ${
        modal ? "my-auto max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain" : ""
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0071e3]">keeply account</p>
          <h2 data-testid="auth-heading" className="mt-1 text-2xl font-semibold tracking-tight text-[#1d1d1f]">
            {mode === "signin"
              ? "Sign in to your vault"
              : signupStep === "verify"
              ? "Verify your email"
              : "Create your Keeply account"}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-[#6e6e73]">
            {mode === "signin"
              ? "Sign in with Google or an email & password verified through Keeply."
              : signupStep === "verify"
              ? `We sent a 6-digit code to ${signupEmail}.`
              : "Sign up with your email — we’ll send a 5-minute verification code before logging you in."}
          </p>
        </div>

        {modal && onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in"
            className="rounded-full bg-[#f5f5f7] px-3 py-1 text-xs font-medium text-[#6e6e73] hover:text-[#1d1d1f] cursor-pointer"
          >
            Close
          </button>
        ) : null}
      </div>

      {/* Mode Switcher (Separate Sign In vs Sign Up) */}
      {signupStep === "form" ? (
        <div className="mt-6 grid grid-cols-2 rounded-full bg-[#f5f5f7] p-1">
          <button
            type="button"
            data-testid="auth-tab-signin"
            onClick={() => {
              setMode("signin");
              setErrorMsg("");
              setInfoMsg("");
            }}
            className={`rounded-full py-2 text-xs font-semibold transition-all cursor-pointer ${
              mode === "signin" ? "bg-white text-[#1d1d1f] shadow-xs" : "text-[#6e6e73] hover:text-[#1d1d1f]"
            }`}
          >
            Sign in
          </button>
          <button
            type="button"
            data-testid="auth-tab-signup"
            onClick={() => {
              setMode("signup");
              setErrorMsg("");
              setInfoMsg("");
            }}
            className={`rounded-full py-2 text-xs font-semibold transition-all cursor-pointer ${
              mode === "signup" ? "bg-white text-[#1d1d1f] shadow-xs" : "text-[#6e6e73] hover:text-[#1d1d1f]"
            }`}
          >
            Sign up with email
          </button>
        </div>
      ) : null}

      {/* Real Google Sign-In */}
      {signupStep === "form" ? (
        <div className="mt-5">
          <button
            type="button"
            data-testid="google-signin-button"
            disabled={googleBusy || busy}
            onClick={handleGoogleSignIn}
            className="flex h-11 w-full items-center justify-center gap-3 rounded-full border border-black/12 bg-white px-5 text-sm font-medium text-[#1d1d1f] transition-colors hover:bg-[#f5f5f7] disabled:opacity-50 cursor-pointer"
          >
            <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            {googleBusy ? "Connecting to Google…" : "Continue with Google"}
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-black/[0.08]" />
            <span className="text-[11px] font-medium text-[#86868b]">or with email &amp; password</span>
            <div className="h-px flex-1 bg-black/[0.08]" />
          </div>
        </div>
      ) : null}

      {errorMsg ? (
        <div
          data-testid="auth-error-banner"
          className="mt-4 rounded-xl bg-[#fef2f2] px-4 py-3 text-xs font-medium leading-relaxed text-[#dc2626]"
        >
          {errorMsg}
        </div>
      ) : null}

      {infoMsg ? (
        <div
          data-testid="auth-info-banner"
          className="mt-4 rounded-xl bg-[#f0f7ff] px-4 py-3 text-xs font-medium leading-relaxed text-[#0071e3]"
        >
          {infoMsg}
        </div>
      ) : null}

      {/* SIGN IN FORM */}
      {mode === "signin" ? (
        <form data-testid="signin-form" onSubmit={handlePasswordLogin} className="mt-4 space-y-4">
          <label className="block text-xs font-medium text-[#6e6e73]">
            Email address
            <div className="relative mt-1.5">
              <Mail size={15} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#86868b]" />
              <Input
                data-testid="signin-email-input"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                className="pl-10"
              />
            </div>
          </label>

          <label className="block text-xs font-medium text-[#6e6e73]">
            Password
            <div className="relative mt-1.5">
              <Lock size={15} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#86868b]" />
              <Input
                data-testid="signin-password-input"
                type={showLoginPw ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className="pr-10 pl-10"
              />
              <button
                type="button"
                onClick={() => setShowLoginPw((v) => !v)}
                aria-label={showLoginPw ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#86868b] hover:text-[#1d1d1f] cursor-pointer"
              >
                {showLoginPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </label>

          <Button data-testid="signin-submit-button" type="submit" variant="primary" disabled={busy} className="w-full">
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      ) : null}

      {/* SIGN UP FORM (Step 1: Name, Email, Password) */}
      {mode === "signup" && signupStep === "form" ? (
        <form data-testid="signup-form" onSubmit={(e) => handleRequestSignupCode(e, false)} className="mt-4 space-y-4">
          <label className="block text-xs font-medium text-[#6e6e73]">
            Full name
            <Input
              data-testid="signup-name-input"
              type="text"
              autoComplete="name"
              placeholder="Riya Sharma"
              value={signupName}
              onChange={(e) => setSignupName(e.target.value)}
              className="mt-1.5"
            />
          </label>

          <label className="block text-xs font-medium text-[#6e6e73]">
            Email address
            <Input
              data-testid="signup-email-input"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={signupEmail}
              onChange={(e) => setSignupEmail(e.target.value)}
              className="mt-1.5"
            />
          </label>

          <label className="block text-xs font-medium text-[#6e6e73]">
            Password (minimum 8 characters)
            <div className="relative mt-1.5">
              <Input
                data-testid="signup-password-input"
                type={showSignupPw ? "text" : "password"}
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Create a strong password"
                value={signupPassword}
                onChange={(e) => setSignupPassword(e.target.value)}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowSignupPw((v) => !v)}
                aria-label={showSignupPw ? "Hide password" : "Show password"}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[#86868b] hover:text-[#1d1d1f] cursor-pointer"
              >
                {showSignupPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </label>

          <Button data-testid="signup-send-code-button" type="submit" variant="primary" disabled={busy} className="w-full">
            {busy ? "Sending verification code…" : "Send 5-min verification code"}
          </Button>
        </form>
      ) : null}

      {/* SIGN UP VERIFICATION CODE STEP WITH RUNNING 5:00 TIMER */}
      {mode === "signup" && signupStep === "verify" ? (
        <form data-testid="signup-verify-form" onSubmit={handleVerifySignupCode} className="mt-5 space-y-5">
          <div className="flex items-center justify-between rounded-2xl bg-[#f5f5f7] px-4 py-3.5">
            <div className="flex items-center gap-2.5 text-xs font-medium text-[#1d1d1f]">
              <ShieldCheck size={16} className={secondsLeft > 0 ? "text-[#0071e3]" : "text-[#dc2626]"} />
              <span>{secondsLeft > 0 ? "Code valid for" : "Code expired"}</span>
            </div>
            <span
              data-testid="otp-countdown-timer"
              className={`text-base font-semibold tracking-tight tabular-nums ${
                secondsLeft <= 30 ? "text-[#dc2626]" : "text-[#1d1d1f]"
              }`}
            >
              {formatClock(secondsLeft)}
            </span>
          </div>

          <label className="block text-xs font-medium text-[#6e6e73]">
            6-digit email verification code
            <Input
              data-testid="signup-otp-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              required
              placeholder="000000"
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="mt-1.5 h-12 text-center text-xl font-semibold tracking-[0.35em] tabular-nums"
            />
          </label>

          {secondsLeft === 0 ? (
            <p className="text-xs font-medium text-[#dc2626]">
              Your 5-minute code has expired. Request a new code below — sign in is blocked until verified.
            </p>
          ) : null}

          <Button
            data-testid="signup-verify-submit-button"
            type="submit"
            variant="primary"
            disabled={busy || secondsLeft <= 0 || otpCode.length !== 6}
            className="w-full"
          >
            {busy ? "Verifying code…" : "Verify code & log in"}
          </Button>

          <div className="flex items-center justify-between border-t border-black/[0.06] pt-4 text-xs">
            <button
              type="button"
              onClick={() => {
                setSignupStep("form");
                setErrorMsg("");
                setInfoMsg("");
              }}
              className="inline-flex items-center gap-1 font-medium text-[#6e6e73] hover:text-[#1d1d1f] cursor-pointer"
            >
              <ArrowLeft size={13} />
              Edit email
            </button>

            <button
              type="button"
              data-testid="resend-otp-button"
              disabled={busy || resendCooldownLeft > 0}
              onClick={() => handleRequestSignupCode(null, true)}
              className="font-medium text-[#0071e3] disabled:text-[#86868b] hover:underline cursor-pointer"
            >
              {resendCooldownLeft > 0 ? `Resend in ${resendCooldownLeft}s` : "Resend new code"}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );

  if (modal) {
    return (
      <div
        data-testid="auth-modal-backdrop"
        className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto overscroll-contain bg-black/45 p-4 backdrop-blur-xs"
        onClick={onClose}
      >
        {card}
      </div>
    );
  }

  return <div className="flex justify-center py-8">{card}</div>;
}
