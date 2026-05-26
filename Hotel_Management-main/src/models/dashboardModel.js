import pool from '../config/db.js';

// 1. Thống kê tình trạng phòng & Timeline
export const getTimelineData = async () => {
    // 1.1. Lấy danh sách tất cả các phòng + loại phòng
    const qRooms = `
        SELECT rd.id as room_id, rd.room_number, rd.status as current_status, rt.name as room_type_name
        FROM room_details rd
        JOIN room_types rt ON rd.room_type_id = rt.id
        ORDER BY rd.room_number ASC
    `;
    const rRooms = await pool.query(qRooms);

    // 1.2. Lấy tất cả lịch RENTED và RESERVED (đang active/tương lai)
    const qBookings = `
        SELECT b.booking_id, b.room_detail_id, b.guest_name, b.rent_type, b.booking_status,
               b.expected_checkin, b.expected_checkout, b.actual_checkin, b.is_currently_rented
        FROM bookings b
        WHERE b.booking_status IN ('RESERVED', 'RENTED')
    `;
    const rBookings = await pool.query(qBookings);

    return {
        rooms: rRooms.rows,
        bookings: rBookings.rows
    };
};

// 2. Cảnh báo kho hàng: Sắp hết hàng (Tổng tồn < 10)
export const getLowStockProducts = async () => {
    const query = `
        SELECT p.sku, p.name, COALESCE(SUM(b.quantity), 0) as total_qty
        FROM products p
        LEFT JOIN product_batches b ON p.product_id = b.product_id
        GROUP BY p.product_id, p.sku, p.name
        HAVING COALESCE(SUM(b.quantity), 0) < 10
        ORDER BY total_qty ASC
        LIMIT 10;
    `;
    const result = await pool.query(query);
    return result.rows;
};

// 3. Cảnh báo kho hàng: Cận date / Hết hạn (Trong vòng 14 ngày tới)
export const getExpiringBatches = async (days = 14) => {
    const query = `
        SELECT p.name, b.batch_code, b.quantity, b.mfg_date, b.exp_date,
               (b.exp_date - CURRENT_DATE) as days_left
        FROM product_batches b
        JOIN products p ON b.product_id = p.product_id
        WHERE b.exp_date IS NOT NULL 
          AND b.quantity > 0 
          AND b.exp_date <= CURRENT_DATE + ($1 * INTERVAL '1 day')
        ORDER BY b.exp_date ASC;
    `;
    const result = await pool.query(query, [parseInt(days)]);
    return result.rows;
};