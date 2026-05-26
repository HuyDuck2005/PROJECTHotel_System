import pool from '../config/db.js';

export const getAllLogs = async () => {
    // Dữ liệu mới nhất sẽ được đẩy lên đầu (DESC)
    const query = `SELECT * FROM activity_logs ORDER BY created_at DESC LIMIT 1000`; 
    // Giới hạn hiển thị 1000 dòng mới nhất cho nhẹ máy
    const result = await pool.query(query);
    return result.rows;
};

// Hàm dọn dẹp log cũ hơn X tháng
export const deleteOldLogs = async (months) => {
    const query = `DELETE FROM activity_logs WHERE created_at < NOW() - INTERVAL '${months} months'`;
    const result = await pool.query(query);
    return result.rowCount; // Trả về số dòng đã bị xóa
};