import { useCallback, useEffect, useRef, useState } from "react";
import { getBlob, ref } from "firebase/storage";
import { getFirebaseServices } from "@/lib/firebase";
import { secretGardenConfig } from "@/lib/secretGardenConfig";

type AudioStatus = "loading" | "ready" | "playing" | "paused" | "muted" | "autoplay-blocked"
  | "missing" | "denied" | "network-error" | "unsupported" | "playback-error";

function downloadError(error: unknown): AudioStatus {
  const code = typeof error === "object" && error && "code" in error ? error.code : undefined;
  if (code === "storage/object-not-found") return "missing";
  if (code === "storage/unauthorized" || code === "storage/unauthenticated") return "denied";
  if (code === "storage/unknown" || code === "storage/retry-limit-exceeded" || !navigator.onLine) return "network-error";
  return "playback-error";
}

export function useGardenAudio() {
  const player = useRef<HTMLAudioElement>(null);
  const download = useRef<Promise<Blob> | undefined>(undefined);
  const fade = useRef(0);
  const playAttempt = useRef(0);
  const [status, setStatus] = useState<AudioStatus>("loading");
  const [loadAttempt, setLoadAttempt] = useState(0);

  const pause = useCallback(() => {
    playAttempt.current++;
    cancelAnimationFrame(fade.current);
    const audio = player.current;
    if (audio?.hasAttribute("src") && !audio.error) {
      audio.pause();
      setStatus("paused");
    }
  }, []);

  const play = useCallback(async () => {
    const audio = player.current;
    if (!audio?.hasAttribute("src") || document.hidden) return;
    const attempt = ++playAttempt.current;
    cancelAnimationFrame(fade.current);
    const fadeIn = audio.currentTime === 0 && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    audio.muted = false;
    audio.volume = fadeIn ? 0.06 : 1;
    try {
      // Call play before yielding so the sound button retains Safari's user activation.
      await audio.play();
    } catch (error) {
      if (attempt !== playAttempt.current) return;
      const name = error instanceof DOMException ? error.name : "";
      if (name === "NotAllowedError") setStatus("autoplay-blocked");
      else if (name === "NotSupportedError") setStatus("unsupported");
      else if (name === "AbortError") setStatus("paused");
      else setStatus("playback-error");
      return;
    }
    if (attempt !== playAttempt.current || audio.paused) return;
    if (fadeIn && audio.volume < 0.1) {
      const start = performance.now();
      const step = (now: number) => {
        if (audio.paused) return;
        audio.volume = Math.min(1, 0.06 + (now - start) / 1800);
        if (audio.volume < 1) fade.current = requestAnimationFrame(step);
      };
      fade.current = requestAnimationFrame(step);
    }
  }, []);

  useEffect(() => {
    const audio = player.current!;
    let disposed = false;
    let url: string | undefined;
    function onPlay() { setStatus(audio.muted ? "muted" : "playing"); }
    function onPause() { if (!audio.error) setStatus("paused"); }
    function onVolumeChange() {
      setStatus((current) => current === "playing" || current === "muted" ? (audio.muted ? "muted" : "playing") : current);
    }
    function onError() {
      switch (audio.error?.code) {
        case 1: setStatus("paused"); break;
        case 2: setStatus("network-error"); break;
        case 4: setStatus("unsupported"); break;
        default: setStatus("playback-error");
      }
    }
    function onVisibilityChange() { if (document.hidden) pause(); }
    audio.addEventListener("playing", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("volumechange", onVolumeChange);
    audio.addEventListener("error", onError);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", pause);

    const timeout = window.setTimeout(() => {
      setStatus((current) => current === "loading" ? "network-error" : current);
    }, 15000);
    const request = download.current ??= getBlob(ref(getFirebaseServices().storage, secretGardenConfig.storagePath), secretGardenConfig.maxAudioBytes);
    request
      .then((blob) => {
        if (disposed) return;
        if (!blob.size) { setStatus("missing"); return; }
        if (blob.type && !["audio/mpeg", "audio/mp3", "application/octet-stream"].includes(blob.type)) {
          setStatus("unsupported");
          return;
        }
        // A blob URL keeps playback inside the authenticated session without a shared download token.
        url = URL.createObjectURL(blob.type === "audio/mpeg" ? blob : new Blob([blob], { type: "audio/mpeg" }));
        audio.src = url;
        setStatus("ready");
        void play();
      }).catch((error: unknown) => {
        if (!disposed) setStatus(downloadError(error));
      }).finally(() => {
        window.clearTimeout(timeout);
        if (download.current === request) download.current = undefined;
      });

    return () => {
      disposed = true;
      playAttempt.current++;
      cancelAnimationFrame(fade.current);
      window.clearTimeout(timeout);
      window.removeEventListener("pagehide", pause);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      audio.removeEventListener("playing", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("volumechange", onVolumeChange);
      audio.removeEventListener("error", onError);
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      if (url) URL.revokeObjectURL(url);
    };
  }, [loadAttempt, pause, play]);

  function toggleSound() {
    const audio = player.current;
    if (!audio || status === "loading") return;
    if (!audio.paused && !audio.error) audio.muted = !audio.muted;
    else if (audio.hasAttribute("src") && !audio.error) void play();
    else {
      setStatus("loading");
      setLoadAttempt((current) => current + 1);
    }
  }

  return { player, status, toggleSound, pause };
}
