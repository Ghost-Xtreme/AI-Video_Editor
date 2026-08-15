import { useEffect, useRef, useState } from "react";
import { APP_VERSION, VIDEO_MODES } from "../../config/editorConfig";
import { useBackendHealth } from "../../hooks/useBackendHealth";
import { useEditor } from "../../state/EditorContext";
import { logout } from "../../services/authApi";
import Icon from "../common/Icon";

function BackendStatus({ health }) {
  const labels = {
    checking: "Checking backend",
    online: "Backend online",
    warning: "Backend warning",
    offline: "Backend offline",
  };

  return (
    <button
      className={`backend-status backend-status--${health.status}`}
      type="button"
      title={health.error || "Click to check the backend again"}
      onClick={health.check}
    >
      <span className="backend-status__dot" />
      <span>{labels[health.status]}</span>
      <Icon name="refresh" size={15} />
    </button>
  );
}

function AccountMenu({ user, onLoggedOut }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  async function handleLogout() {
    setOpen(false);
    try {
      await logout();
    } finally {
      onLoggedOut();
    }
  }

  return (
    <div className="account-menu" ref={menuRef}>
      <button
        className="header-action"
        type="button"
        onClick={() => setOpen((value) => !value)}
      >
        <span className="account-menu__avatar">
          {user.display_name?.[0]?.toUpperCase() || "?"}
        </span>
        <span>{user.display_name}</span>
        <Icon name="chevronDown" size={14} />
      </button>

      {open && (
        <div className="account-menu__panel">
          <span className="account-menu__email">{user.email}</span>
          <button type="button" onClick={handleLogout}>
            <Icon name="arrowLeft" size={14} />
            Log out
          </button>
        </div>
      )}
    </div>
  );
}

export default function AppHeader({ onBackToLanding, authUser, onLoggedOut }) {
  const { state, actions } = useEditor();
  const health = useBackendHealth();
  const mode = state.mode ? VIDEO_MODES[state.mode] : null;

  return (
    <header className="app-header">
      <div className="app-header__left">
        {state.screen === "mode" && onBackToLanding && (
          <button
            className="header-action"
            type="button"
            onClick={onBackToLanding}
          >
            <Icon name="arrowLeft" size={16} />
            <span>Home</span>
          </button>
        )}

        {state.screen === "editor" && (
          <button
            className="app-header__menu"
            type="button"
            aria-label="Toggle workspace navigation"
            onClick={actions.toggleMobileSidebar}
          >
            <Icon name="menu" size={21} />
          </button>
        )}

        <button
          className="brand"
          type="button"
          onClick={() => {
            if (state.screen === "editor" || state.screen === "voiceover-studio") {
              actions.returnToMode();
            }
          }}
        >
          <span className="brand__mark">
            <Icon name="play" size={19} />
          </span>
          <span className="brand__copy">
            <strong>AYNX</strong>
            <small>Video Editing AI · {APP_VERSION}</small>
          </span>
        </button>

        {mode && (
          <span className={`mode-pill mode-pill--${mode.accent}`}>
            <Icon name={mode.icon} size={15} />
            {mode.compactName}
            <span>{mode.ratio}</span>
          </span>
        )}
      </div>

      <div className="app-header__actions">
        <BackendStatus health={health} />

        {state.screen === "editor" && (
          <>
            <button
              className="header-action"
              type="button"
              onClick={actions.toggleHistory}
            >
              <Icon name="history" size={18} />
              <span>History</span>
              {state.history.length > 0 && (
                <small>{state.history.length}</small>
              )}
            </button>

            <button
              className="header-action"
              type="button"
              onClick={actions.toggleSettingsDrawer}
            >
              <Icon name="settings" size={18} />
              <span>Help</span>
            </button>
          </>
        )}

        {authUser && <AccountMenu user={authUser} onLoggedOut={onLoggedOut} />}
      </div>
    </header>
  );
}
