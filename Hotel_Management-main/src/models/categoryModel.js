import pool from '../config/db.js';

// Lấy toàn bộ danh mục sản phẩm (Sắp xếp theo tên A-Z)
export const getAllCategories = async () => {
    const result = await pool.query(
        `SELECT category_id, name, description, created_at 
         FROM product_categories 
         ORDER BY name ASC`
    );
    return result.rows;
};

// Lấy danh mục theo ID
export const getCategoryById = async (category_id) => {
    const result = await pool.query(
        `SELECT * FROM product_categories WHERE category_id = $1`, 
        [category_id]
    );
    return result.rows[0];
};

// Kiểm tra xem tên danh mục đã tồn tại chưa (Dùng để bắt lỗi trùng lặp)
export const getCategoryByName = async (name) => {
    const result = await pool.query(
        `SELECT * FROM product_categories WHERE name = $1`, 
        [name]
    );
    return result.rows[0];
};

// Thêm danh mục mới
export const createCategory = async ({ name, description }) => {
    const result = await pool.query(
        `INSERT INTO product_categories (name, description)
         VALUES ($1, $2)
         RETURNING category_id, name, description, created_at`,
        [name.trim(), description?.trim() || null]
    );
    return result.rows[0];
};

// Cập nhật danh mục
export const updateCategory = async (category_id, { name, description }) => {
    const result = await pool.query(
        `UPDATE product_categories
         SET name = $1, description = $2
         WHERE category_id = $3
         RETURNING category_id, name, description`,
        [name.trim(), description?.trim() || null, category_id]
    );
    return result.rows[0];
};

// Xóa danh mục
export const deleteCategory = async (category_id) => {
    const result = await pool.query(
        `DELETE FROM product_categories WHERE category_id = $1 RETURNING category_id`, 
        [category_id]
    );
    return result.rows[0];
};