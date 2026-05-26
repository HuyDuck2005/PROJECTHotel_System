import * as DiscountModel from '../models/discountModel.js';
import { logActivity } from '../utils/logger.js';

export const renderPage = (req, res) => {
    res.render('pages/home-M', { user: req.user, title: 'Quản lý Mã giảm giá' });
};

export const getAll = async (req, res, next) => {
    try {
        const data = await DiscountModel.getAllDiscounts();
        res.json({ data });
    } catch (error) { next(error); }
};

// Lấy danh sách voucher còn hiệu lực cho checkout (lọc theo số tiền hóa đơn nếu có)
export const getAvailable = async (req, res, next) => {
    try {
        const orderAmount = req.query.amount ? parseInt(req.query.amount) : null;
        const data = await DiscountModel.getAvailableDiscounts(orderAmount);
        res.json({ data });
    } catch (error) { next(error); }
};

export const create = async (req, res, next) => {
    try {
        const { code, discount_amount, start_date, end_date } = req.body;

        if (!code || !discount_amount || !start_date || !end_date) {
            return res.status(400).json({ error: 'Vui lòng nhập Mã code, Số tiền giảm, Ngày bắt đầu và Ngày kết thúc.' });
        }

        if (await DiscountModel.getDiscountByCode(code)) {
            return res.status(400).json({ error: 'Mã giảm giá này đã tồn tại!' });
        }

        const newDiscount = await DiscountModel.createDiscount(req.body);
        await logActivity(req, 'CREATE', 'MÃ GIẢM GIÁ', newDiscount.code, `Đã thêm mới mã giảm giá "${newDiscount.code}"`);
        res.status(201).json({ data: newDiscount });
    } catch (error) { next(error); }
};

export const update = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { code } = req.body;

        const existing = await DiscountModel.getDiscountById(id);
        if (!existing) return res.status(404).json({ error: 'Không tìm thấy mã giảm giá.' });

        // Kiểm tra trùng mã nếu có đổi mã mới
        if (code && code.trim().toUpperCase() !== existing.code) {
            if (await DiscountModel.getDiscountByCode(code)) {
                return res.status(400).json({ error: 'Mã giảm giá này đã tồn tại!' });
            }
        }

        const updated = await DiscountModel.updateDiscount(id, req.body);
        await logActivity(req, 'UPDATE', 'MÃ GIẢM GIÁ', updated.code, `Đã cập nhật mã giảm giá "${updated.code}"`);
        res.json({ data: updated });
    } catch (error) { next(error); }
};

export const remove = async (req, res, next) => {
    try {
        const { id } = req.params;
        const existing = await DiscountModel.getDiscountById(id);
        if (!existing) {
            return res.status(404).json({ error: 'Không tìm thấy mã giảm giá.' });
        }
        await DiscountModel.deleteDiscount(id);
        await logActivity(req, 'DELETE', 'MÃ GIẢM GIÁ', existing.code, `Đã xóa mã giảm giá "${existing.code}"`);
        res.json({ message: 'Xóa mã giảm giá thành công.' });
    } catch (error) { next(error); }
};