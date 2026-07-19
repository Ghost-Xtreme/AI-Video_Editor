import { useCallback, useEffect, useRef, useState } from "react";
import { checkBackendHealth } from "../services/editorApi";

export function useBackendHealth() {
  const [status, setStatus] = useState("checking");
  const [details, setDetails] = useState(null);
  const [error, setError] = useState("");
  const controllerRef = useRef(null);

  const check = useCallback(async () => {
    controllerRef.current?.abort();
    controllerRef.current = new AbortController();

    setStatus("checking");
    setError("");

    try {
      const health = await checkBackendHealth(controllerRef.current.signal);
      setDetails(health);
      setStatus(health.status === "healthy" ? "online" : "warning");
    } catch (healthError) {
      if (healthError?.name === "AbortError") return;

      setDetails(null);
      setStatus("offline");
      setError(healthError.message);
    }
  }, []);

  useEffect(() => {
    check();

    const interval = window.setInterval(check, 30000);

    return () => {
      window.clearInterval(interval);
      controllerRef.current?.abort();
    };
  }, [check]);

  return {
    status,
    details,
    error,
    check,
  };
}
