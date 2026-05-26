import {
    getAllEmployees, getEmployeeById, getEmployeeByUsername,
    getEmployeeByEmail, createEmployee, updateEmployee, deleteEmployee,
    updateStaffRoomTypes
} from '../models/employeeModel.js';
import { logActivity } from '../utils/logger.js';

// [GET] /employees/page — Render trang quản lý nhân viên
export const renderPage = (req, res) => {
    res.render('pages/home-M', {
        user: req.user, // Nếu bạn có middleware lấy thông tin user đăng nhập
        title: 'Quản lý nhân viên',
    });
};

export const getAll = async (req, res, next) => {
    try {
        const data = await getAllEmployees();
        res.json({ data });
    } catch (error) { next(error); }
};

export const create = async (req, res, next) => {
    try {
        const { username, password, role, full_name, email, assigned_room_types } = req.body;

        if (!username || !password || !role || !full_name) {
            return res.status(400).json({ error: 'Vui lòng điền đủ Username, Password, Phân quyền và Họ tên.' });
        }

        if (await getEmployeeByUsername(username.trim())) {
            return res.status(400).json({ error: 'Tên đăng nhập đã tồn tại.' });
        }

        if (email && await getEmployeeByEmail(email.trim())) {
            return res.status(400).json({ error: 'Email đã được sử dụng.' });
        }

        const newEmp = await createEmployee({
            username: username.trim(), password, role,
            full_name: full_name.trim(), email: email ? email.trim() : null
        });
        
        if (role === 'STAFF') {
            await updateStaffRoomTypes(newEmp.user_id, assigned_room_types);
        }
        
        await logActivity(req, 'CREATE', 'NHÂN VIÊN', newEmp.full_name, `Đã thêm mới nhân viên "${newEmp.full_name}" (${newEmp.role})`);
        res.status(201).json({ data: Object.assign(newEmp, { assigned_room_types: assigned_room_types || [] }) });
    } catch (error) { next(error); }
};

export const update = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { role, full_name, email, assigned_room_types } = req.body;

        const existing = await getEmployeeById(id);
        if (!existing) return res.status(404).json({ error: 'Không tìm thấy nhân viên.' });

        if (email && email.trim() !== existing.email && await getEmployeeByEmail(email.trim())) {
            return res.status(400).json({ error: 'Email này đã tồn tại.' });
        }

        const updated = await updateEmployee(id, {
            role, full_name: full_name.trim(), email: email ? email.trim() : null
        });
        
        if (role === 'STAFF') {
            await updateStaffRoomTypes(id, assigned_room_types);
        } else {
            await updateStaffRoomTypes(id, []); // Clear if changed to MANAGER
        }
        
        await logActivity(req, 'UPDATE', 'NHÂN VIÊN', updated.full_name, `Đã cập nhật nhân viên "${updated.full_name}"`);
        res.json({ data: Object.assign(updated, { assigned_room_types: role === 'STAFF' ? (assigned_room_types || []) : [] }) });
    } catch (error) { next(error); }
};

export const remove = async (req, res, next) => {
    try {
        const { id } = req.params;
        const existing = await getEmployeeById(id);
        if (!existing) return res.status(404).json({ error: 'Không tìm thấy nhân viên.' });
        await deleteEmployee(id);
        await logActivity(req, 'DELETE', 'NHÂN VIÊN', existing.full_name, `Đã xóa nhân viên "${existing.full_name}"`);
        res.json({ message: 'Xóa nhân viên thành công.' });
    } catch (error) { next(error); }
};