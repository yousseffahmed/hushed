"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { Heart, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { coupleUsers } from "@/lib/coupleUsers";
import { getFirebaseServices, isFirebaseConfigured } from "@/lib/firebase";
import { secretGardenConfig } from "@/lib/secretGardenConfig";
import { takeGardenEntry } from "@/hooks/useSecretGardenGesture";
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
  const { player, status, playing, play, pause } = useGardenAudio();
  const [entered, setEntered] = useState(false);
  const [readyToEnter, setReadyToEnter] = useState(false);
  const [notice, setNotice] = useState("");
  const fromHome = useRef<boolean | null>(null);

  useEffect(() => {
    if (fromHome.current === null) fromHome.current = takeGardenEntry();
  }, []);

  useEffect(() => {
    if (entered) return;
    if (status === "loading") {
      const timeout = setTimeout(() => setEntered(true), 2600);
      return () => clearTimeout(timeout);
    }
    if (status === "unavailable") { setEntered(true); return; }
    if (!fromHome.current) { setReadyToEnter(true); return; }
    let current = true;
    play().then((ok) => {
      if (!current) return;
      if (ok) setEntered(true);
      else setReadyToEnter(true);
    });
    return () => { current = false; };
  }, [entered, play, status]);

  useEffect(() => {
    if (!notice) return;
    const timeout = setTimeout(() => setNotice(""), 3300);
    return () => clearTimeout(timeout);
  }, [notice]);

  function enter() {
    setEntered(true);
    void play().then((ok) => { if (!ok) setNotice("Sound is paused."); });
  }

  function toggleSound() {
    if (playing) { pause(); return; }
    if (status !== "ready") {
      setNotice(status === "loading" ? "Our song is loading." : "Our song is unavailable.");
      return;
    }
    void play().then((ok) => { if (!ok) setNotice("Sound could not start. Tap again to retry."); });
  }

  return <main className="secret-garden" data-entered={entered}>
    <audio ref={player} loop preload="auto" />
    <LilyCanvas entered={entered} />
    <Link href="/" replace onClick={pause} className="garden-control garden-close" aria-label="Close garden" title="Close garden"><X size={20} /></Link>
    {entered && <button type="button" className="garden-control garden-sound" onClick={toggleSound}
      aria-label={playing ? "Pause music" : "Play music"} title={playing ? "Pause music" : `Play ${secretGardenConfig.soundtrack}`}>
      {playing ? <Volume2 size={19} /> : <VolumeX size={19} />}
    </button>}
    {!entered && readyToEnter && <button type="button" className="garden-enter" onClick={enter}><Heart size={19} strokeWidth={1.2} />Touch to enter</button>}
    {entered && <header className="garden-dedication">
      <p className="garden-for">{secretGardenConfig.dedication}</p>
      <h1>{secretGardenConfig.message}</h1>
      <p className="garden-signature">{secretGardenConfig.signature}</p>
    </header>}
    {notice && <p className="garden-notice" role="status">{notice}</p>}
  </main>;
}
