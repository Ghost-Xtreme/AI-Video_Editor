import { useEditor } from "../../state/EditorContext";
import Button from "../common/Button";

const STEP_CONTENT = {
  upload: {
    eyebrow: "STEP 1 OF 4",
    title: "Upload your source media",
    description:
      "Choose the gameplay or source video and the voiceover that will drive captions, cuts and motion timing.",
  },
  preset: {
    eyebrow: "STEP 2 OF 4",
    title: "Choose an editing direction",
    description:
      "Start with a purpose-built preset, then adjust every setting in the next step.",
  },
  customize: {
    eyebrow: "STEP 3 OF 4",
    title: "Customize the editing system",
    description:
      "Control captions, silence removal, punch zooms, canvas treatment, quality and duration.",
  },
  render: {
    eyebrow: "STEP 4 OF 4",
    title: "Review and create your video",
    description:
      "Inspect the generated backend command and start the local AI editing pipeline.",
  },
  result: {
    eyebrow: "RENDER COMPLETE",
    title: "Your edited video is ready",
    description:
      "Preview the result, download the MP4 or create another version with different settings.",
  },
};

export default function WorkspaceHeader() {
  const { state, actions } = useEditor();
  const content = STEP_CONTENT[state.currentStep] || STEP_CONTENT.upload;

  return (
    <header className="workspace-header">
      <div>
        <span className="workspace-header__eyebrow">{content.eyebrow}</span>
        <h1>{content.title}</h1>
        <p>{content.description}</p>
      </div>

      {state.currentStep !== "upload" &&
        state.render.status !== "rendering" && (
          <Button
            type="button"
            variant="ghost"
            icon="back"
            onClick={() => {
              const order = ["upload", "preset", "customize", "render"];
              const currentIndex = order.indexOf(state.currentStep);
              actions.setStep(order[Math.max(0, currentIndex - 1)]);
            }}
          >
            Previous step
          </Button>
        )}
    </header>
  );
}
