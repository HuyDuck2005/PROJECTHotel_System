import pool from '../config/db.js';

// --- PROFILE ---
export const getUserProfile = async (userId) => {
    const res = await pool.query(`SELECT * FROM users WHERE user_id = $1`, [userId]);
    return res.rows[0];
};

export const updateUserProfile = async (userId, data) => {
    const { full_name, email, phone_number, date_of_birth, gender, cccd_number,
        cccd_issue_date, cccd_issue_place, permanent_address, avatar_url, username, password } = data;
    const query = `
        UPDATE users SET 
            full_name          = $1,
            email              = $2,
            phone_number       = $3,
            date_of_birth      = $4,
            gender             = $5,
            cccd_number        = $6,
            cccd_issue_date    = $7,
            cccd_issue_place   = $8,
            permanent_address  = $9,
            avatar_url         = $10,
            username           = $11,
            password           = COALESCE(NULLIF($12, ''), password)
        WHERE user_id = $13 RETURNING *`;
    const res = await pool.query(query, [
        full_name, email, phone_number || null, date_of_birth || null, gender || null,
        cccd_number || null, cccd_issue_date || null, cccd_issue_place || null,
        permanent_address || null, avatar_url || null, username,
        password || null, userId
    ]);
    return res.rows[0];
};

// --- SYSTEM ---
export const getSystemSettings = async () => {
    const res = await pool.query(`SELECT * FROM system_settings LIMIT 1`);
    return res.rows[0];
};

export const updateSystemSettings = async (data) => {
    const { business_type, business_name, tax_code, business_address, legal_representative,
        bank_account_number, bank_name, bank_account_name, hotline, email_contact, logo_url } = data;

    // 1. Lấy ID của dòng cài đặt đầu tiên để Update cho chuẩn xác
    const check = await pool.query(`SELECT id FROM system_settings ORDER BY id ASC LIMIT 1`);
    let settingsId;
    
    if (check.rows.length === 0) {
        const insertRes = await pool.query(`INSERT INTO system_settings (business_name) VALUES ('Hệ thống mặc định') RETURNING id`);
        settingsId = insertRes.rows[0].id;
    } else {
        settingsId = check.rows[0].id;
    }

    // 2. Thực hiện Update theo đúng ID đó
    const query = `
        UPDATE system_settings SET 
            business_type = $1, business_name = $2, tax_code = $3, business_address = $4, legal_representative = $5,
            bank_account_number = $6, bank_name = $7, bank_account_name = $8, hotline = $9, email_contact = $10, 
            logo_url = $11, updated_at = CURRENT_TIMESTAMP
        WHERE id = $12 RETURNING *`;

    const res = await pool.query(query, [
        business_type || null, business_name || null, tax_code || null, business_address || null,
        legal_representative || null, bank_account_number || null, bank_name || null,
        bank_account_name || null, hotline || null, email_contact || null, logo_url || null, settingsId
    ]);

    return res.rows[0];
};