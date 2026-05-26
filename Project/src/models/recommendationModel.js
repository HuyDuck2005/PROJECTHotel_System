import pool from '../config/database.js';

// NOTE: Hàm lấy danh sách Top phòng chi tiết cho chức năng "Có thể bạn sẽ thích"
const getYouMightLikeRooms = async (limit = 30) => {
    const query = `
        SELECT 
            rd.id AS room_detail_id,
            rt.name AS roomtypes,
            rd.room_number AS roomname,
            rd.capacity,
            rd.floor, -- Lấy số tầng
            rd.bed_type,
            rd.room_size,
            rd.amenities,
            rd.room_img_url,
            COUNT(bp.id) AS total_bookings
        FROM bill_payments bp
        JOIN bookings b ON bp.booking_code = b.booking_code
        JOIN room_details rd ON b.room_detail_id = rd.id
        JOIN room_types rt ON rd.room_type_id = rt.id
        GROUP BY 
            rd.id, 
            rt.name, 
            rd.room_number, 
            rd.capacity, 
            rd.floor,
            rd.bed_type, 
            rd.room_size, 
            rd.amenities::text,     -- Ép kiểu sang text để PostgreSQL gộp nhóm được
            rd.room_img_url::text   -- Dự phòng nếu cột này cũng là json
        ORDER BY total_bookings DESC
        LIMIT $1
    `;
    
    const { rows } = await pool.query(query, [limit]);
    return rows; 
};

export { getYouMightLikeRooms };