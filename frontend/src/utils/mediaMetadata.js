export function createMediaObjectUrl(file) {
  return file ? URL.createObjectURL(file) : "";
}

export function revokeMediaObjectUrl(url) {
  if (url) URL.revokeObjectURL(url);
}

export function readVideoMetadata(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("No video file was provided."));
      return;
    }

    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";

    video.onloadedmetadata = () => {
      const metadata = {
        duration: Number.isFinite(video.duration) ? video.duration : 0,
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
        aspectRatio:
          video.videoHeight > 0 ? video.videoWidth / video.videoHeight : 0,
      };

      URL.revokeObjectURL(url);
      resolve(metadata);
    };

    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("The browser could not read the video metadata."));
    };

    video.src = url;
  });
}

export function readAudioMetadata(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("No audio file was provided."));
      return;
    }

    const url = URL.createObjectURL(file);
    const audio = document.createElement("audio");
    audio.preload = "metadata";

    audio.onloadedmetadata = () => {
      const metadata = {
        duration: Number.isFinite(audio.duration) ? audio.duration : 0,
      };

      URL.revokeObjectURL(url);
      resolve(metadata);
    };

    audio.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("The browser could not read the voiceover metadata."));
    };

    audio.src = url;
  });
}

export function describeAspectRatio(width, height) {
  if (!width || !height) return "Unknown ratio";

  const ratio = width / height;

  if (Math.abs(ratio - 16 / 9) < 0.05) return "16:9 landscape";
  if (Math.abs(ratio - 9 / 16) < 0.05) return "9:16 vertical";
  if (Math.abs(ratio - 1) < 0.05) return "1:1 square";
  if (ratio > 1) return "Landscape";
  return "Portrait";
}

export function compareMediaDurations(videoDuration, audioDuration) {
  const video = Number(videoDuration) || 0;
  const audio = Number(audioDuration) || 0;

  if (!video || !audio) {
    return {
      status: "unknown",
      message: "Duration comparison is not available.",
    };
  }

  const difference = video - audio;

  if (Math.abs(difference) <= 1) {
    return {
      status: "matched",
      message: "Video and voiceover durations are closely matched.",
    };
  }

  if (difference > 0) {
    return {
      status: "video-longer",
      message: `The video is approximately ${Math.round(difference)} seconds longer than the voiceover.`,
    };
  }

  return {
    status: "audio-longer",
    message: `The voiceover is approximately ${Math.round(Math.abs(difference))} seconds longer than the video.`,
  };
}
