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

/** Measures how loud the microphone is. Close it together with the microphone. */
export function openEar(stream: MediaStream) {
  const audio = new AudioContext();
  audio.resume().catch(() => {});
  const node = audio.createAnalyser();
  node.fftSize = 2048;
  audio.createMediaStreamSource(stream).connect(node);
  const wave = new Float32Array(node.fftSize);
  return {
    /** Loudness from 0 to 1, or null while the browser keeps sound processing off. */
    level() {
      if (audio.state !== "running") return null;
      node.getFloatTimeDomainData(wave);
      return Math.sqrt(wave.reduce((a, x) => a + x * x, 0) / wave.length);
    },
    close: () => { audio.close().catch(() => {}); },
  };
}
export type Ear = ReturnType<typeof openEar>;

/**
 * Waits until the speaker has said something and then paused. False when nothing was said by `limitMs`, or when `live` turns false.
 * "Loud" is measured against the room, so a fan or traffic does not count as speech.
 */
export function untilSaid(ear: Ear, limitMs: number, pauseMs: number, live: () => boolean) {
  return new Promise<boolean>((done) => {
    const began = performance.now();
    let room = .01, loud = 0, last = 0;
    const timer = setInterval(() => {
      const now = performance.now(), level = ear.level();
      const end = (said: boolean) => { clearInterval(timer); done(said); };
      if (!live()) return end(false);
      if (level !== null) {
        room = Math.min(level, room * 1.01 + 1e-5);
        if (level > Math.max(.012, room * 3)) { loud++; last = now; }
      }
      if (loud >= 3 && now - last > pauseMs) end(true);
      else if (now - began > limitMs) end(loud >= 3 || level === null); // without a level, let the server decide
    }, 50);
  });
}

export async function send(path: string, fields: Record<string, string | string[]>, audio: Blob) {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) for (const x of [v].flat()) form.append(k, x);
  form.set("audio", audio, "say");
  let res: Response;
  try { res = await fetch(path, { method: "POST", body: form }); } catch { throw new Error("offline"); }
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error ?? "other");
  return out;
}
