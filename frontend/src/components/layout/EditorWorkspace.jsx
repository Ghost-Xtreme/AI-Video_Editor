import { useEditor } from "../../state/EditorContext";
import CustomizeStep from "../customize/CustomizeStep";
import PresetStep from "../presets/PresetStep";
import RenderStep from "../render/RenderStep";
import ResultStep from "../result/ResultStep";
import UploadStep from "../upload/UploadStep";
import EditorSidebar from "./EditorSidebar";
import WorkspaceHeader from "./WorkspaceHeader";

export default function EditorWorkspace({ onRender, onCancel }) {
  const { state } = useEditor();

  const steps = {
    upload: <UploadStep />,
    preset: <PresetStep />,
    customize: <CustomizeStep />,
    render: <RenderStep onRender={onRender} onCancel={onCancel} />,
    result: <ResultStep />,
  };

  return (
    <div className="editor-shell">
      <EditorSidebar />
      <main className="workspace">
        <WorkspaceHeader />
        {steps[state.currentStep] || steps.upload}
      </main>
    </div>
  );
}
