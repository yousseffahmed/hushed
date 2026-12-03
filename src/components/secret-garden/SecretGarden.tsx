"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { Heart, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useState } from "react";
import { coupleUsers } from "@/lib/coupleUsers";
import { getFirebaseServices, isFirebaseConfigured } from "@/lib/firebase";
import { secretGardenConfig } from "@/lib/secretGardenConfig";
import { useGardenAudio } from "./useGardenAudio";

const LilyCanvas = dynamic(() => import("./LilyCanvas"), { ssr: false });

export function SecretGarden() {
  const [uid, setUid] = useState<string | null | undefined>();

  useEffect(() => {
    if (!isFirebaseConfigured()) { setUid(null); return; }
    return onAuthStateChanged(getFirebaseServices().auth, (user) => setUid(user?.uid ?? null), () => setUid(null));
  }, []);

  if (uid && coupleUsers.allowedUserIds.some((allowed) => allowed === uid)) return <Garden key={uid} />;

  return <main className="secret-garden garden-locked">
    {uid === undefined ? <Heart size={19} aria-label="Opening" /> : <>
      <p>{uid ? "This garden is private." : "Sign in to open the garden."}</p>
      <Link href="/" replace>Back to yushef</Link>
    </>}
  </main>;
}

function Garden() {
  const { player, status, toggleSound, pause } = useGardenAudio();
  const label = soundLabels[status] ?? "Play music";
  const notice = soundNotices[status];

  return <main className="secret-garden">
    <audio ref={player} loop preload="auto" />
    <LilyCanvas entered />
    <Link href="/" replace onClick={pause} className="garden-control garden-close" aria-label="Close garden" title="Close garden"><X size={20} /></Link>
    <button type="button" className="garden-control garden-sound" onClick={toggleSound} disabled={status === "loading"}
      aria-label={label} title={label === "Play music" ? `Play ${secretGardenConfig.soundtrack}` : label}>
      {status === "playing" ? <Volume2 size={19} /> : <VolumeX size={19} />}
    </button>
    <header className="garden-dedication">
      <p className="garden-for">{secretGardenConfig.dedication}</p>
      <h1>{secretGardenConfig.message}</h1>
      <p className="garden-signature">{secretGardenConfig.signature}</p>
    </header>
    {notice && <p className="garden-notice" role="status">{notice}</p>}
  </main>;
}

const soundLabels: Partial<Record<ReturnType<typeof useGardenAudio>["status"], string>> = {
  loading: "Loading music", playing: "Mute music", muted: "Unmute music", paused: "Resume music"
};

const soundNotices: Partial<Record<ReturnType<typeof useGardenAudio>["status"], string>> = {
  "autoplay-blocked": "Tap to hear our song ♡",
  missing: "Our song hasn't been uploaded yet.",
  denied: "Storage denied access to our song.",
  "network-error": "Our song couldn't load. Tap to retry.",
  unsupported: "This file isn't a supported MP3.",
  "playback-error": "Our song couldn't play. Tap to retry."
};
