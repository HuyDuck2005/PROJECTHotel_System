// src/routes/localGuideRoutes.js
import express from 'express';
import { 
    getLocationsForApp, 
    addLocationFromAdmin, 
    updateLocationFromAdmin, 
    deleteLocationFromAdmin 
} from '../controllers/localGuideController.js';

const router = express.Router();

// Lấy danh sách (Cho iOS và Admin)
router.get('/all', getLocationsForApp);

// Thêm mới (Cho Admin)
router.post('/add', addLocationFromAdmin);

// Cập nhật (Cho Admin) - Truyền ID vào URL
router.put('/update/:id', updateLocationFromAdmin);

// Xóa (Cho Admin) - Truyền ID vào URL
router.delete('/delete/:id', deleteLocationFromAdmin);

export default router;