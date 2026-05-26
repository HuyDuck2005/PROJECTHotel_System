import fs from 'fs';
import path from 'path';
import * as AccountModel from '../models/accountSettingModel.js';
import { logActivity } from '../utils/logger.js';

export const renderPage = (req, res) => {
    res.render('pages/home-M', { user: req.user, title: 'Cài đặt tài khoản & Hệ thống' });
};

export const getAllData = async (req, res, next) => {
    try {
        const userId = req.session?.user?.user_id;
        const [profile, system] = await Promise.all([
            AccountModel.getUserProfile(userId),
            AccountModel.getSystemSettings()
        ]);
        res.json({ profile, system });
    } catch (error) { next(error); }
};

// Cập nhật thông tin cá nhân & Xóa Avatar cũ
export const updatePersonal = async (req, res, next) => {
    try {
        const userId = req.session.user.user_id;
        const existing = await AccountModel.getUserProfile(userId);

        // LOGIC XÓA AVATAR CŨ
        if (req.body.avatar_url && existing.avatar_url && req.body.avatar_url !== existing.avatar_url) {
            if (existing.avatar_url.startsWith('/uploads/')) {
                const oldFilePath = path.join(process.cwd(), 'public', existing.avatar_url);
                if (fs.existsSync(oldFilePath)) fs.unlinkSync(oldFilePath);
            }
        }

        const updated = await AccountModel.updateUserProfile(userId, req.body);
        req.session.user = updated;
        await logActivity(req, 'UPDATE', 'TÀI KHOẢN', updated.username, 'Cập nhật hồ sơ cá nhân');
        res.json({ message: 'Cập nhật hồ sơ thành công!', data: updated });
    } catch (error) { next(error); }
};

// Cập nhật hệ thống & Xóa Logo cũ
export const updateSystem = async (req, res, next) => {
    try {
        const existing = await AccountModel.getSystemSettings();

        // LOGIC XÓA LOGO CŨ
        if (req.body.logo_url && existing && existing.logo_url && req.body.logo_url !== existing.logo_url) {
            if (existing.logo_url.startsWith('/uploads/')) {
                const oldFilePath = path.join(process.cwd(), 'public', existing.logo_url);
                if (fs.existsSync(oldFilePath)) fs.unlinkSync(oldFilePath);
            }
        }

        const updated = await AccountModel.updateSystemSettings(req.body);
        await logActivity(req, 'UPDATE', 'HỆ THỐNG', 'Cấu hình', 'Cập nhật thông tin khách sạn');
        res.json({ message: 'Cập nhật hệ thống thành công!', data: updated });
    } catch (error) { next(error); }
};