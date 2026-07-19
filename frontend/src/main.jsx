import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import PasswordGate from "./components/overlays/PasswordGate";
import { EditorProvider } from "./state/EditorContext";
import "./styles/index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <PasswordGate>
      <EditorProvider>
        <App />
      </EditorProvider>
    </PasswordGate>
  </StrictMode>
);
