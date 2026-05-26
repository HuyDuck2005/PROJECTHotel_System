import express from 'express';
import { renderPage, getOverviewData } from '../controllers/dashboardController.js';
import { cacheHTML } from '../middlewares/shared/cache.js';

const router = express.Router();

// Route cho giao diện (Có cache 10 phút)
router.get('/page', cacheHTML(10), renderPage); 

// Route cho API lấy dữ liệu JSON
router.get('/overview', getOverviewData);

export default router;