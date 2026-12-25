const LONG_SIDE = 2000;

/** Makes a photo small enough to send. Drawing it again also drops what the phone wrote into the file, such as where it was taken. */
export async function shrink(file: File): Promise<Blob> {
  let photo: ImageBitmap;
  try { photo = await createImageBitmap(file, { imageOrientation: "from-image" }); } catch { throw new Error("bad_photo"); }
  const scale = Math.min(1, LONG_SIDE / Math.max(photo.width, photo.height)), canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(photo.width * scale)); canvas.height = Math.max(1, Math.round(photo.height * scale));
  const pen = canvas.getContext("2d")!;
  pen.fillStyle = "#fff"; pen.fillRect(0, 0, canvas.width, canvas.height); // a see-through PNG would turn black
  pen.drawImage(photo, 0, 0, canvas.width, canvas.height);
  photo.close();
  const out = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", .85));
  if (!out) throw new Error("bad_photo");
  return out;
}
