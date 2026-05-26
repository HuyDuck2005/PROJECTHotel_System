// src/routes/profile.js
import express from 'express';
import { getMyProfile, updateMyProfile } from '../controllers/profileController.js';

const router = express.Router();
router.get('/', getMyProfile);
router.put('/', updateMyProfile);
export default router;