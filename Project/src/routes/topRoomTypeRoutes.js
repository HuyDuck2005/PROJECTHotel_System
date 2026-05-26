// src/routes/topRoomTypeRoutes.js
import express from 'express';
import { getRoomTypeRankings } from '../controllers/topRoomTypeController.js';

const router = express.Router();

// NOTE: Đường dẫn API để App iOS gọi lấy TOÀN BỘ bảng xếp hạng loại phòng.
router.get('/room-type-rankings', getRoomTypeRankings);

export default router;