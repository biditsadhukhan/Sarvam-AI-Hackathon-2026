import type { Text } from "@/lib/messages";

const PLAYED = "borno-khata-played";
export type Player = { id: string; nickname: string };
export const PROBLEMS: Record<string, Text> = {
  no_mic: "The microphone did not open. Allow it in your browser and try again.",
  bad_audio: "Nothing was recorded. Try again.",
  busy: "Many people are playing right now. Try again in a moment.",
  offline: "No connection.",
  bad_file: "This file could not be read. Try an mp3, m4a or wav.",
  too_long: "The recording is longer than 3 minutes. Choose a shorter one.",
  no_db: "The leaderboard is not set up yet.",
  bad_link: "This is not the link of a project on GitHub or GitLab.",
  no_repo: "This project did not open. Is the link right, and is the project public?",
  too_big: "This project is too big to open here. Try a smaller one.",
  no_code: "No code was found in this project.",
  other: "That did not work. Try again in a moment.",
};

/** The day in India, as the server counts it. */
const day = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
/** Items already tried today, so that new ones come first. */
export function played(): string[] {
  try { const p = JSON.parse(localStorage.getItem(PLAYED) ?? ""); return p.day === day() ? p.ids : []; } catch { return []; }
}
export const remember = (id: string) => { try { localStorage.setItem(PLAYED, JSON.stringify({ day: day(), ids: [...new Set([...played(), id])] })); } catch {} };

