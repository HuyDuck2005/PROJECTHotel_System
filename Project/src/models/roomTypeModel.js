import pool from '../config/database.js'; 

// NOTE: Hàm truy vấn CSDL lấy TOÀN BỘ danh sách loại phòng KÈM THEO danh sách phòng chi tiết bên trong.
const getAllRoomTypesWithDetails = async () => {
    const query = `
        SELECT 
            rt.id AS type_id, 
            rt.name AS type_name, 
            rt.description AS type_description, 
            rt.hourly_price, 
            rt.daily_price,
            
            rd.id AS room_id,
            rd.room_number,
            rd.status,
            rd.floor,
            rd.notes,
            rd.capacity,
            rd.bed_type,
            rd.room_size,
            rd.view_type,
            rd.amenities,
            rd.room_img_url
        FROM room_types rt
        LEFT JOIN room_details rd ON rt.id = rd.room_type_id
        ORDER BY rt.name ASC, rd.room_number ASC
    `;
    
    // Thực thi câu query
    const { rows } = await pool.query(query);
    
    return rows; 
};

export { getAllRoomTypesWithDetails };