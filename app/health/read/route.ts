import { readPrescription } from "@/lib/health/ask";
import { MAX_PHOTO } from "@/lib/message/text";
import { fail, guard, readBody } from "@/lib/server";

export const maxDuration = 60;

/** The medicines on a photo of a prescription. It is passed to Sarvam and never stored here. */
export async function POST(req: Request) {
  const no = guard(req, "rx");
  if (no) return no;
  const raw = await readBody(req, MAX_PHOTO);
  if (!raw || req.headers.get("content-type") !== "image/jpeg" || raw.byteLength < 500) return fail("bad_photo", 400);
  try {
    const medicines = await readPrescription(new File([new Uint8Array(raw)], "page.jpg", { type: "image/jpeg" }));
    return medicines.length ? Response.json({ medicines }) : fail("no_medicines", 422);
  } catch (e) { return /busy|429/.test((e as Error).message) ? fail("busy", 429) : fail("sarvam", 502); }
}
