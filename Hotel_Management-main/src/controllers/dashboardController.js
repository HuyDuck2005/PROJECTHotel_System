import * as DashboardModel from '../models/dashboardModel.js';

// [GET] /dashboard/page — Render giao diện Tổng quan
export const renderPage = (req, res) => {
    res.render('pages/home-M', {
        user: req.user,
        title: 'Tổng quan Hệ thống'
    });
};

// [GET] /api/dashboard/overview — Lấy dữ liệu API
export const getOverviewData = async (req, res, next) => {
    try {
        // Lấy số ngày lọc từ URL (Mặc định là 14 nếu không truyền)
        const expireDays = req.query.expireDays || 14;

        const [timelineData, lowStock, expiringBatches] = await Promise.all([
            DashboardModel.getTimelineData(),
            DashboardModel.getLowStockProducts(),
            DashboardModel.getExpiringBatches(expireDays) // Truyền số ngày vào đây
        ]);

        res.json({
            data: { timelineData, lowStock, expiringBatches }
        });
    } catch (error) {
        next(error);
    }
};