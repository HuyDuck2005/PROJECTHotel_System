import express from 'express';
import { getRoomTypesList } from '../controllers/roomTypeController.js';

const router = express.Router();

// NOTE: Đường dẫn API để App iOS gọi lấy TOÀN BỘ danh sách loại phòng.
// Cách gọi: GET /api/room-types/all (hoặc tuỳ theo tiền tố bạn setup ở file app.js)
router.get('/all', getRoomTypesList);

export default router;