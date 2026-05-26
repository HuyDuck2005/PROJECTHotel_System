// src/models/bookingModel.js
import pool from '../config/database.js';

// Hàm lấy các đặt phòng đang có hiệu lực của một phòng cụ thể
export const getActiveBookingsByRoomDetailId = async (roomDetailId) => {
    const query = `
        SELECT expected_checkin, expected_checkout 
        FROM bookings 
        WHERE room_detail_id = $1 
          AND booking_status IN ('RESERVED', 'RENTED')
          AND (expected_checkout >= NOW() OR expected_checkout IS NULL)
    `;
    
    const { rows } = await pool.query(query, [roomDetailId]);
    return rows;
};

// Kiểm tra trùng lịch
export const checkBookingOverlap = async (roomDetailId, checkIn, checkOut) => {
    const query = `
        SELECT booking_id 
        FROM bookings 
        WHERE room_detail_id = $1 
          AND booking_status IN ('RESERVED', 'RENTED')
          AND expected_checkin < $3 
          AND (expected_checkout > $2 OR expected_checkout IS NULL)
        LIMIT 1
    `;
    const { rows } = await pool.query(query, [roomDetailId, checkIn, checkOut]);
    return rows.length > 0; 
};

// Lấy giá phòng
export const getRoomPricesByDetailId = async (roomDetailId) => {
    const query = `
        SELECT rt.id as room_type_id, rt.hourly_price, rt.daily_price 
        FROM room_details rd
        JOIN room_types rt ON rd.room_type_id = rt.id
        WHERE rd.id = $1
    `;
    const { rows } = await pool.query(query, [roomDetailId]);
    return rows[0]; 
};

// Lưu thông tin đặt phòng chờ thanh toán (UNPAID)
export const createBookingRecord = async (data) => {
    const query = `
        INSERT INTO bookings (
            customer_id, guest_name, guest_phone, guest_email, booking_code,
            room_type_id, room_detail_id, rent_type, 
            expected_checkin, expected_checkout, total_amount, 
            payos_order_code, payment_status, booking_status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'UNPAID', 'RESERVED')
        RETURNING booking_id;
    `;
    const values = [
        data.customer_id, 
        data.guest_name,   // Thêm Tên
        data.guest_phone,  // Thêm SĐT
        data.guest_email,  // Thêm Email
        data.booking_code, // Thêm Mã đặt phòng (Ví dụ: BKG-123456)
        data.room_type_id, 
        data.room_detail_id, 
        data.rent_type, 
        data.expected_checkin, 
        data.expected_checkout, 
        data.total_amount, 
        data.payos_order_code
    ];
    const { rows } = await pool.query(query, values);
    return rows[0].booking_id;
};

// Tự động Hủy các đơn hàng UNPAID quá 15 phút
export const cancelExpiredUnpaidBookings = async () => {
    const query = `
        UPDATE bookings 
        SET booking_status = 'CANCELLED' 
        WHERE payment_status = 'UNPAID' 
          AND booking_status = 'RESERVED'
          AND created_at < NOW() - INTERVAL '15 minutes'
    `;
    const { rowCount } = await pool.query(query);
    return rowCount;
};

// Cập nhật trạng thái và Lưu lịch sử giao dịch khi PayOS báo có tiền
export const updateBookingPaymentSuccess = async (orderCode, amount, transactionId) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN'); // Bắt đầu phiên làm việc an toàn
        
        // 1. Cập nhật bảng bookings (Từ UNPAID -> DEPOSITED)
        const updateQuery = `
            UPDATE bookings
            SET payment_status = 'DEPOSITED', 
                deposit_amount = $2,
                updated_at = CURRENT_TIMESTAMP
            WHERE payos_order_code = $1 
              AND payment_status = 'UNPAID'
            RETURNING booking_id;
        `;
        const { rows } = await client.query(updateQuery, [orderCode, amount]);
        
        if (rows.length === 0) {
            throw new Error("Không tìm thấy đơn hàng, hoặc đơn này đã được thanh toán/hủy từ trước.");
        }
        
        const bookingId = rows[0].booking_id;

        // 2. Viết biên lai vào bảng payment_transactions
        const insertTxQuery = `
            INSERT INTO payment_transactions (booking_id, order_code, transaction_id, amount)
            VALUES ($1, $2, $3, $4)
        `;
        await client.query(insertTxQuery, [bookingId, orderCode, transactionId, amount]);
        
        await client.query('COMMIT'); // Lưu thành công cả 2 việc
        return bookingId;
        
    } catch (error) {
        await client.query('ROLLBACK'); // Nếu lỗi thì hoàn tác mọi thứ
        throw error;
    } finally {
        client.release();
    }
};

// Lấy trạng thái thanh toán của đơn hàng
export const getPaymentStatusByOrderCode = async (orderCode) => {
    const query = `SELECT payment_status FROM bookings WHERE payos_order_code = $1`;
    const { rows } = await pool.query(query, [orderCode]);
    
    // Nếu có đơn hàng thì trả về trạng thái, không thì trả về null
    return rows.length > 0 ? rows[0].payment_status : null;
};

