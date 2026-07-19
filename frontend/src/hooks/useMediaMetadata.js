import { useEffect, useState } from "react";
import {
  readAudioMetadata,
  readVideoMetadata,
} from "../utils/mediaMetadata";

export function useMediaMetadata(videoFile, audioFile) {
  const [videoMetadata, setVideoMetadata] = useState(null);
  const [audioMetadata, setAudioMetadata] = useState(null);
  const [videoError, setVideoError] = useState("");
  const [audioError, setAudioError] = useState("");
  const [loadingVideo, setLoadingVideo] = useState(false);
  const [loadingAudio, setLoadingAudio] = useState(false);

  useEffect(() => {
    let cancelled = false;

    if (!videoFile) {
      setVideoMetadata(null);
      setVideoError("");
      setLoadingVideo(false);
      return undefined;
    }

    setLoadingVideo(true);
    setVideoError("");

    readVideoMetadata(videoFile)
      .then((metadata) => {
        if (!cancelled) setVideoMetadata(metadata);
      })
      .catch((error) => {
        if (!cancelled) {
          setVideoMetadata(null);
          setVideoError(error.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingVideo(false);
      });

    return () => {
      cancelled = true;
    };
  }, [videoFile]);

  useEffect(() => {
    let cancelled = false;

    if (!audioFile) {
      setAudioMetadata(null);
      setAudioError("");
      setLoadingAudio(false);
      return undefined;
    }

    setLoadingAudio(true);
    setAudioError("");

    readAudioMetadata(audioFile)
      .then((metadata) => {
        if (!cancelled) setAudioMetadata(metadata);
      })
      .catch((error) => {
        if (!cancelled) {
          setAudioMetadata(null);
          setAudioError(error.message);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingAudio(false);
      });

    return () => {
      cancelled = true;
    };
  }, [audioFile]);

  return {
    videoMetadata,
    audioMetadata,
    videoError,
    audioError,
    loadingVideo,
    loadingAudio,
  };
}
