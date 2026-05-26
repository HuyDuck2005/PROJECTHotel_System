// Cập nhật lại file src/utils/cronJobs.js
import cron from 'node-cron';
import { 
    cancelExpiredUnpaidBookings, 
    getUpcomingBookingsForReminder, 
    getImmediateBookingsForReminder // <-- Thêm hàm mới
} from '../models/bookingModel.js';
import { 
    sendCheckinReminderEmail, 
    sendImmediateCheckinReminderEmail // <-- Thêm hàm mới
} from './emailService.js'; 

export const startCronJobs = () => {
    // 1. Quét hủy đơn
    cron.schedule('*/5 * * * *', async () => {
        try {
            const canceledCount = await cancelExpiredUnpaidBookings();
            if (canceledCount > 0) {
                console.log(`✅ [Cron Job] Đã tự động HỦY ${canceledCount} đơn hàng do quá hạn 15 phút.`);
            }
        } catch (error) {
            console.error('❌ [Cron Job] Lỗi khi quét hủy đơn:', error);
        }
    });

    // 2. Quét gửi nhắc nhở (Gộp cả loại 2 tiếng và loại 5 phút)
    cron.schedule('*/5 * * * *', async () => {
        try {
            console.log('⏰ [Cron Job] Đang quét lịch nhắc nhở nhận phòng...');
            
            // --- XỬ LÝ NHẮC NHỞ TRƯỚC 2 TIẾNG ---
            const upcomingBookings = await getUpcomingBookingsForReminder();
            if (upcomingBookings.length > 0) {
                for (const booking of upcomingBookings) {
                    await sendCheckinReminderEmail(booking);
                }
                console.log(`✅ [Cron Job] Đã gửi ${upcomingBookings.length} email nhắc trước 2 tiếng.`);
            }

            // --- XỬ LÝ NHẮC NHỞ SÁT GIỜ (TRƯỚC 5 PHÚT) ---
            const immediateBookings = await getImmediateBookingsForReminder();
            if (immediateBookings.length > 0) {
                for (const booking of immediateBookings) {
                    await sendImmediateCheckinReminderEmail(booking);
                }
                console.log(`🔥 [Cron Job] Đã gửi ${immediateBookings.length} email nhắc SÁT GIỜ (5 phút).`);
            }

        } catch (error) {
            console.error('❌ [Cron Job] Lỗi khi quét gửi email nhắc nhở:', error);
        }
    });
    
    console.log('⏰ Hệ thống tự động hóa (Cron Jobs) đã khởi động!');
};