import express from 'express';
import * as DiscountController from '../controllers/discountController.js';
import { cacheHTML } from '../middlewares/shared/cache.js';

const router = express.Router();

router.get('/page', cacheHTML(10), DiscountController.renderPage);
router.get('/available', DiscountController.getAvailable); // Voucher còn hiệu lực cho checkout
router.get('/', DiscountController.getAll);
router.post('/', DiscountController.create);
router.put('/:id', DiscountController.update);
router.delete('/:id', DiscountController.remove);

export default router;