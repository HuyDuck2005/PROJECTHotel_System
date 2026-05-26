import pool from '../config/db.js';

// Lấy danh sách khách hàng
export const getAllCustomers = async () => {
    const result = await pool.query(
        `SELECT customer_id, username, full_name, phone_number, email, date_of_birth, address, avatar_url, created_at 
         FROM customers 
         ORDER BY created_at DESC`
    );
    return result.rows;
};

export const getCustomerById = async (customer_id) => {
    const result = await pool.query(`SELECT * FROM customers WHERE customer_id = $1`, [customer_id]);
    return result.rows[0];
};

// Kiểm tra trùng lặp
export const getCustomerByUsername = async (username) => {
    const result = await pool.query(`SELECT * FROM customers WHERE username = $1`, [username]);
    return result.rows[0];
};

export const getCustomerByPhone = async (phone_number) => {
    if(!phone_number) return null;
    const result = await pool.query(`SELECT * FROM customers WHERE phone_number = $1`, [phone_number]);
    return result.rows[0];
};

// Tạo khách hàng mới (Có password)
export const createCustomer = async ({ username, password, full_name, date_of_birth, address, phone_number, email }) => {
    const result = await pool.query(
        `INSERT INTO customers (username, password, full_name, date_of_birth, address, phone_number, email)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING customer_id, username, full_name, phone_number, email`,
        [username, password, full_name, date_of_birth || null, address || null, phone_number || null, email || null]
    );
    return result.rows[0];
};

// Cập nhật khách hàng (Không cập nhật password)
export const updateCustomer = async (customer_id, { username, full_name, date_of_birth, address, phone_number, email }) => {
    const result = await pool.query(
        `UPDATE customers
         SET username = $1, full_name = $2, date_of_birth = $3, address = $4, phone_number = $5, email = $6
         WHERE customer_id = $7
         RETURNING customer_id, username, full_name, phone_number, email`,
        [username, full_name, date_of_birth || null, address || null, phone_number || null, email || null, customer_id]
    );
    return result.rows[0];
};

export const deleteCustomer = async (customer_id) => {
    const result = await pool.query(`DELETE FROM customers WHERE customer_id = $1 RETURNING customer_id`, [customer_id]);
    return result.rows[0];
};