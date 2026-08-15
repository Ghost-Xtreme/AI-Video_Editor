import { useEffect, useState } from "react";
import { getAuthProviders, login, oauthStartUrl, signup } from "../services/authApi";
import { GoogleIcon, AppleIcon, MicrosoftIcon, GithubIcon } from "./ProviderIcons";
import Button from "../components/common/Button";
import Icon from "../components/common/Icon";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";

const SOCIAL_PROVIDERS = [
  { id: "google", label: "Google", Icon: GoogleIcon },
  { id: "github", label: "GitHub", Icon: GithubIcon },
  { id: "apple", label: "Apple", Icon: AppleIcon },
  { id: "microsoft", label: "Microsoft", Icon: MicrosoftIcon },
];

export default function AuthPage({ onAuthenticated }) {
  const [mode, setMode] = useState("login");
  const [providers, setProviders] = useState({ email: true });
  const [providersLoading, setProvidersLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    const timeout = window.setTimeout(() => controller.abort(), 2500);

    getAuthProviders(controller.signal)
      .then((availableProviders) => {
        if (active) setProviders(availableProviders);
      })
      .catch(() => {})
      .finally(() => {
        window.clearTimeout(timeout);
        if (active) setProvidersLoading(false);
      });

    return () => {
      active = false;
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, []);

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (mode === "signup" && password !== confirmPassword) {
      setError("Passwords don't match.");
      return;
    }

    setSubmitting(true);
    try {
      const user =
        mode === "signup"
          ? await signup({ email, password, displayName })
          : await login({ email, password });
      onAuthenticated(user);
    } catch (submitError) {
      setError(submitError.message || "Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleSocial(providerId) {
    if (!providers?.[providerId]) return;
    window.location.href = oauthStartUrl(providerId);
  }

  const isSignup = mode === "signup";
  const availableSocialProviders = providers
    ? SOCIAL_PROVIDERS.filter(({ id }) => providers[id])
    : [];

  return (
    <main className="auth-screen">
      <div className="auth-screen__backdrop" />

      <section className="auth-panel" aria-labelledby="auth-title">
        <span className="auth-panel__eyebrow">
          <Icon name="sparkle" size={14} />
          AYNX
        </span>
        <h1 id="auth-title">
          {isSignup ? (
            <>
              Create your
              <br />
              <span className="auth-gradient-text">account.</span>
            </>
          ) : (
            <>
              Welcome
              <br />
              <span className="auth-gradient-text">back.</span>
            </>
          )}
        </h1>
        <p>
          {isSignup
            ? "Sign up to start editing with AYNX's AI-powered video and voiceover tools."
            : "Log in to pick up right where you left off."}
        </p>
      </section>

      <section className="auth-card">
        {!providersLoading && availableSocialProviders.length > 0 && (
          <div
            className={`auth-card__social ${availableSocialProviders.length === 1 ? "auth-card__social--single" : ""}`}
          >
          {availableSocialProviders.map(({ id, label, Icon: BrandIcon }) => (
            <button
              type="button"
              key={id}
              className="auth-social-button"
              onClick={() => handleSocial(id)}
              aria-label={`Continue with ${label}`}
            >
              <BrandIcon size={17} />
              <span>Continue with {label}</span>
            </button>
          ))}
          </div>
        )}

        {availableSocialProviders.length === 0 && (
          <div className="auth-social-empty" role="status">
            <span className="auth-social-empty__icon"><ShieldCheck size={19} /></span>
            <span>
              <strong>Email sign-in is ready</strong>
              <small>
                {providersLoading
                  ? "Checking optional social sign-in in the background…"
                  : "Social sign-in is not configured on this installation."}
              </small>
            </span>
          </div>
        )}

        <div className="auth-card__divider">
          <span>
            {availableSocialProviders.length > 0 ? "or continue with email" : "secure email sign-in"}
          </span>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {isSignup && (
            <label className="auth-field">
              <span>Name</span>
              <input
                type="text"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                placeholder="Your name"
                autoComplete="name"
              />
            </label>
          )}

          <label className="auth-field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>

          <label className="auth-field">
            <span>Password</span>
            <span className="auth-password-input">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={isSignup ? "At least 8 characters" : "Your password"}
                autoComplete={isSignup ? "new-password" : "current-password"}
                minLength={isSignup ? 8 : undefined}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </span>
          </label>

          {isSignup && (
            <label className="auth-field">
              <span>Confirm password</span>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Type it again"
                autoComplete="new-password"
                required
              />
            </label>
          )}

          {error && <p className="auth-form__error" role="alert">{error}</p>}

          <Button type="submit" variant="primary" block loading={submitting}>
            {isSignup ? "Create account" : "Log in"}
          </Button>
        </form>

        <p className="auth-card__toggle">
          {isSignup ? (
            <>
              Already have an account?{" "}
              <button type="button" onClick={() => switchMode("login")}>
                Log in
              </button>
            </>
          ) : (
            <>
              Don't have an account?{" "}
              <button type="button" onClick={() => switchMode("signup")}>
                Sign up
              </button>
            </>
          )}
        </p>
      </section>
    </main>
  );
}
