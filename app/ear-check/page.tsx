import type { Metadata } from "next";
import clips from "@/data/clips.json";

export const metadata: Metadata = { title: "Ear check", robots: { index: false } };

/** Every fixed clip, for a Bengali speaker to listen through. The ones Saaras heard differently come first. */
export default function EarCheck() {
  const all = Object.entries(clips).sort((a, b) => Number(a[1].match) - Number(b[1].match));
  return (
    <main className="scene bench">
      <h1>Ear check</h1>
      <p>Listen to each clip. The marked ones were heard differently by Saaras, so start there. To redo one: <code>python3 scripts/make_clips.py ঝ</code></p>
      <ul>{all.map(([text, c]) => (
        <li key={text} className={c.match ? "" : "doubt"}>
          <strong>{text}</strong>{!c.match && <span>Saaras heard: {c.heard || "nothing"}</span>}
          <audio controls preload="none" src={c.file} />
        </li>))}</ul>
    </main>
  );
}
