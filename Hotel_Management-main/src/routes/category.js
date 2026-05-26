import express from 'express';
import { renderPage, getAll, create, update, remove } from '../controllers/categoryController.js';
import { cacheHTML } from '../middlewares/shared/cache.js';

const router = express.Router();

// [GET] /categories/page — Trả về giao diện (Cache HTML 10 phút)
router.get('/page', cacheHTML(10), renderPage);
router.get('/', getAll);         // GET    /api/categories
router.post('/', create);        // POST   /api/categories
router.put('/:id', update);      // PUT    /api/categories/:id
router.delete('/:id', remove);   // DELETE /api/categories/:id

export default router;