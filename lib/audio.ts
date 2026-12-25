import clips from "@/data/clips.json";
import type { Language as Lang } from "@/lib/game/languages";

const CACHE = "borno-khata-voice-1";
const fixed = clips as Record<string, { file: string }>;
const ready = new Map<string, string>(); // language and text → object URL
let player: HTMLAudioElement | null = null;
let turn = 0;

/** Where to play this text from: a fixed clip, a kept clip, or a new one from Bulbul. */
async function source(text: string, language: Lang) {
  if (language === "bn" && fixed[text]) return fixed[text].file;
  const had = ready.get(language + text);
  if (had) return had;
  const key = `/voice/${language === "bn" ? "" : `${language}/`}${encodeURIComponent(text)}`;
  const store = await globalThis.caches?.open(CACHE).catch(() => null);
  let res = await store?.match(key);
  if (!res) {
    res = await fetch("/api/speak", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, language }) });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "sarvam");
    await store?.put(key, res.clone()).catch(() => {});
  }
  const url = URL.createObjectURL(await res.blob());
  ready.set(language + text, url);
  return url;
}

const spoken = (text: string) => text.replace(/\s+/g, " ").trim();

export const prepare = (texts: string[], language: Lang) => Promise.all(texts.map((t) => source(spoken(t), language)));
export function hush() { turn++; player?.pause(); }

/** Plays one text and resolves when it ends. One shared player, so phones that need a first tap stay unlocked. */
export async function say(text: string, language: Lang) {
  const mine = ++turn;
  player ??= new Audio();
  player.pause();
  const t = spoken(text);
  const from = (language === "bn" && fixed[t]?.file) || ready.get(language + t) || (await source(t, language));
  if (mine !== turn) return; // something else is playing by now: leave the player alone
  player.src = from;
  const p = player;
  await p.play();
  // Each call listens for itself, and checks: a pause event can still arrive from the text before this one.
  await new Promise<void>((done) => {
    const events = ["ended", "pause", "error"];
    const check = () => {
      if (mine === turn && !p.paused && !p.ended && !p.error) return;
      for (const e of events) p.removeEventListener(e, check);
      done();
    };
    for (const e of events) p.addEventListener(e, check);
    check();
  });
}
