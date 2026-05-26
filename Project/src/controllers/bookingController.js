// src/controllers/bookingController.js
import { 
    getActiveBookingsByRoomDetailId, 
    checkBookingOverlap, 
    getRoomPricesByDetailId, 
    createBookingRecord,
    updateBookingPaymentSuccess,
    getPaymentStatusByOrderCode,
    getBookingHistoryByCustomer,
    getPaymentHistoryByCustomer,
    getCurrentSpendingByCustomer, 
} from '../models/bookingModel.js';
import { sendSuccess } from '../utils/responseHandler.js'; 
import moment from 'moment';

import payos from '../config/payos.js';

import { sendBookingConfirmationEmail } from '../utils/emailService.js';

// ========================================================
// 1. API TRẢ VỀ LỊCH ĐÃ BỊ KHÓA
// ========================================================
export const getLockedDates = async (req, res, next) => {
    try {
        const { room_detail_id } = req.query;

        if (!room_detail_id) {
            return res.status(400).json({ success: false, message: "Lỗi: Thiếu tham số room_detail_id" });
        }

        const bookings = await getActiveBookingsByRoomDetailId(room_detail_id);

        const lockedIntervals = bookings.map(booking => {
            const checkIn = moment(booking.expected_checkin).format('YYYY-MM-DD HH:mm:ss');
            const checkOut = booking.expected_checkout 
                ? moment(booking.expected_checkout).format('YYYY-MM-DD HH:mm:ss')
                : moment(booking.expected_checkin).add(30, 'days').format('YYYY-MM-DD HH:mm:ss'); 
            
            return { checkIn, checkOut };
        });

        return sendSuccess(res, "Lấy danh sách giờ bị khóa thành công", lockedIntervals, 200);

    } catch (error) {
        console.error("Lỗi getLockedDates:", error);
        next(error); 
    }
};

// ========================================================
// 2. API KIỂM TRA TRÙNG LỊCH & TẠO LINK THANH TOÁN CỌC (10%)
// ========================================================
export const validateAndCreatePayment = async (req, res, next) => {
    try {
        console.log("📥 Dữ liệu iOS gửi lên:", req.body);

        // 1. NHẬN FULL DỮ LIỆU TỪ IOS
        const { 
            customer_id, guest_name, guest_phone, guest_email, 
            room_detail_id, expected_checkin, expected_checkout, rent_type 
        } = req.body;

        // ==========================================
        // 2. KIỂM TRA LOGIC THỜI GIAN HỢP LỆ
        // ==========================================
        const now = moment();
        const checkInDate = moment(expected_checkin);
        const checkOutDate = moment(expected_checkout);
        const diffMinutes = checkOutDate.diff(checkInDate, 'minutes');

        // ❌ CHẶN ngày Check-in trong quá khứ
        if (checkInDate.isBefore(now)) {
            return res.status(400).json({ success: false, message: "Lỗi: Ngày nhận phòng không được ở trong quá khứ. Vui lòng chọn lại ngày!" });
        }

        if (diffMinutes <= 0) {
            return res.status(400).json({ success: false, message: "Lỗi: Thời gian trả phòng phải sau thời gian nhận phòng!" });
        }

        if (rent_type === 'HOURLY' && diffMinutes < 60) {
            return res.status(400).json({ success: false, message: "Lỗi: Thời gian thuê phòng theo giờ tối thiểu là 1 tiếng!" });
        }

        if (rent_type === 'DAILY' && diffMinutes < (24 * 60 - 60)) { 
            return res.status(400).json({ success: false, message: "Lỗi: Thời gian thuê phòng theo ngày tối thiểu là 1 ngày!" });
        }

        // ==========================================
        // 3. KIỂM TRA TRÙNG LỊCH VỚI DATABASE
        // ==========================================
        const isOverlap = await checkBookingOverlap(room_detail_id, expected_checkin, expected_checkout);
        if (isOverlap) {
            return res.status(400).json({ success: false, message: "Khung giờ này đã có khách đặt. Vui lòng xem lịch phòng!" });
        }

        // ==========================================
        // 4. TÍNH TOÁN TIỀN PHÒNG VÀ TIỀN CỌC (10%)
        // ==========================================
        const prices = await getRoomPricesByDetailId(room_detail_id);
        
        let duration = 0;
        let totalAmount = 0; // Tổng tiền phòng 100%

        if (rent_type === 'HOURLY') {
            duration = Math.max(1, Math.ceil(checkOutDate.diff(checkInDate, 'hours', true)));
            totalAmount = duration * parseFloat(prices.hourly_price);
        } else {
            duration = Math.max(1, Math.ceil(checkOutDate.diff(checkInDate, 'days', true)));
            totalAmount = duration * parseFloat(prices.daily_price);
        }

        // 👉 TÍNH TIỀN CỌC 10% (Làm tròn thành số nguyên cho PayOS)
        const depositAmount = Math.round(totalAmount * 0.1);

        // ==========================================
        // 5. GỌI PAYOS & TẠO MÃ BOOKING NỘI BỘ
        // ==========================================
        const orderCode = Number(String(Date.now()).slice(-6) + Math.floor(Math.random() * 100));
        const random8Digit = Math.floor(10000000 + Math.random() * 90000000); 
        const bookingCode = `BKG-${random8Digit}`;

        const paymentData = {
            orderCode: orderCode,
            amount: depositAmount, // 👉 CHỈ GỌI PAYOS THU ĐÚNG 10%
            description: `Coc phong ${bookingCode}`, // Lời nhắn chuyển khoản ngắn gọn
            cancelUrl: `https://your-app.com/cancel`, 
            returnUrl: `https://your-app.com/success`
        };
        
        // Lấy Link và mã QR
        const paymentLink = await payos.paymentRequests.create(paymentData);

        // ==========================================
        // 6. LƯU ĐƠN NHÁP VÀO DATABASE KÈM THÔNG TIN KHÁCH
        // ==========================================
        await createBookingRecord({
            customer_id: customer_id,  
            guest_name: guest_name,       
            guest_phone: guest_phone,     
            guest_email: guest_email,     
            booking_code: bookingCode,    
            room_type_id: prices.room_type_id,
            room_detail_id, 
            rent_type, 
            expected_checkin, 
            expected_checkout, 
            total_amount: totalAmount, // 👉 Vẫn lưu 100% tiền phòng làm gốc
            payos_order_code: orderCode
        });

        // ==========================================
        // 7. TRẢ DỮ LIỆU VỀ CHO APP IOS
        // ==========================================
        return sendSuccess(res, "Hợp lệ", {
            bookingCode: bookingCode,
            orderCode: orderCode, 
            duration: duration,
            totalAmount: totalAmount,     // Trả về 100% để hiển thị tổng hoá đơn
            depositAmount: depositAmount, // Trả về 10% để hiển thị số tiền cần chuyển
            qrCode: paymentLink.qrCode, 
            checkoutUrl: paymentLink.checkoutUrl
        }, 200);

    } catch (error) {
        console.error("Lỗi validateAndCreatePayment:", error);
        next(error);
    }
};

