import pool from '../config/db.js';

// Lấy tất cả nhân viên
export const getAllEmployees = async () => {
    const result = await pool.query(
        `SELECT u.user_id, u.username, u.role, u.full_name, u.email, u.created_at,
                COALESCE(json_agg(srt.room_type_id) FILTER (WHERE srt.room_type_id IS NOT NULL), '[]') as assigned_room_types
         FROM users u
         LEFT JOIN staff_room_types srt ON u.user_id = srt.user_id
         GROUP BY u.user_id
         ORDER BY u.created_at DESC`
    );
    return result.rows;
};

// Lấy nhân viên theo ID
export const getEmployeeById = async (user_id) => {
    const result = await pool.query(
        `SELECT u.*, 
                COALESCE(json_agg(srt.room_type_id) FILTER (WHERE srt.room_type_id IS NOT NULL), '[]') as assigned_room_types
         FROM users u
         LEFT JOIN staff_room_types srt ON u.user_id = srt.user_id
         WHERE u.user_id = $1
         GROUP BY u.user_id`, 
         [user_id]
    );
    return result.rows[0];
};

// Kiểm tra username đã tồn tại (dùng khi Thêm mới)
export const getEmployeeByUsername = async (username) => {
    const result = await pool.query(`SELECT * FROM users WHERE username = $1`, [username]);
    return result.rows[0];
};

// Kiểm tra email đã tồn tại
export const getEmployeeByEmail = async (email) => {
    const result = await pool.query(`SELECT * FROM users WHERE email = $1`, [email]);
    return result.rows[0];
};

// Tạo mới nhân viên
export const createEmployee = async ({ username, password, role, full_name, email }) => {
    const result = await pool.query(
        `INSERT INTO users (username, password, role, full_name, email)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING user_id, username, role, full_name, email`,
        [username, password, role.toUpperCase(), full_name, email || null]
    );
    return result.rows[0];
};

// Cập nhật nhân viên (Không cập nhật password ở đây để bảo mật)
export const updateEmployee = async (user_id, { role, full_name, email }) => {
    const result = await pool.query(
        `UPDATE users
         SET role = $1, full_name = $2, email = $3
         WHERE user_id = $4
         RETURNING user_id, username, role, full_name, email`,
        [role.toUpperCase(), full_name, email || null, user_id]
    );
    return result.rows[0];
};

// Xóa nhân viên
export const deleteEmployee = async (user_id) => {
    const result = await pool.query(`DELETE FROM users WHERE user_id = $1 RETURNING user_id`, [user_id]);
    return result.rows[0];
};

// Cập nhật room_types cho nhân viên (STAFF)
export const updateStaffRoomTypes = async (user_id, room_type_ids) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        
        // Xóa cũ
        await client.query('DELETE FROM staff_room_types WHERE user_id = $1', [user_id]);
        
        // Thêm mới
        if (room_type_ids && Array.isArray(room_type_ids) && room_type_ids.length > 0) {
            for (let typeId of room_type_ids) {
                await client.query(
                    'INSERT INTO staff_room_types (user_id, room_type_id) VALUES ($1, $2)',
                    [user_id, typeId]
                );
            }
        }
        
        await client.query('COMMIT');
    } catch (e) {
        await client.query('ROLLBACK');
        throw e;
    } finally {
        client.release();
    }
};