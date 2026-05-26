import * as LogModel from '../models/activityLogModel.js';

export const renderPage = (req, res) => {
    res.render('pages/home-M', { user: req.user, title: 'Nhật ký hoạt động' });
};

export const getAll = async (req, res, next) => {
    try {
        const data = await LogModel.getAllLogs();
        res.json({ data });
    } catch (error) { next(error); }
};

// API Dọn dẹp Log cũ (Chỉ Admin được gọi)
export const clearOldLogs = async (req, res, next) => {
    try {
        const { months } = req.body; // VD: truyền lên 3 (tức là xóa cũ hơn 3 tháng)
        const deletedCount = await LogModel.deleteOldLogs(months || 3);
        res.json({ message: `Đã dọn dẹp thành công ${deletedCount} lịch sử cũ.` });
    } catch (error) { next(error); }
};