// ========================================================
// 3. API NHẬN WEBHOOK TỪ PAYOS (Ting Ting)
// ========================================================
export const handlePayOSWebhook = async (req, res) => {
    console.log("📥 [WEBHOOK] PayOS vừa gọi đến server!");
    console.log("📦 Dữ liệu thô PayOS gửi sang là:", JSON.stringify(req.body, null, 2));
    
    try {
        const code = req.body.code;
        const payloadData = req.body.data;

        if (code === '00' && payloadData) {
            const orderCode = payloadData.orderCode;
            const amount = payloadData.amount;
            const transactionId = payloadData.reference || "KHONG_CO_MA_GD"; 

            console.log(`⏳ Đang tiến hành cập nhật DB cho đơn hàng: ${orderCode}...`);

            const updatedId = await updateBookingPaymentSuccess(orderCode, amount, transactionId);
            
            if (updatedId) {
                console.log(`🎉 [THÀNH CÔNG] Tiền đã vào tài khoản! Đơn ${orderCode} đã được đổi thành DEPOSITED.`);
                
                sendBookingConfirmationEmail(orderCode).catch(err => {
                    console.error("❌ Lỗi khi gửi Email tự động:", err);
                });
            }
        } else {
            console.log("⚠️ Đây là giao dịch chưa thành công hoặc là tin nhắn Test Xác Nhận Webhook từ PayOS.");
        }

        return res.json({
            error: 0,
            message: "Ok",
            data: null
        });

    } catch (error) {
        console.error("❌ [WEBHOOK LỖI TRONG QUÁ TRÌNH LƯU DB]:", error);
        return res.json({
            error: -1,
            message: "Webhook processing failed",
            data: null
        });
    }
};

// ========================================================
// 4. API KIỂM TRA TRẠNG THÁI THANH TOÁN
// ========================================================
export const checkPaymentStatus = async (req, res, next) => {
    try {
        const { orderCode } = req.body;
        
        const status = await getPaymentStatusByOrderCode(orderCode);
        
        if (!status) {
            return res.status(200).json({ 
                success: false, 
                message: "Không tìm thấy đơn hàng", 
                data: null 
            });
        }

        if (status === 'DEPOSITED' || status === 'PAID') {
            return res.status(200).json({ 
                success: true, 
                message: "Thanh toán thành công", 
                data: null 
            });
        } else {
            return res.status(200).json({ 
                success: false, 
                message: "Chưa thanh toán", 
                data: null 
            });
        }
    } catch (error) {
        console.error("Lỗi checkPaymentStatus:", error);
        next(error);
    }
};

