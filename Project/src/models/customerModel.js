import pool from '../config/database.js';

// NOTE: Hàm truy vấn CSDL để tìm khách hàng dựa trên username hoặc email. Sử dụng tham số $1 để tránh lỗi SQL Injection.
const findCustomerByUsernameOrEmail = async (identifier) => {
    const query = `
        SELECT * FROM customers
        WHERE username = $1 OR email = $1
    `;
    const { rows } = await pool.query(query, [identifier]);
    
    // Trả về user đầu tiên tìm thấy, nếu không có sẽ trả về undefined
    return rows[0]; 
};

// Thêm hàm này vào src/models/customerModel.js
export const updateCustomerAvatar = async (customerId, avatarUrl) => {
    const query = `
        UPDATE customers 
        SET avatar_url = $1 
        WHERE customer_id = $2 
        RETURNING avatar_url;
    `;
    const { rows } = await pool.query(query, [avatarUrl, customerId]);
    return rows.length > 0 ? rows[0] : null;
};

// Thêm hàm này vào cuối file src/models/customerModel.js
export const getCustomerAvatar = async (customerId) => {
    const query = `SELECT avatar_url FROM customers WHERE customer_id = $1`;
    const { rows } = await pool.query(query, [customerId]);
    // Trả về link ảnh cũ (nếu có), không có thì trả về null
    return rows.length > 0 ? rows[0].avatar_url : null;
};

export const updateCustomerInfo = async (customerId, username, password, fullName, phone, email) => {
    const query = `
        UPDATE customers 
        SET username = $1, password = $2, full_name = $3, phone_number = $4, email = $5
        WHERE customer_id = $6 
        RETURNING *;
    `;
    const { rows } = await pool.query(query, [username, password, fullName, phone, email, customerId]);
    return rows.length > 0 ? rows[0] : null;
};

export { findCustomerByUsernameOrEmail};