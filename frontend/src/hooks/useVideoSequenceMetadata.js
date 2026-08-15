import { useEffect, useMemo, useState } from "react";
import { readVideoMetadata } from "../utils/mediaMetadata";

export function useVideoSequenceMetadata(files) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const selected = Array.from(files || []);
    if (!selected.length) {
      setItems([]);
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    Promise.all(
      selected.map(async (file, index) => {
        try {
          const metadata = await readVideoMetadata(file);
          return { file, index, metadata, error: "" };
        } catch (error) {
          return { file, index, metadata: null, error: error.message };
        }
      })
    ).then((results) => {
      if (!cancelled) {
        setItems(results);
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [files]);

  return useMemo(() => {
    let cursor = 0;
    const clips = items.map((item) => {
      const duration = Number(item.metadata?.duration) || 0;
      const result = { ...item, offset: cursor, duration };
      cursor += duration;
      return result;
    });
    return { clips, totalDuration: cursor, loading };
  }, [items, loading]);
}
