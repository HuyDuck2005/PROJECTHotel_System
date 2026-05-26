import * as RevenueModel from '../models/revenueModel.js';

// KPI hôm nay
export const getKpi = async (req, res, next) => {
    try {
        const data = await RevenueModel.getKpiToday();
        res.json({ data });
    } catch (e) { next(e); }
};

// Chart: period = month | year
export const getChartData = async (req, res, next) => {
    try {
        const { period, year, month, startDay, endDay } = req.query;
        let data;
        switch (period) {
            case 'month':
                data = await RevenueModel.getRevenueByDayRange(
                    parseInt(year)     || new Date().getFullYear(),
                    parseInt(month)    || (new Date().getMonth() + 1),
                    parseInt(startDay) || 1,
                    parseInt(endDay)   || 10
                );
                break;
            case 'year':
                data = await RevenueModel.getRevenueByMonth(year);
                break;
            default:
                data = [];
        }
        res.json({ data });
    } catch (e) { next(e); }
};
