import {
    getAllCustomers, getCustomerById, getCustomerByUsername, getCustomerByPhone,
    createCustomer, updateCustomer, deleteCustomer
} from '../models/customerModel.js';
import { logActivity } from '../utils/logger.js';

// [GET] /customers/page — Render trang quản lý khách hàng
export const renderPage = (req, res) => {
    res.render('pages/home-M', {
        user: req.user,
        title: 'Quản lý khách hàng'
    });
};

// [GET] /api/customers — Lấy danh sách tất cả khách hàng
export const getAll = async (req, res, next) => {
    try {
        const data = await getAllCustomers();
        res.json({ data });
    } catch (error) {
        next(error);
    }
};

// [POST] /api/customers — Tạo mới khách hàng
export const create = async (req, res, next) => {
    try {
        const { username, password, full_name, date_of_birth, address, phone_number, email } = req.body;

        if (!username || !password || !full_name) {
            return res.status(400).json({ error: 'Username, Password và Họ tên không được để trống.' });
        }

        // Kiểm tra xem tên đăng nhập đã tồn tại chưa
        if (await getCustomerByUsername(username.trim())) {
            return res.status(400).json({ error: 'Tên đăng nhập đã tồn tại.' });
        }

        // Kiểm tra số điện thoại nếu có nhập
        if (phone_number && await getCustomerByPhone(phone_number.trim())) {
            return res.status(400).json({ error: 'Số điện thoại này đã được sử dụng.' });
        }

        const newCustomer = await createCustomer({
            username: username.trim(),
            password: password,
            full_name: full_name.trim(),
            date_of_birth: date_of_birth || null,
            address: address || null,
            phone_number: phone_number?.trim() || null,
            email: email?.trim() || null
        });

        await logActivity(req, 'CREATE', 'KHÁCH HÀNG', newCustomer.full_name, `Đã thêm mới khách hàng "${newCustomer.full_name}"`);
        res.status(201).json({ data: newCustomer });
    } catch (error) {
        next(error);
    }
};

// [PUT] /api/customers/:id — Cập nhật thông tin khách hàng
export const update = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { username, full_name, date_of_birth, address, phone_number, email } = req.body;

        if (!username || !full_name) {
            return res.status(400).json({ error: 'Username và Họ tên không được để trống.' });
        }

        const existing = await getCustomerById(id);
        if (!existing) return res.status(404).json({ error: 'Không tìm thấy khách hàng.' });

        // Nếu khách hàng đổi username, phải kiểm tra xem có bị trùng với người khác không
        if (username.trim() !== existing.username && await getCustomerByUsername(username.trim())) {
            return res.status(400).json({ error: 'Tên đăng nhập này đã tồn tại.' });
        }

        // Nếu khách hàng đổi SĐT, kiểm tra trùng lặp SĐT
        if (phone_number && phone_number.trim() !== existing.phone_number && await getCustomerByPhone(phone_number.trim())) {
            return res.status(400).json({ error: 'Số điện thoại này đã tồn tại.' });
        }

        const updated = await updateCustomer(id, {
            username: username.trim(),
            full_name: full_name.trim(),
            date_of_birth: date_of_birth || null,
            address: address || null,
            phone_number: phone_number?.trim() || null,
            email: email?.trim() || null
        });

        await logActivity(req, 'UPDATE', 'KHÁCH HÀNG', updated.full_name, `Đã cập nhật khách hàng "${updated.full_name}"`);
        res.json({ data: updated });
    } catch (error) {
        next(error);
    }
};

// [DELETE] /api/customers/:id — Xóa khách hàng
export const remove = async (req, res, next) => {
    try {
        const { id } = req.params;

        const existing = await getCustomerById(id);
        if (!existing) {
            return res.status(404).json({ error: 'Không tìm thấy khách hàng.' });
        }

        await deleteCustomer(id);
        await logActivity(req, 'DELETE', 'KHÁCH HÀNG', existing.full_name, `Đã xóa khách hàng "${existing.full_name}"`);
        res.json({ message: 'Xóa khách hàng thành công.' });
    } catch (error) {
        next(error);
    }
};