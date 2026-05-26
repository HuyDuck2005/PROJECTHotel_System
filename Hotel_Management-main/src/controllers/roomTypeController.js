import {
    getAllRoomTypes,
    getAssignedRoomTypesByStaffId,
    getRoomTypeById,
    createRoomType,
    updateRoomType,
    deleteRoomType,
} from '../models/roomTypeModel.js';
import { logActivity } from '../utils/logger.js';

// [GET] /room-types — Render trang quản lý loại phòng
export const renderPage = (req, res) => {
    res.render('pages/home-M', {
        user: req.user,
        title: 'Quản lý loại phòng',
    });
};

// [GET] /api/room-types — Lấy tất cả loại phòng
export const getAll = async (req, res, next) => {
    try {
        let data = [];
        // Nếu là ROLE STAFF, chỉ lấy danh sách loại phòng được giao
        if (req.user && req.user.role?.toUpperCase() === 'STAFF') {
            data = await getAssignedRoomTypesByStaffId(req.user.user_id);
        } else {
            // Còn Manager thì lấy tất cả
            data = await getAllRoomTypes();
        }
        res.json({ data });
    } catch (error) {
        next(error);
    }
};

// [POST] /api/room-types — Tạo mới loại phòng
export const create = async (req, res, next) => {
    try {
        const { name, description, hourly_price, daily_price } = req.body;

        if (!name || name.trim() === '') {
            return res.status(400).json({ error: 'Tên loại phòng không được để trống.' });
        }

        if (!hourly_price || hourly_price <= 0) {
            return res.status(400).json({ error: 'Giá theo giờ không được để trống và phải lớn hơn 0.' });
        }

        if (!daily_price || daily_price <= 0) {
            return res.status(400).json({ error: 'Giá theo ngày không được để trống và phải lớn hơn 0.' });
        }

        const newRoomType = await createRoomType({
            name: name.trim(),
            description,
            hourly_price,
            daily_price,
        });

        await logActivity(req, 'CREATE', 'LOẠI PHÒNG', newRoomType.name, `Đã thêm mới loại phòng "${newRoomType.name}"`);
        res.status(201).json({ data: newRoomType });
    } catch (error) {
        next(error);
    }
};

// [PUT] /api/room-types/:id — Cập nhật loại phòng
export const update = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, description, hourly_price, daily_price } = req.body;

        if (!name || name.trim() === '') {
            return res.status(400).json({ error: 'Tên loại phòng không được để trống.' });
        }

        const existing = await getRoomTypeById(id);
        if (!existing) {
            return res.status(404).json({ error: 'Không tìm thấy loại phòng.' });
        }

        const updated = await updateRoomType(id, {
            name: name.trim(),
            description,
            hourly_price,
            daily_price,
        });

        await logActivity(req, 'UPDATE', 'LOẠI PHÒNG', updated.name, `Đã cập nhật loại phòng "${updated.name}"`);
        res.json({ data: updated });
    } catch (error) {
        next(error);
    }
};

// [DELETE] /api/room-types/:id — Xóa loại phòng
export const remove = async (req, res, next) => {
    try {
        const { id } = req.params;

        const existing = await getRoomTypeById(id);
        if (!existing) {
            return res.status(404).json({ error: 'Không tìm thấy loại phòng.' });
        }

        await deleteRoomType(id);
        await logActivity(req, 'DELETE', 'LOẠI PHÒNG', existing.name, `Đã xóa loại phòng "${existing.name}"`);
        res.json({ message: 'Xóa loại phòng thành công.' });
    } catch (error) {
        // Bắt lỗi vi phạm khóa ngoại (Foreign Key Violation) của PostgreSQL
        if (error.code === '23503') {
            return res.status(400).json({ 
                error: 'Không thể xóa! Vẫn còn phòng chi tiết thuộc loại phòng này. Vui lòng xóa hết phòng chi tiết trước.' 
            });
        }
        // Các lỗi khác thì chuyển cho middleware xử lý lỗi chung
        next(error);
    }
};