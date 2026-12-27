"use client";
import { useEffect, useRef, useState } from "react";
import { useSettings } from "../useSettings";

type Box = [number, number, number, number];

/** The photo, with black boxes over whatever a finger is dragged across. What is covered is gone before the photo leaves the phone. */
export function Cover({ photo, onDone, onProblem }: { photo: Blob; onDone: (covered: Blob) => void; onProblem: () => void }) {
  const { t } = useSettings();
  const canvas = useRef<HTMLCanvasElement>(null), image = useRef<ImageBitmap | null>(null), from = useRef<[number, number] | null>(null);
  const [boxes, setBoxes] = useState<Box[]>([]), [ready, setReady] = useState(false);

  const paint = (all: Box[]) => {
    const c = canvas.current, pen = c?.getContext("2d");
    if (!c || !pen || !image.current) return;
    pen.drawImage(image.current, 0, 0);
    pen.fillStyle = "#000";
    for (const [x, y, w, h] of all) pen.fillRect(Math.min(x, x + w), Math.min(y, y + h), Math.abs(w), Math.abs(h));
  };
  useEffect(() => {
    let late = false;
    createImageBitmap(photo).then((b) => {
      if (late) return b.close();
      image.current = b; canvas.current!.width = b.width; canvas.current!.height = b.height; paint([]); setReady(true);
    }).catch(onProblem);
    return () => { late = true; image.current?.close(); image.current = null; };
  }, [photo]);
  useEffect(() => paint(boxes), [boxes]);

  const spot = (e: React.PointerEvent): [number, number] => { const c = canvas.current!, r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
  const box = (e: React.PointerEvent): Box => { const [x, y] = from.current!, [a, b] = spot(e); return [x, y, a - x, b - y]; };
  return <div className="covering"><p className="lead">{t("Drag a finger over the patient's name, age and phone number to black them out.")}</p>
    <canvas className="cover" ref={canvas} aria-label={t("The photo of the prescription")}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); from.current = spot(e); }}
      onPointerMove={(e) => { if (from.current) paint([...boxes, box(e)]); }}
      onPointerUp={(e) => { if (!from.current) return; const b = box(e); from.current = null; if (Math.abs(b[2]) > 8 && Math.abs(b[3]) > 8) setBoxes([...boxes, b]); else paint(boxes); }}
      onPointerCancel={() => { from.current = null; paint(boxes); }} />
    {boxes.length > 0 && <button className="text" onClick={() => setBoxes(boxes.slice(0, -1))}>{t("Undo the last box")}</button>}
    <button className="main stay" disabled={!ready} onClick={() => canvas.current!.toBlob((b) => (b ? onDone(b) : onProblem()), "image/jpeg", .85)}>{boxes.length ? t("Read the prescription") : t("No name on it. Read it")}</button></div>;
}
