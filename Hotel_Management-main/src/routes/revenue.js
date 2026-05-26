import express from 'express';
import * as RevenueController from '../controllers/revenueController.js';

const router = express.Router();

router.get('/kpi',   RevenueController.getKpi);
router.get('/chart', RevenueController.getChartData);

export default router;
