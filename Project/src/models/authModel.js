import pool from '../config/database.js';

// Kiểm tra xem Username đã tồn tại chưa
export const checkUsernameExists = async (username) => {
    const query = `SELECT customer_id FROM customers WHERE username = $1`;
    const { rows } = await pool.query(query, [username]);
    return rows.length > 0; // Trả về true nếu tên đã bị chiếm
};

// Tạo tài khoản mới
export const createCustomer = async (username, password, fullName, phone, email) => {
    const query = `
        INSERT INTO customers (username, password, full_name, phone_number, email)
        VALUES ($1, $2, $3, $4, $5) RETURNING customer_id;
    `;
    const { rows } = await pool.query(query, [username, password, fullName, phone, email]);
    return rows[0];
};