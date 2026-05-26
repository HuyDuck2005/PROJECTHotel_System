import express from 'express';
import { renderPage, getAll, create, update, remove } from '../controllers/employeeController.js';
import { cacheHTML } from '../middlewares/shared/cache.js'; // Nhúng cache giống roomDetail

const router = express.Router();

// Dành cho việc hiển thị giao diện (có cache 10 phút)
router.get('/page', cacheHTML(10), renderPage); 

// Các API xử lý dữ liệu (CRUD)
router.get('/', getAll);         // GET    /api/employees
router.post('/', create);        // POST   /api/employees
router.put('/:id', update);      // PUT    /api/employees/:id
router.delete('/:id', remove);   // DELETE /api/employees/:id

export default router;