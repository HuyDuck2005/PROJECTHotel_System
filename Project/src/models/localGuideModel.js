// src/models/localGuideModel.js
import pool from '../config/database.js';

// 1. Lấy toàn bộ danh sách địa điểm (Dùng cho App iOS & Admin)
export const getAllLocalGuides = async () => {
    const query = `
        SELECT * FROM local_guides 
        ORDER BY created_at DESC
    `;
    const { rows } = await pool.query(query);
    return rows;
};

// 2. Thêm mới 1 địa điểm (Dùng cho Admin)
export const createLocalGuide = async (data) => {
    const query = `
        INSERT INTO local_guides (name, category, latitude, longitude, address, description, image_url)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        RETURNING *;
    `;
    const values = [
        data.name, 
        data.category, 
        data.latitude, 
        data.longitude, 
        data.address, 
        data.description, 
        data.image_url
    ];
    
    const { rows } = await pool.query(query, values);
    return rows[0];
};

// 3. Cập nhật địa điểm (Dùng cho Admin)
export const updateLocalGuide = async (id, data) => {
    const query = `
        UPDATE local_guides 
        SET name = $1, category = $2, latitude = $3, longitude = $4, 
            address = $5, description = $6, image_url = $7
        WHERE id = $8
        RETURNING *;
    `;
    const values = [
        data.name, data.category, data.latitude, data.longitude, 
        data.address, data.description, data.image_url, id
    ];
    
    const { rows } = await pool.query(query, values);
    return rows[0];
};

// 4. Xóa địa điểm (Dùng cho Admin)
export const deleteLocalGuide = async (id) => {
    const query = `DELETE FROM local_guides WHERE id = $1 RETURNING *;`;
    const { rows } = await pool.query(query, [id]);
    return rows[0];
};