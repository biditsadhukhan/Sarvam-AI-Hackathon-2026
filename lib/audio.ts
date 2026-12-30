import clips from "@/data/clips.json";
import type { Language as Lang } from "@/lib/game/languages";
import { script, type Part } from "@/lib/story/parts";

const CACHE = "borno-khata-voice-1";
const fixed = clips as Record<string, { file: string }>;
const ready = new Map<string, string>(); // language and text → object URL
let player: HTMLAudioElement | null = null;
let turn = 0;

/** A kept clip, or a new one from the server. */
async function clip(id: string, key: string, path: string, body: object) {
  const had = ready.get(id);
  if (had) return had;
  const store = await globalThis.caches?.open(CACHE).catch(() => null);
  let res = await store?.match(key);
  if (!res) {
    res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "sarvam");
    if (res.headers.get("X-Acted") !== "0") await store?.put(key, res.clone()).catch(() => {});
  }
  const url = URL.createObjectURL(await res.blob());
  ready.set(id, url);
  return url;
}
/** Where to play this text from: a fixed clip, a kept clip, or a new one from Bulbul. */
const source = async (text: string, language: Lang) => (language === "bn" && fixed[text]?.file)
  || clip(language + text, `/voice/${language === "bn" ? "" : `${language}/`}${encodeURIComponent(text)}`, "/api/speak", { text, language });
/** The same for a line of a story, which Sarvam's latest TTS model performs. */
export const line = (part: Part, language: Lang) => clip(`${language}${script(part)}`, `/story/${language}/${encodeURIComponent(script(part))}`, "/story/voice", { part, language });

const spoken = (text: string) => text.replace(/\s+/g, " ").trim();

export const prepare = (texts: string[], language: Lang) => Promise.all(texts.map((t) => source(spoken(t), language)));
export function hush() { turn++; player?.pause(); }

/** Plays one text and resolves when it ends. */
export function say(text: string, language: Lang) {
  const t = spoken(text);
  return play((language === "bn" && fixed[t]?.file) || ready.get(language + t) || (() => source(t, language)));
}
/** Plays a clip and resolves when it ends. One shared player, so phones that need a first tap stay unlocked. */
export async function play(clip: string | (() => Promise<string>)) {
  const mine = ++turn;
  player ??= new Audio();
  player.pause();
  const from = typeof clip === "string" ? clip : await clip();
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
