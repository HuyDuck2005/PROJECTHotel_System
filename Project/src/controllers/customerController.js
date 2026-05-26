import { updateCustomerAvatar, getCustomerAvatar, updateCustomerInfo } from '../models/customerModel.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';
import fs from 'fs'; // Thư viện can thiệp file hệ thống
import path from 'path';
import { fileURLToPath } from 'url';

// Cấu hình đường dẫn thư mục
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// API Upload ảnh đại diện
export const uploadAvatar = async (req, res, next) => {
    try {
        const { customerId } = req.body;
        
        // 1. Kiểm tra đầu vào
        if (!req.file) {
            return sendError(res, "Không tìm thấy file ảnh", 400);
        }
        if (!customerId) {
            // Xóa ngay cái ảnh rác vừa tải lên nếu không có ID
            if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
            return sendError(res, "Thiếu ID khách hàng", 400);
        }

        // 2. TÌM VÀ XÓA ẢNH CŨ TRONG Ổ CỨNG
        const oldAvatarUrl = await getCustomerAvatar(customerId);
        
        // Chỉ xóa nếu user đã có ảnh và ảnh đó nằm trong thư mục /avatar/ của hệ thống
        if (oldAvatarUrl && oldAvatarUrl.startsWith('/avatar/')) {
            // Lấy tên file cũ (VD: avatar-123.jpg)
            const oldFileName = oldAvatarUrl.replace('/avatar/', '');
            // Dò ngược ra ngoài 2 cấp (từ controllers -> src -> root) để vào thư mục avatar
            const oldFilePath = path.join(__dirname, '../../avatar', oldFileName);

            // Nếu file thực sự tồn tại trên ổ cứng thì bóp cò xóa nó đi
            if (fs.existsSync(oldFilePath)) {
                fs.unlinkSync(oldFilePath);
                console.log(`🗑️ Đã xóa ảnh rác cũ: ${oldFileName}`);
            }
        }

        // 3. TẠO VÀ LƯU ẢNH MỚI
        const newAvatarUrl = `/avatar/${req.file.filename}`;
        const updatedCustomer = await updateCustomerAvatar(customerId, newAvatarUrl);

        if (!updatedCustomer) {
            // Xóa file vừa tải lên nếu ID user bị sai (không tìm thấy user)
            if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
            return sendError(res, "Không tìm thấy khách hàng để cập nhật ảnh", 404);
        }

        // Trả về link ảnh mới cho iOS
        return sendSuccess(res, "Tải ảnh thành công", { avatarUrl: updatedCustomer.avatar_url }, 200);

    } catch (error) {
        console.error("Lỗi uploadAvatar:", error);
        
        // Cực kỳ cẩn thận: Nếu code bị crash do lỗi gì đó, dọn dẹp luôn cái file vừa tải lên
        if (req.file && fs.existsSync(req.file.path)) {
            fs.unlinkSync(req.file.path);
        }
        next(error);
    }
};

export const updateProfile = async (req, res, next) => {
    try {
        const { customerId, username, password, fullName, phoneNumber, email } = req.body;

        if (!customerId) {
            return sendError(res, "Thiếu ID khách hàng", 400);
        }

        // Gọi model để lưu vào Database
        const updatedCustomer = await updateCustomerInfo(customerId, username, password, fullName, phoneNumber, email);

        if (!updatedCustomer) {
            return sendError(res, "Không tìm thấy khách hàng để cập nhật", 404);
        }

        // Trả về dữ liệu trống hoặc dữ liệu user mới (để iOS biết là success)
        return sendSuccess(res, "Cập nhật thông tin thành công", {}, 200);

    } catch (error) {
        console.error("Lỗi updateProfile:", error);
        next(error);
    }
};