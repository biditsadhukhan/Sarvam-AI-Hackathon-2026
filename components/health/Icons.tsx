import type { Time } from "@/lib/health/plan";

const SHAPES: Record<Time, string> = {
  morning: "M4 30h40M12 30a12 12 0 0 1 24 0M24 6v6M7 15l4 4M41 15l-4 4M14 38h20",
  noon: "M24 14a10 10 0 1 0 0 20 10 10 0 0 0 0-20M24 3v5M24 40v5M3 24h5M40 24h5M9 9l4 4M35 35l4 4M39 9l-4 4M13 35l-4 4",
  evening: "M4 30h40M12 30a12 12 0 0 1 24 0M24 4v10M19 10l5 5 5-5M14 38h20",
  night: "M38 29A16 16 0 1 1 20 9a13 13 0 0 0 18 20M37 7v8M33 11h8",
};
export const TimeIcon = ({ time }: { time: Time }) => <svg className={`time-icon ${time}`} viewBox="0 0 48 48" aria-hidden="true"><path d={SHAPES[time]} /></svg>;
