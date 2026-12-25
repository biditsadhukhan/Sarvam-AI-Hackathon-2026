import { H, W, type Scene } from "./scene";

const FPS = 30, HOLD = 1; // seconds the last picture stays

export const canClip = () => typeof VideoEncoder !== "undefined";

/** Draws every picture of the scene and packs them into a video file, all in the browser. Gives null when `live` turns false. */
export async function clip(scene: Scene, live: () => boolean, onPart: (part: number) => void) {
  const { BufferTarget, CanvasSource, getFirstEncodableVideoCodec, Mp4OutputFormat, Output, WebMOutputFormat } = await import("mediabunny");
  const size = { width: W, height: H, bitrate: 2_500_000 };
  // H.264 in MP4 is what WhatsApp and Instagram take. The others are for browsers that cannot make it.
  const codec = await getFirstEncodableVideoCodec(["avc", "vp9", "vp8", "av1"], size);
  if (!codec) throw new Error("no_clip");
  const mp4 = codec === "avc";
  const canvas = document.createElement("canvas"), pen = canvas.getContext("2d")!;
  canvas.width = W; canvas.height = H;
  const target = new BufferTarget(), out = new Output({ format: mp4 ? new Mp4OutputFormat() : new WebMOutputFormat(), target });
  const video = new CanvasSource(canvas, { codec, bitrate: size.bitrate, keyFrameInterval: 2 });
  out.addVideoTrack(video, { frameRate: FPS });
  await out.start();
  const frames = Math.ceil((scene.length + HOLD) * FPS);
  for (let i = 0; i < frames; i++) {
    if (!live()) { await out.cancel(); return null; }
    scene.draw(pen, Math.min(i / FPS, scene.length));
    await video.add(i / FPS, 1 / FPS);
    if (i % 10 === 0) { onPart(i / frames); await new Promise((r) => setTimeout(r)); } // lets the page breathe
  }
  await out.finalize();
  const type = mp4 ? "video/mp4" : "video/webm";
  return new File([target.buffer!], `language-mirror.${mp4 ? "mp4" : "webm"}`, { type });
}
