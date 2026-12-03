import type { Request, Response } from 'express';
import * as drinks from '../services/drinks.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function fail(res: Response, status: number, message: string) {
  res.status(status).json({ error: message });
}

function serverError(res: Response, e: unknown) {
  console.error('[drinks]', e);
  fail(res, 500, `서버 오류: ${e instanceof Error ? e.message : String(e)}`);
}

export const getDrinkLogs = async (req: Request, res: Response) => {
  try {
    const from = String(req.query.from ?? '');
    const to = String(req.query.to ?? '');
    if (!DATE_RE.test(from) || !DATE_RE.test(to)) {
      return fail(res, 400, 'from, to는 yyyy-MM-dd 형식이어야 합니다.');
    }
    res.json(await drinks.listDrinkDays(from, to));
  } catch (e) {
    serverError(res, e);
  }
};

export const toggleDrinkLog = async (req: Request, res: Response) => {
  try {
    const date = String(req.body?.date ?? '');
    if (!DATE_RE.test(date)) return fail(res, 400, 'date(yyyy-MM-dd)가 필요합니다.');
    res.json({ date, drank: await drinks.toggleDrinkDay(date) });
  } catch (e) {
    serverError(res, e);
  }
};

export const getDrinkSettings = async (_req: Request, res: Response) => {
  try {
    res.json(await drinks.getDrinkSettings());
  } catch (e) {
    serverError(res, e);
  }
};

export const putDrinkSettings = async (req: Request, res: Response) => {
  try {
    const raw = req.body?.limitPerWeek;
    const limit = raw == null ? null : Number(raw);
    if (limit != null && (!Number.isInteger(limit) || limit < 0 || limit > 7)) {
      return fail(res, 400, 'limitPerWeek는 0~7 사이 정수이거나 null이어야 합니다.');
    }
    res.json(await drinks.saveDrinkSettings({ limitPerWeek: limit }));
  } catch (e) {
    serverError(res, e);
  }
};
