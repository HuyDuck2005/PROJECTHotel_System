// src/routes/bookingRoutes.js
import express from 'express';
import { 
    getLockedDates, 
    validateAndCreatePayment, 
    handlePayOSWebhook, 
    checkPaymentStatus, 
    getCustomerHistory, 
    getCustomerPaymentHistory, 
    getCustomerSpending 
} from '../controllers/bookingController.js';

const router = express.Router();

// Lấy danh sách lịch đã khóa để hiển thị
router.get('/lock-date', getLockedDates);

// API MỚI: App sẽ gọi endpoint này để kiểm tra và lấy QR Code
router.post('/validate', validateAndCreatePayment);

router.post('/webhook', handlePayOSWebhook);

router.post('/check-payment-status', checkPaymentStatus);

router.get('/customer-history/:customer_id', getCustomerHistory);

router.get('/payment-history/:customer_id', getCustomerPaymentHistory);

router.get('/spending/:customer_id', getCustomerSpending);

export default router;