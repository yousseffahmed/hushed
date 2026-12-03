"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const entryKey = "yushef:garden-entry";

export function takeGardenEntry(): boolean {
  try {
    const time = Number(sessionStorage.getItem(entryKey));
    sessionStorage.removeItem(entryKey);
    return time > 0 && Date.now() - time < 15000;
  } catch { return false; }
}

export function useSecretGardenGesture(allowed: boolean) {
  const router = useRouter();
  const [revealing, setRevealing] = useState(false);
  const taps = useRef({ first: 0, count: 0 });
  const transition = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(transition.current), []);

  function tapWordmark() {
    if (!allowed || transition.current !== undefined) return;
    const now = performance.now();
    if (!taps.current.count || now - taps.current.first > 3000) taps.current = { first: now, count: 0 };
    if (++taps.current.count !== 5) return;
    setRevealing(true);
    transition.current = setTimeout(() => {
      try { sessionStorage.setItem(entryKey, String(Date.now())); } catch { /* Storage is optional. */ }
      router.push("/secret-garden");
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 650);
  }

  return { revealing, tapWordmark };
}
