import express from 'express';
import multer from 'multer';
import path from 'path';
import { uploadAvatar, updateProfile } from '../controllers/customerController.js';

const router = express.Router();

// Cấu hình Multer để lưu ảnh vào thư mục 'avatar'
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'avatar/') // 👉 Đổi chữ uploads thành avatar
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'avatar-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// Định nghĩa API: /api/v1/customers/upload-avatar
router.post('/upload-avatar', upload.single('avatar'), uploadAvatar);

router.put('/update-profile', updateProfile);

export default router;