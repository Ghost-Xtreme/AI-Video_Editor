import { useEffect, useState } from "react";
import { checkBackendHealth } from "../../services/editorApi";
import { getStoredAppPassword, setStoredAppPassword } from "../../services/appPassword";

export default function PasswordGate({ children }) {
  const [state, setState] = useState("checking");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    checkBackendHealth()
      .then(() => setState("unlocked"))
      .catch((healthError) => {
        // Only block on a real "wrong/missing password" response. Any other
        // failure (backend offline, network hiccup) lets the app through -
        // its own connection banner explains that case.
        setState(healthError?.status === 401 ? "locked" : "unlocked");
      });
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    setStoredAppPassword(password);

    try {
      await checkBackendHealth();
      setState("unlocked");
    } catch (healthError) {
      setStoredAppPassword("");
      setError(
        healthError?.status === 401
          ? "That password is not correct. Please try again."
          : "Could not reach the backend. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (state === "checking") return null;
  if (state === "unlocked") return children;

  return (
    <div className="password-gate">
      <form className="password-gate__card" onSubmit={handleSubmit}>
        <h1>AI Video Editor</h1>
        <p>Enter the app password to continue.</p>
        <input
          type="password"
          autoFocus
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {error ? <span className="password-gate__error">{error}</span> : null}
        <button type="submit" disabled={submitting || !password}>
          {submitting ? "Checking..." : "Continue"}
        </button>
      </form>
    </div>
  );
}
