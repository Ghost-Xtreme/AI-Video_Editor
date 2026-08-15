import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { EditorProvider } from "./state/EditorContext";
import "./styles/index.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <EditorProvider>
      <App />
    </EditorProvider>
  </StrictMode>
);
