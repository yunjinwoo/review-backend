// 음주 기록 저장소 (gemini_flutter /#/goals 달력의 🍺 표시).
// 목표도 할 일도 아닌 "그날 술을 마셨다"는 기록만 남긴다. 하루에 한 줄.
// 주간 제한(예: 주 1회 이하)은 선택. 없으면 null이고, 넘긴 주는 화면에서 빨갛게 보인다.
// goals.ts와 같은 이유로 Prisma 모델 대신 CREATE TABLE IF NOT EXISTS로 테이블을 만든다.

import { PrismaClient } from '@prisma/client';

const dbUrl = process.env.DATABASE_URL && process.env.DATABASE_URL !== 'undefined'
  ? process.env.DATABASE_URL.replace(/"/g, '')
  : 'file:./dev.db';

const prisma = new PrismaClient({ datasources: { db: { url: dbUrl } } });

export interface DrinkSettings {
  limitPerWeek: number | null; // 0~7, null이면 제한 없음
}

let ready: Promise<void> | null = null;

export function ensureDrinkTables(): Promise<void> {
  ready ??= (async () => {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS drink_logs (
        date TEXT PRIMARY KEY,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      )`);
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS drink_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        limit_per_week INTEGER
      )`);
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

/** [from, to] 범위(양 끝 포함)에서 마신 날 목록 */
export async function listDrinkDays(from: string, to: string): Promise<string[]> {
  await ensureDrinkTables();
  const rows = await prisma.$queryRaw<{ date: string }[]>`
    SELECT date FROM drink_logs WHERE date >= ${from} AND date <= ${to} ORDER BY date`;
  return rows.map((r) => r.date);
}

/** 기록돼 있으면 지우고 없으면 넣는다. 결과로 기록 여부를 돌려준다. */
export async function toggleDrinkDay(date: string): Promise<boolean> {
  await ensureDrinkTables();
  const removed = await prisma.$executeRaw`DELETE FROM drink_logs WHERE date = ${date}`;
  if (removed > 0) return false;
  await prisma.$executeRaw`INSERT OR IGNORE INTO drink_logs (date) VALUES (${date})`;
  return true;
}

export async function getDrinkSettings(): Promise<DrinkSettings> {
  await ensureDrinkTables();
  const rows = await prisma.$queryRaw<{ limit_per_week: unknown }[]>`
    SELECT limit_per_week FROM drink_settings WHERE id = 1`;
  const v = rows[0]?.limit_per_week;
  return { limitPerWeek: v == null ? null : Number(v) };
}

export async function saveDrinkSettings(s: DrinkSettings): Promise<DrinkSettings> {
  await ensureDrinkTables();
  await prisma.$executeRaw`
    INSERT INTO drink_settings (id, limit_per_week) VALUES (1, ${s.limitPerWeek})
    ON CONFLICT(id) DO UPDATE SET limit_per_week = excluded.limit_per_week`;
  return getDrinkSettings();
}
