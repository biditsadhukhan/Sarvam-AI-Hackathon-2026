import { UPLOAD_LIMIT_S } from "./report";

const RATE = 16_000, SHORTEST = 20 * RATE, STEP = RATE / 50;

/** Where to cut speech so that each piece is 20 seconds to `longest`: at the quietest fifth of a second in that range. */
export function cuts(sound: Float32Array, longest = 25 * RATE) {
  const at = [0];
  while (sound.length - at.at(-1)! > longest) {
    const from = at.at(-1)!;
    let best = from + longest, quiet = Infinity;
    for (let i = from + SHORTEST; i + 10 * STEP <= from + longest; i += STEP) {
      let loud = 0;
      for (let k = i; k < i + 10 * STEP; k += 4) loud += Math.abs(sound[k]);
      if (loud < quiet) { quiet = loud; best = i + 5 * STEP; }
    }
    at.push(best);
  }
  return [...at, sound.length];
}

function wav(sound: Float32Array) {
  const view = new DataView(new ArrayBuffer(44 + sound.length * 2));
  const text = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF"); view.setUint32(4, 36 + sound.length * 2, true); text(8, "WAVEfmt ");
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true); view.setUint32(28, RATE * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  text(36, "data"); view.setUint32(40, sound.length * 2, true);
  sound.forEach((x, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true));
  return new Blob([view], { type: "audio/wav" });
}

/** Reads any sound file the browser can play and cuts it into small pieces, so nothing long has to be stored on a server. */
export async function pieces(file: Blob, longestS = 25) {
  if (file.size > 40_000_000) throw new Error("too_long");
  let audio: AudioBuffer;
  try { audio = await new OfflineAudioContext(1, 1, RATE).decodeAudioData(await file.arrayBuffer()); } catch { throw new Error("bad_file"); }
  if (audio.duration > UPLOAD_LIMIT_S + 1) throw new Error("too_long");
  const sound = audio.getChannelData(0).slice();
  for (let c = 1; c < audio.numberOfChannels; c++) audio.getChannelData(c).forEach((x, i) => { sound[i] += x; });
  if (audio.numberOfChannels > 1) sound.forEach((x, i) => { sound[i] = x / audio.numberOfChannels; });
  const at = cuts(sound, longestS * RATE);
  return at.slice(1).map((end, i) => wav(sound.subarray(at[i], end)));
}
