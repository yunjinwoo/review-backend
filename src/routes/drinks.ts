import express from 'express';
import { getDrinkLogs, toggleDrinkLog, getDrinkSettings, putDrinkSettings } from '../controllers/drinks.js';

const router = express.Router();

router.get('/drink-logs', getDrinkLogs);            // ?from=yyyy-MM-dd&to=yyyy-MM-dd  마신 날 목록 ["yyyy-MM-dd", ...]
router.post('/drink-logs/toggle', toggleDrinkLog);  // { date } 🍺 표시/해제
router.get('/drink-settings', getDrinkSettings);    // { limitPerWeek: number | null }
router.put('/drink-settings', putDrinkSettings);    // { limitPerWeek } 주간 제한 (null = 없음)

export default router;
