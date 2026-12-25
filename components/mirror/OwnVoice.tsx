"use client";
import { useEffect, useRef, useState } from "react";
import { hush } from "@/lib/audio";
import { send } from "@/lib/game/mic";
import type { english } from "@/lib/mirror/read";
import { PROBLEMS, type T } from "../game/shared";

/** One sentence the speaker said, in their own voice, with the Bengali words put in. They agree to it each time, and nothing is kept. */
export function OwnVoice({ audio, pass, words, t }: { audio: Blob; pass: string; words: ReturnType<typeof english>; t: T }) {
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [out, setOut] = useState<{ said: string; text: string; url: string } | null>(null);
  const player = useRef<HTMLAudioElement>(null);
  const gone = useRef(false);
  useEffect(() => { gone.current = false; return () => { gone.current = true; }; }, []);
  useEffect(() => {
    if (!out) return;
    hush();
    player.current?.play().catch(() => {}); // a phone may want a tap; the player is there
    return () => URL.revokeObjectURL(out.url);
  }, [out]);

  async function make() {
    setBusy(true); setProblem("");
    try {
      const made = await send("/game/mirror/voice", { pass, consent: "1", keep: words.map((w) => w.said) }, audio);
      const sound = Uint8Array.from(atob(made.audio), (c) => c.charCodeAt(0));
      if (!gone.current) setOut({ said: made.said, text: made.text, url: URL.createObjectURL(new Blob([sound], { type: "audio/mpeg" })) });
    } catch (e) { const m = (e as Error).message; if (!gone.current) setProblem(PROBLEMS[m] ? m : "other"); }
    if (!gone.current) setBusy(false);
  }
  const fresh = (w: string) => words.some((x) => x.swap!.text.split(" ").some((part) => w.startsWith(part)));

  return <section className="own"><h2>{t("নিজের গলায় শুনুন", "Hear it in your own voice")}</h2>
    {out ? <>
      <p className="own-said">{out.said}</p>
      <p className="own-text">{out.text.split(" ").map((w, i) => <span key={i} className={fresh(w) ? "new" : ""}>{w} </span>)}</p>
      <audio ref={player} src={out.url} controls onPlay={hush} />
      <p className="small">{t("এটা আপনার গলা থেকে AI-এর বানানো। আপনি এই কথাগুলো ঠিক এভাবে বলেননি।", "AI made this from your voice. You did not say it in these words.")}</p>
    </> : <>
      <p className="small">{t("আপনার বলা একটা বাক্য, ইংরেজির জায়গায় বাংলা শব্দ বসিয়ে।", "A sentence you just said, with the Bengali words put in.")}</p>
      <label className="tick"><input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
        <span>{t("আমার বয়স ১৮ বা তার বেশি, আর এটা আমার নিজের গলা। এই বাক্যটা বলার জন্য Sarvam AI আমার গলা নকল করুক, তাতে আমি রাজি। এই অ্যাপ গলাটা রাখে না।", "I am 18 or older and this is my own voice. I agree that Sarvam AI copies it to say this sentence. This app does not keep the voice.")}</span></label>
      {problem && <p className="problem" role="alert">{t(...PROBLEMS[problem])}</p>}
      <button className="wide" disabled={!agreed || busy} onClick={make} aria-live="polite">{busy ? t("আপনার গলা তৈরি হচ্ছে…", "Making your voice…") : t("আমার গলায় শোনাও", "Say it in my voice")}</button>
    </>}
  </section>;
}
