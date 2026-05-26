import express from 'express';
import { renderPage, getAll, create, update, remove } from '../controllers/customerController.js';
import { cacheHTML } from '../middlewares/shared/cache.js';

const router = express.Router();

// [GET] /customers/page — Trả về giao diện quản lý khách hàng (Cache HTML 10 phút)
router.get('/page', cacheHTML(10), renderPage);

// [GET] /api/customers — Lấy danh sách toàn bộ khách hàng
router.get('/', getAll);

// [POST] /api/customers — Thêm một khách hàng mới
router.post('/', create);

// [PUT] /api/customers/:id — Cập nhật thông tin khách hàng (theo ID)
router.put('/:id', update);

// [DELETE] /api/customers/:id — Xóa một khách hàng (theo ID)
router.delete('/:id', remove);

export default router;