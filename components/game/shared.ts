const PLAYED = "borno-khata-played";
export type Player = { id: string; nickname: string };
/** Bengali text for players who read Bengali script; everyone else gets the English. */
export type T = (bn: string, en: string) => string;
export const PROBLEMS: Record<string, [string, string]> = {
  no_mic: ["মাইক খোলা গেল না। ব্রাউজারে মাইকের অনুমতি দিয়ে আবার চেষ্টা করুন।", "The microphone did not open. Allow it in your browser and try again."],
  bad_audio: ["কিছু শোনা যায়নি। আবার বলুন।", "Nothing was recorded. Try again."],
  busy: ["এখন অনেকে খেলছেন। একটু পরে আবার বলুন।", "Many people are playing right now. Try again in a moment."],
  offline: ["ইন্টারনেট পাওয়া যাচ্ছে না।", "No connection."],
  bad_file: ["এই ফাইলটা পড়া গেল না। mp3, m4a বা wav দিয়ে দেখুন।", "This file could not be read. Try an mp3, m4a or wav."],
  too_long: ["রেকর্ডিংটা তিন মিনিটের বেশি। একটু ছোট করে দিন।", "The recording is longer than 3 minutes. Choose a shorter one."],
  no_db: ["সেরাদের তালিকা এখনও চালু হয়নি।", "The leaderboard is not set up yet."],
  other: ["এখন হল না। একটু পরে আবার চেষ্টা করুন।", "That did not work. Try again in a moment."],
};

/** The day in India, as the server counts it. */
const day = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
/** Items already tried today, so that new ones come first. */
export function played(): string[] {
  try { const p = JSON.parse(localStorage.getItem(PLAYED) ?? ""); return p.day === day() ? p.ids : []; } catch { return []; }
}
export const remember = (id: string) => { try { localStorage.setItem(PLAYED, JSON.stringify({ day: day(), ids: [...new Set([...played(), id])] })); } catch {} };

