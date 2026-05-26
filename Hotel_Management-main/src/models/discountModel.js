import pool from '../config/db.js';

export const getAllDiscounts = async () => {
    const query = `SELECT * FROM discount_codes ORDER BY created_at DESC`;
    const result = await pool.query(query);
    return result.rows;
};

// Lấy voucher còn hiệu lực cho màn hình checkout
export const getAvailableDiscounts = async (orderAmount = null) => {
    const now = new Date();
    let query = `
        SELECT * FROM discount_codes
        WHERE is_active = TRUE
          AND start_date <= $1
          AND end_date   >= $1
          AND (usage_limit IS NULL OR used_count < usage_limit)
    `;
    const params = [now];
    if (orderAmount !== null) {
        query += ` AND min_order_value <= $2`;
        params.push(orderAmount);
    }
    query += ` ORDER BY discount_amount DESC`;
    const result = await pool.query(query, params);
    return result.rows;
};

export const getDiscountById = async (id) => {
    const query = `SELECT * FROM discount_codes WHERE discount_id = $1`;
    const result = await pool.query(query, [id]);
    return result.rows[0];
};

export const getDiscountByCode = async (code) => {
    const query = `SELECT * FROM discount_codes WHERE code = $1`;
    const result = await pool.query(query, [code.trim().toUpperCase()]);
    return result.rows[0];
};

export const createDiscount = async (data) => {
    const { code, description, discount_amount, min_order_value, usage_limit, start_date, end_date, is_active } = data;
    const query = `
        INSERT INTO discount_codes (code, description, discount_amount, min_order_value, usage_limit, start_date, end_date, is_active)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
        RETURNING *
    `;
    const result = await pool.query(query, [
        code.trim().toUpperCase(), 
        description?.trim() || null, 
        discount_amount, 
        min_order_value || 0, 
        usage_limit || null, 
        start_date, 
        end_date, 
        is_active
    ]);
    return result.rows[0];
};

export const updateDiscount = async (id, data) => {
    const { code, description, discount_amount, min_order_value, usage_limit, start_date, end_date, is_active } = data;
    const query = `
        UPDATE discount_codes 
        SET code = $1, description = $2, discount_amount = $3, min_order_value = $4, usage_limit = $5, start_date = $6, end_date = $7, is_active = $8
        WHERE discount_id = $9 
        RETURNING *
    `;
    const result = await pool.query(query, [
        code.trim().toUpperCase(), 
        description?.trim() || null, 
        discount_amount, 
        min_order_value || 0, 
        usage_limit || null, 
        start_date, 
        end_date, 
        is_active,
        id
    ]);
    return result.rows[0];
};

export const deleteDiscount = async (id) => {
    await pool.query(`DELETE FROM discount_codes WHERE discount_id = $1`, [id]);
};

// Tăng used_count khi thanh toán thành công có áp dụng voucher
export const incrementDiscountUsage = async (code) => {
    // Chỉ tăng nếu vẫn còn lượt dùng (tránh vượt giới hạn do race condition)
    const query = `
        UPDATE discount_codes
        SET used_count = used_count + 1
        WHERE code = $1
          AND (usage_limit IS NULL OR used_count < usage_limit)
        RETURNING code, used_count, usage_limit
    `;
    const result = await pool.query(query, [code.trim().toUpperCase()]);
    return result.rows[0];
};