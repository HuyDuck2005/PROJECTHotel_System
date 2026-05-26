// src/models/statisticModel.js
import pool from '../config/database.js'; //

// NOTE: Hàm truy vấn CSDL lấy BẢNG XẾP HẠNG TẤT CẢ các loại phòng được đặt nhiều nhất.
// Sắp xếp theo thứ tự giảm dần (DESC)
const getAllBookedRoomTypesRanking = async () => {
    // Thay thế câu query cũ bằng câu này
    const query = `
        SELECT 
            rt.id AS room_type_id, 
            rt.name AS room_type_name, 
            rt.hourly_price,
            rt.daily_price,
            COUNT(bp.id) AS total_bookings
        FROM bill_payments bp
        JOIN bookings b ON bp.booking_code = b.booking_code
        JOIN room_types rt ON b.room_type_id = rt.id
        GROUP BY rt.id, rt.name, rt.hourly_price, rt.daily_price
        ORDER BY total_bookings DESC
    `;
    
    // Thực thi câu query không cần mảng tham số vì lấy toàn bộ
    const { rows } = await pool.query(query);
    
    return rows; 
};

export { getAllBookedRoomTypesRanking };