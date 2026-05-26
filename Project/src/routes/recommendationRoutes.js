import express from 'express';
import { getSuggestedRooms } from '../controllers/recommendationController.js';

const router = express.Router();

// NOTE: Đường dẫn API: GET /api/v1/recommendations/you-might-like
router.get('/you-might-like', getSuggestedRooms);

export default router;