// Lấy lịch sử đặt phòng của một khách hàng
export const getBookingHistoryByCustomer = async (customerId) => {
    const query = `
        SELECT 
            b.booking_code,
            b.created_at AS booking_time, -- Giờ khách bấm đặt thành công
            b.rent_type,                  -- Hình thức thuê (HOURLY/DAILY)
            b.total_amount,               -- Tổng tiền
            b.payment_status,             -- Trạng thái thanh toán (DEPOSITED, PAID, UNPAID, CANCELLED)
            b.booking_status,             -- Trạng thái phòng (RESERVED, RENTED, COMPLETED)
            rd.room_number,               -- Tên phòng (VD: 101)
            rt.name AS room_type_name     -- Loại phòng (VD: Phòng Đơn)
        FROM bookings b
        JOIN room_details rd ON b.room_detail_id = rd.id
        JOIN room_types rt ON b.room_type_id = rt.id
        WHERE b.customer_id = $1 
          AND b.payment_status IN ('DEPOSITED', 'PAID') -- Chỉ lấy những đơn đã thanh toán thành công
        ORDER BY b.created_at DESC;
    `;
    const { rows } = await pool.query(query, [customerId]);
    return rows;
};

// Lấy lịch sử giao dịch thanh toán của một khách hàng
export const getPaymentHistoryByCustomer = async (customerId) => {
    const query = `
        SELECT 
            pt.transaction_id,
            b.booking_code,
            pt.amount,
            pt.status,
            pt.created_at
        FROM payment_transactions pt
        JOIN bookings b ON pt.booking_id = b.booking_id
        WHERE b.customer_id = $1
        ORDER BY pt.created_at DESC; -- Xếp giao dịch mới nhất lên đầu
    `;
    const { rows } = await pool.query(query, [customerId]);
    return rows;
};

// Thêm vào cuối file src/models/bookingModel.js

// [2] Lấy danh sách các đơn đặt phòng chuẩn bị Check-in TRƯỚC 2 TIẾNG (Đã Fix Giờ VN)
export const getUpcomingBookingsForReminder = async () => {
    const query = `
        SELECT 
            b.booking_code, b.expected_checkin, b.guest_name, b.guest_email,
            rd.room_number, rt.name AS room_type_name
        FROM bookings b
        JOIN room_details rd ON b.room_detail_id = rd.id
        JOIN room_types rt ON b.room_type_id = rt.id
        WHERE b.payment_status IN ('DEPOSITED', 'PAID')
          AND b.booking_status = 'RESERVED'
          AND b.expected_checkin BETWEEN 
              (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh') + INTERVAL '1 hour 55 minutes' 
              AND (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh') + INTERVAL '2 hours'
    `;
    const { rows } = await pool.query(query);
    return rows;
};

// [3] Lấy danh sách các đơn chuẩn bị Check-in TRƯỚC 5 PHÚT (Đã Fix Giờ VN)
export const getImmediateBookingsForReminder = async () => {
    const query = `
        SELECT 
            b.booking_code, b.expected_checkin, b.guest_name, b.guest_email,
            rd.room_number, rt.name AS room_type_name
        FROM bookings b
        JOIN room_details rd ON b.room_detail_id = rd.id
        JOIN room_types rt ON b.room_type_id = rt.id
        WHERE b.payment_status IN ('DEPOSITED', 'PAID')
          AND b.booking_status = 'RESERVED'
          AND b.expected_checkin BETWEEN 
              (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh') 
              AND (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh') + INTERVAL '5 minutes'
    `;
    const { rows } = await pool.query(query);
    return rows;
};

// Lấy danh sách các phòng ĐANG THUÊ (RENTED) và chi tiết dịch vụ đi kèm
export const getCurrentSpendingByCustomer = async (customerId) => {
    const query = `
        SELECT 
            b.booking_id,
            b.booking_code,
            b.rent_type,
            b.actual_checkin,
            b.deposit_amount,
            b.guest_name, -- 👉 Đã bổ sung tên khách hàng
            rd.room_number,
            rt.name AS room_type_name,
            rt.hourly_price,
            rt.daily_price,
            
            -- 1. Tính TỔNG TIỀN dịch vụ
            COALESCE((
                SELECT SUM(quantity * unit_price)
                FROM booking_services bs
                WHERE bs.booking_id = b.booking_id
            ), 0) AS total_service_fee,
            
            -- 2. Lấy CHI TIẾT từng món dịch vụ (Gom thành mảng JSON)
            COALESCE((
                SELECT json_agg(
                    json_build_object(
                        'itemName', bs.item_name,
                        'quantity', bs.quantity,
                        'unitPrice', bs.unit_price,
                        'totalPrice', (bs.quantity * bs.unit_price),
                        'createdAt', bs.created_at
                    )
                )
                FROM booking_services bs
                WHERE bs.booking_id = b.booking_id
            ), '[]'::json) AS service_details

        FROM bookings b
        JOIN room_details rd ON b.room_detail_id = rd.id
        JOIN room_types rt ON b.room_type_id = rt.id
        WHERE b.customer_id = $1 
          AND b.booking_status = 'RENTED'
        ORDER BY b.actual_checkin DESC;
    `;
    const { rows } = await pool.query(query, [customerId]);
    return rows;
};