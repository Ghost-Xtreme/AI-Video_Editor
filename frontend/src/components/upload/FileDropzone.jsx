import { useRef, useState } from "react";
import { acceptStringForType } from "../../utils/fileValidation";
import Icon from "../common/Icon";

export default function FileDropzone({
  type,
  title,
  description,
  file,
  error,
  onSelect,
  multiple = false,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const isVideo = type === "video";

  function chooseFile() {
    inputRef.current?.click();
  }

  function receiveFiles(fileList) {
    const received = Array.from(fileList || []);
    if (!received.length) return;
    onSelect(multiple ? received : received[0]);
  }

  function handleDrop(event) {
    event.preventDefault();
    setDragging(false);
    receiveFiles(event.dataTransfer.files);
  }

  return (
    <section
      className={`dropzone ${dragging ? "is-dragging" : ""} ${
        file ? "has-file" : ""
      } ${error ? "has-error" : ""}`}
      onDragEnter={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setDragging(false);
        }
      }}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        className="visually-hidden"
        type="file"
        accept={acceptStringForType(type)}
        multiple={multiple}
        onChange={(event) => {
          receiveFiles(event.target.files);
          event.target.value = "";
        }}
      />

      <span className={`dropzone__icon dropzone__icon--${type}`}>
        <Icon name={isVideo ? "video" : "microphone"} size={28} />
      </span>

      <div className="dropzone__copy">
        <span className="dropzone__number">{isVideo ? "01" : "02"}</span>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>

      <button className="dropzone__button" type="button" onClick={chooseFile}>
        <Icon name="folder" size={18} />
        {multiple
          ? file
            ? "Add more videos"
            : "Choose one or more videos"
          : file
            ? "Replace file"
            : "Browse files"}
      </button>

      <span className="dropzone__hint">
        or drag and drop your {isVideo ? (multiple ? "videos" : "video") : "voiceover"} here
      </span>

      {error && (
        <span className="dropzone__error" role="alert">
          <Icon name="warning" size={16} />
          {error}
        </span>
      )}
    </section>
  );
}
