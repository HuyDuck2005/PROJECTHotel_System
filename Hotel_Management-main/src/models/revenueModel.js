import pool from '../config/db.js';

// Macro chuyển timezone về Vietnam trong SQL (dùng chung)
// Nếu created_at là timestamptz (lưu UTC), hàm này convert sang VN time
// Nếu là timestamp (lưu giờ local), AT TIME ZONE vẫn cho kết quả đúng
const VN_TS    = `(created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')`;
// VN_TODAY: ngày hiện tại theo giờ VN (tránh bug CURRENT_DATE dùng UTC server)
const VN_TODAY = `(CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Ho_Chi_Minh')::date`;

// ─────────────────────────────────────────
// KPI: Doanh thu hôm nay (đúng ngày VN)
// ─────────────────────────────────────────
export const getKpiToday = async () => {
    const query = `
        SELECT
            SUM(CASE WHEN ${VN_TS}::date = ${VN_TODAY} THEN final_amount ELSE 0 END) AS today,
            COUNT(CASE WHEN ${VN_TS}::date = ${VN_TODAY} THEN 1 END)               AS today_bills
        FROM bill_payments
    `;
    const r = await pool.query(query);
    return r.rows[0];
};

// ─────────────────────────────────────────
// CHART THÁNG: Từng ngày trong khoảng [startDay, endDay] của tháng/năm
// FIX: dùng VN timezone để EXTRACT(DAY) khớp với giờ thực tế VN
// ─────────────────────────────────────────
export const getRevenueByDayRange = async (year, month, startDay, endDay) => {
    const query = `
        SELECT
            EXTRACT(DAY FROM ${VN_TS})::int   AS day_num,
            SUM(final_amount)                 AS total
        FROM bill_payments
        WHERE EXTRACT(YEAR  FROM ${VN_TS})::int = $1
          AND EXTRACT(MONTH FROM ${VN_TS})::int = $2
          AND EXTRACT(DAY   FROM ${VN_TS})::int BETWEEN $3 AND $4
        GROUP BY day_num
        ORDER BY day_num ASC
    `;
    const r = await pool.query(query, [year, month, startDay, endDay]);
    const map = {};
    r.rows.forEach(row => { map[row.day_num] = row; });

    // Điền đủ mọi ngày trong khoảng, ngày không có dữ liệu = 0
    return Array.from({ length: endDay - startDay + 1 }, (_, i) => {
        const d = startDay + i;
        return {
            label:   `N${d}`,
            day_num: d,
            total: Number(map[d]?.total || 0),
        };
    });
};

// ─────────────────────────────────────────
// CHART NĂM: 12 tháng của một năm cụ thể
// FIX: dùng VN timezone + điền đủ 12 tháng
// ─────────────────────────────────────────
export const getRevenueByMonth = async (year) => {
    const targetYear = parseInt(year) || new Date().getFullYear();
    const query = `
        SELECT
            EXTRACT(MONTH FROM ${VN_TS})::int AS month_num,
            SUM(final_amount)                 AS total
        FROM bill_payments
        WHERE EXTRACT(YEAR FROM ${VN_TS})::int = $1
        GROUP BY month_num
        ORDER BY month_num ASC
    `;
    const r = await pool.query(query, [targetYear]);
    const map = {};
    r.rows.forEach(row => { map[row.month_num] = row; });

    // Điền đủ 12 tháng, tháng chưa có dữ liệu = 0
    return Array.from({ length: 12 }, (_, i) => ({
        label:     `T${i + 1}`,
        month_num: i + 1,
        total: Number(map[i + 1]?.total || 0),
    }));
};
