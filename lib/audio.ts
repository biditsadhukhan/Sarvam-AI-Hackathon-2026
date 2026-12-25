import clips from "@/data/clips.json";

const CACHE = "borno-khata-voice-1";
const fixed = clips as Record<string, { file: string }>;
const ready = new Map<string, string>(); // text → object URL
let player: HTMLAudioElement | null = null;
let turn = 0;

/** Where to play this text from: a fixed clip, a kept clip, or a new one from Bulbul. */
async function source(text: string) {
  if (fixed[text]) return fixed[text].file;
  const had = ready.get(text);
  if (had) return had;
  const key = `/voice/${encodeURIComponent(text)}`;
  const store = await globalThis.caches?.open(CACHE).catch(() => null);
  let res = await store?.match(key);
  if (!res) {
    res = await fetch("/api/speak", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? "sarvam");
    await store?.put(key, res.clone()).catch(() => {});
  }
  const url = URL.createObjectURL(await res.blob());
  ready.set(text, url);
  return url;
}

const spoken = (text: string) => text.replace(/\s+/g, " ").trim();

export const prepare = (texts: string[]) => Promise.all(texts.map((t) => source(spoken(t))));
export function hush() { turn++; player?.pause(); }

/** Plays one text and resolves when it ends. One shared player, so phones that need a first tap stay unlocked. */
export async function say(text: string) {
  const mine = ++turn;
  player ??= new Audio();
  player.pause();
  const t = spoken(text);
  player.src = fixed[t]?.file ?? ready.get(t) ?? (await source(t));
  if (mine !== turn) return;
  const p = player;
  await p.play();
  await new Promise<void>((done) => { p.onended = p.onpause = p.onerror = () => done(); });
}
