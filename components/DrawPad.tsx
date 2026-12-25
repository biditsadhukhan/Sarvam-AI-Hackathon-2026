"use client";
import { useRef, useState } from "react";

/** For a word without a ready picture, the parent and child draw their own. */
export function DrawPad({ word, clear, onDraw }: { word: string; clear: string; onDraw: (png?: string) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const last = useRef<[number, number] | null>(null);
  const [inked, setInked] = useState(false);
  const at = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 320, ((e.clientY - r.top) / r.height) * 320] as [number, number];
  };
  function stroke(e: React.PointerEvent) {
    if (!last.current) return;
    const c = canvas.current!.getContext("2d")!;
    const p = at(e);
    c.strokeStyle = "#1f2a5c"; c.lineWidth = 10; c.lineCap = "round";
    c.beginPath(); c.moveTo(...last.current); c.lineTo(...p); c.stroke();
    last.current = p;
  }
  const end = () => {
    if (!last.current) return;
    last.current = null; setInked(true);
    onDraw(canvas.current!.toDataURL("image/png"));
  };
  return (
    <div className="pad">
      <canvas ref={canvas} width={320} height={320} aria-label={word}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = at(e); stroke(e); }}
        onPointerMove={stroke} onPointerUp={end} onPointerCancel={end} />
      {inked && <button type="button" className="text" onClick={() => { canvas.current!.getContext("2d")!.clearRect(0, 0, 320, 320); setInked(false); onDraw(undefined); }}>{clear}</button>}
    </div>
  );
}
