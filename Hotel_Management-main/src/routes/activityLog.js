import express from 'express';
import * as LogController from '../controllers/activityLogController.js';

const router = express.Router();

router.get('/page', LogController.renderPage); // Render UI
router.get('/', LogController.getAll); // Lấy danh sách
router.post('/clear', LogController.clearOldLogs); // Dọn dẹp log

export default router;