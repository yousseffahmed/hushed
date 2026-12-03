import { useCallback, useEffect, useRef, useState } from "react";
import { getBlob, ref } from "firebase/storage";
import { getFirebaseServices } from "@/lib/firebase";
import { secretGardenConfig } from "@/lib/secretGardenConfig";

export function useGardenAudio() {
  const player = useRef<HTMLAudioElement>(null);
  const download = useRef<Promise<Blob> | undefined>(undefined);
  const fade = useRef(0);
  const active = useRef(false);
  const [status, setStatus] = useState<"loading" | "ready" | "unavailable">("loading");
  const [playing, setPlaying] = useState(false);

  const pause = useCallback(() => {
    cancelAnimationFrame(fade.current);
    player.current?.pause();
  }, []);

  useEffect(() => {
    const audio = player.current!;
    let disposed = false;
    let url: string | undefined;
    active.current = true;
    function onPlay() { setPlaying(true); }
    function onPause() { setPlaying(false); }
    function onError() { setStatus("unavailable"); }
    audio.addEventListener("playing", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("error", onError);
    window.addEventListener("pagehide", pause);

    download.current ??= getBlob(ref(getFirebaseServices().storage, secretGardenConfig.storagePath), secretGardenConfig.maxAudioBytes);
    download.current
      .then((blob) => {
        if (disposed) return;
        // A blob URL keeps playback inside the authenticated session without a shared download token.
        url = URL.createObjectURL(blob.type === "audio/mpeg" ? blob : new Blob([blob], { type: "audio/mpeg" }));
        audio.src = url;
        setStatus("ready");
      }).catch(() => { if (!disposed) setStatus("unavailable"); });

    return () => {
      disposed = true;
      active.current = false;
      pause();
      window.removeEventListener("pagehide", pause);
      audio.removeEventListener("playing", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("error", onError);
      audio.removeAttribute("src");
      audio.load();
      if (url) URL.revokeObjectURL(url);
    };
  }, [pause]);

  const play = useCallback(async () => {
    const audio = player.current;
    if (!audio?.hasAttribute("src") || document.hidden) return false;
    cancelAnimationFrame(fade.current);
    const fadeIn = audio.currentTime === 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    audio.volume = fadeIn ? 0.06 : 1;
    try { await audio.play(); } catch { return false; }
    if (!active.current || audio.paused) return false;
    if (fadeIn && audio.volume < 0.1) {
      const start = performance.now();
      const step = (now: number) => {
        if (audio.paused) return;
        audio.volume = Math.min(1, 0.06 + (now - start) / 1800);
        if (audio.volume < 1) fade.current = requestAnimationFrame(step);
      };
      fade.current = requestAnimationFrame(step);
    }
    return true;
  }, []);

  return { player, status, playing, play, pause };
}
