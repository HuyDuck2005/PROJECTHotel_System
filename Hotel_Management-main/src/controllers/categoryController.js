import {
    getAllCategories, getCategoryById, getCategoryByName,
    createCategory, updateCategory, deleteCategory
} from '../models/categoryModel.js';
import { logActivity } from '../utils/logger.js';

// [GET] /categories/page — Trả về giao diện quản lý danh mục
export const renderPage = (req, res) => {
    res.render('pages/home-M', {
        user: req.user,
        title: 'Quản lý Danh mục Sản phẩm'
    });
};

// [GET] /api/categories — Lấy danh sách toàn bộ danh mục
export const getAll = async (req, res, next) => {
    try {
        const data = await getAllCategories();
        res.json({ data });
    } catch (error) {
        next(error);
    }
};

// [POST] /api/categories — Tạo mới một danh mục
export const create = async (req, res, next) => {
    try {
        const { name, description } = req.body;

        if (!name || name.trim() === '') {
            return res.status(400).json({ error: 'Tên danh mục không được để trống.' });
        }

        // Bắt lỗi nếu tên danh mục đã tồn tại
        if (await getCategoryByName(name.trim())) {
            return res.status(400).json({ error: 'Tên danh mục này đã tồn tại.' });
        }

        const newCategory = await createCategory({ name, description });
        await logActivity(req, 'CREATE', 'DANH MỤC', newCategory.name, `Đã thêm mới danh mục "${newCategory.name}"`);
        res.status(201).json({ data: newCategory });
    } catch (error) {
        next(error);
    }
};

// [PUT] /api/categories/:id — Cập nhật thông tin danh mục
export const update = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body;

        if (!name || name.trim() === '') {
            return res.status(400).json({ error: 'Tên danh mục không được để trống.' });
        }

        const existing = await getCategoryById(id);
        if (!existing) return res.status(404).json({ error: 'Không tìm thấy danh mục.' });

        // Nếu người dùng đổi tên, kiểm tra xem tên mới có trùng với danh mục khác không
        if (name.trim() !== existing.name && await getCategoryByName(name.trim())) {
            return res.status(400).json({ error: 'Tên danh mục này đã tồn tại.' });
        }

        const updated = await updateCategory(id, { name, description });
        await logActivity(req, 'UPDATE', 'DANH MỤC', updated.name, `Đã cập nhật danh mục "${updated.name}"`);
        res.json({ data: updated });
    } catch (error) {
        next(error);
    }
};

// [DELETE] /api/categories/:id — Xóa danh mục
export const remove = async (req, res, next) => {
    try {
        const { id } = req.params;

        const existing = await getCategoryById(id);
        if (!existing) {
            return res.status(404).json({ error: 'Không tìm thấy danh mục.' });
        }

        // Lưu ý: Do thiết lập (ON DELETE SET NULL) ở DB, khi xóa danh mục, 
        // các sản phẩm thuộc danh mục này sẽ có category_id = NULL thay vì bị xóa mất.
        await deleteCategory(id);
        await logActivity(req, 'DELETE', 'DANH MỤC', existing.name, `Đã xóa danh mục "${existing.name}"`);
        res.json({ message: 'Xóa danh mục thành công.' });
    } catch (error) {
        next(error);
    }
};