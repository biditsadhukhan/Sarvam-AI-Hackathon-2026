import "server-only";
import { Pool } from "pg";

const globals = globalThis as { gamePool?: Pool; gameReady?: Promise<unknown> };
export const hasDb = () => !!process.env.DATABASE_URL;

async function query<T extends object>(sql: string, values: unknown[]) {
  const pool = (globals.gamePool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 3, connectionTimeoutMillis: 5000 }));
  globals.gameReady ??= pool.query(`
    create table if not exists game_attempts (
      id bigint generated always as identity primary key,
      user_id uuid not null,
      nickname text not null,
      language text not null,
      mode text not null,
      item_id text not null,
      score int not null,
      day date not null default (now() at time zone 'Asia/Kolkata')::date,
      created_at timestamptz not null default now(),
      unique (user_id, language, mode, item_id, day)
    )`).catch((e) => { globals.gameReady = undefined; throw e; });
  await globals.gameReady;
  return (await pool.query<T>(sql, values)).rows;
}

export type Period = "week" | "all";
export type Attempt = { userId: string; nickname: string; language: string; mode: string; itemId: string; score: number };

/** The answer is shown after each try, so only the first try at an item each day (India time) is kept. False if there was one. */
export async function record(a: Attempt) {
  const rows = await query(
    `insert into game_attempts (user_id, nickname, language, mode, item_id, score) values ($1, $2, $3, $4, $5, $6)
     on conflict do nothing returning id`, [a.userId, a.nickname, a.language, a.mode, a.itemId, a.score]);
  return rows.length > 0;
}

/** Best score on each item, added up. A tie goes to whoever reached their total first. Weeks start on Monday, India time. */
const BOARD = `
  with best as (
    select distinct on (user_id, mode, item_id) user_id, score, created_at from game_attempts
    where language = $1 and ($2 = 'all' or day >= date_trunc('week', now() at time zone 'Asia/Kolkata')::date)
    order by user_id, mode, item_id, score desc, created_at
  ), totals as (
    select user_id, sum(score)::int as score, max(created_at) filter (where score > 0) as reached from best group by user_id having sum(score) > 0
  ), board as (
    select user_id, score, (row_number() over (order by score desc, reached, user_id))::int as rank from totals
  )`;

export type Row = { rank: number; nickname: string; score: number; you: boolean };

/** The top 20, and the asking player's own row when it is lower down. User ids stay on the server. */
export const board = (language: string, period: Period, userId: string | null) => query<Row>(`${BOARD}
  select rank, score, user_id is not distinct from $3::uuid as you,
    (select nickname from game_attempts a where a.user_id = b.user_id order by id desc limit 1) as nickname
  from board b where rank <= 20 or user_id = $3::uuid order by rank`, [language, period, userId]);

/** Items the player has ever named, for their level in this language. */
export async function known(language: string, userId: string) {
  const [row] = await query<{ ids: string[] | null }>(
    "select array_agg(distinct item_id) as ids from game_attempts where user_id = $1 and language = $2 and mode = 'name' and score > 0", [userId, language]);
  return row?.ids ?? [];
}