// ========================================================
// 5. API LẤY LỊCH SỬ ĐẶT PHÒNG CỦA KHÁCH HÀNG
// ========================================================
export const getCustomerHistory = async (req, res, next) => {
    try {
        const { customer_id } = req.params;

        if (!customer_id) {
            return res.status(400).json({ success: false, message: "Thiếu ID khách hàng" });
        }

        const historyData = await getBookingHistoryByCustomer(customer_id);

        const formattedData = historyData.map(item => {
            return {
                ...item,
                booking_time: moment(item.booking_time).format('YYYY-MM-DDTHH:mm:ss') + 'Z'
            };
        });

        return sendSuccess(res, "Lấy lịch sử đặt phòng thành công", formattedData, 200);

    } catch (error) {
        console.error("Lỗi getCustomerHistory:", error);
        next(error);
    }
};

// ========================================================
// 6. API LẤY LỊCH SỬ GIAO DỊCH THANH TOÁN
// ========================================================
export const getCustomerPaymentHistory = async (req, res, next) => {
    try {
        const { customer_id } = req.params;

        if (!customer_id) {
            return res.status(400).json({ success: false, message: "Thiếu ID khách hàng" });
        }

        const paymentData = await getPaymentHistoryByCustomer(customer_id);

        const formattedData = paymentData.map(item => {
            return {
                ...item,
                created_at: moment(item.created_at).format('YYYY-MM-DDTHH:mm:ss') + 'Z'
            };
        });

        return sendSuccess(res, "Lấy lịch sử giao dịch thành công", formattedData, 200);

    } catch (error) {
        console.error("Lỗi getCustomerPaymentHistory:", error);
        next(error);
    }
};

// ========================================================
// 7. API LẤY THÔNG TIN CHI TIÊU HIỆN TẠI CỦA KHÁCH HÀNG (RENTED)
// ========================================================
export const getCustomerSpending = async (req, res, next) => {
    try {
        const { customer_id } = req.params;

        if (!customer_id) {
            return res.status(400).json({ success: false, message: "Thiếu ID khách hàng" });
        }

        const activeBookings = await getCurrentSpendingByCustomer(customer_id);

        if (!activeBookings || activeBookings.length === 0) {
            return res.status(200).json({
                success: true,
                message: "Bạn hiện không có phòng nào đang thuê.",
                data: []
            });
        }

        const now = moment();

        const formattedData = activeBookings.map(booking => {
            const checkinTime = booking.actual_checkin ? moment(booking.actual_checkin) : moment();
            let currentRoomFee = 0;
            let currentDuration = 0;

            const hourlyPrice = parseFloat(booking.hourly_price) || 0;
            const dailyPrice = parseFloat(booking.daily_price) || 0;

            if (booking.rent_type === 'HOURLY') {
                currentDuration = Math.max(1, Math.ceil(now.diff(checkinTime, 'hours', true)));
                currentRoomFee = currentDuration * hourlyPrice;
            } else {
                currentDuration = Math.max(1, Math.ceil(now.diff(checkinTime, 'days', true)));
                currentRoomFee = currentDuration * dailyPrice;
            }

            const currentServiceFee = parseFloat(booking.total_service_fee) || 0;
            const depositAmount = parseFloat(booking.deposit_amount) || 0;

            const parsedServices = typeof booking.service_details === 'string' 
                ? JSON.parse(booking.service_details) 
                : (booking.service_details || []);

            return {
                bookingId: booking.booking_id,
                bookingCode: booking.booking_code,
                roomNumber: booking.room_number,
                roomTypeName: booking.room_type_name,
                rentType: booking.rent_type,
                actualCheckin: checkinTime.format('YYYY-MM-DDTHH:mm:ss') + 'Z',
                
                guestName: booking.guest_name || "Khách vãng lai", 
                
                durationSoFar: currentDuration,
                chosenPrice: booking.rent_type === 'HOURLY' ? hourlyPrice : dailyPrice,
                depositAmount: depositAmount,
                currentRoomFee: currentRoomFee,
                currentServiceFee: currentServiceFee,
                totalEstimatedFee: currentRoomFee + currentServiceFee,
                usedServices: parsedServices 
            };
        });

        return res.status(200).json({
            success: true,
            message: "Lấy thông tin chi tiêu thành công",
            data: formattedData
        });

    } catch (error) {
        console.error("Lỗi getCustomerSpending:", error);
        next(error);
    }
};