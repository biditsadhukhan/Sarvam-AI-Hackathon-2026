/** Opens the microphone. The caller must close it with `close`. */
export async function openMic() {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") throw new Error("no_mic");
  try { return await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { throw new Error("no_mic"); }
}
export const close = (s: MediaStream | null) => s?.getTracks().forEach((t) => t.stop());

/** Records until `stop` is called, which gives the recording. */
export function record(stream: MediaStream) {
  const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((t) => MediaRecorder.isTypeSupported(t));
  const rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48_000 });
  const parts: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
  const done = new Promise<Blob>((r) => { rec.onstop = () => r(new Blob(parts, { type: (rec.mimeType || "audio/webm").split(";")[0] })); });
  rec.start();
  return { stop: () => { if (rec.state !== "inactive") rec.stop(); return done; } };
}

export async function send(path: string, fields: Record<string, string>, audio: Blob) {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  form.set("audio", audio, "say");
  let res: Response;
  try { res = await fetch(path, { method: "POST", body: form }); } catch { throw new Error("offline"); }
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error ?? "other");
  return out;
}
