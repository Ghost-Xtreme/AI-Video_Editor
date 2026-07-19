import { useEffect } from "react";
import Icon from "./Icon";

export default function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;

    const timeout = window.setTimeout(onClose, toast.duration || 5000);
    return () => window.clearTimeout(timeout);
  }, [toast, onClose]);

  if (!toast) return null;

  const iconName =
    toast.type === "success"
      ? "success"
      : toast.type === "error"
        ? "error"
        : toast.type === "warning"
          ? "warning"
          : "info";

  return (
    <aside className={`toast toast--${toast.type || "info"}`} role="status">
      <span className="toast__icon">
        <Icon name={iconName} size={22} />
      </span>
      <span className="toast__copy">
        <strong>{toast.title}</strong>
        {toast.message && <span>{toast.message}</span>}
      </span>
      <button
        className="toast__close"
        type="button"
        aria-label="Dismiss notification"
        onClick={onClose}
      >
        <Icon name="close" size={17} />
      </button>
    </aside>
  );
}
