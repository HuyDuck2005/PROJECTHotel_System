import { findCustomerByUsernameOrEmail } from '../models/customerModel.js';
import { checkUsernameExists, createCustomer } from '../models/authModel.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';

// NOTE: Hàm Controller xử lý đăng nhập, so sánh mật khẩu trực tiếp (không mã hóa) và trả về dữ liệu định dạng camelCase cho iOS.
const login = async (req, res, next) => {
    try {
        const { identifier, password } = req.body; 

        if (!identifier || !password) {
            // NOTE: Trả về lỗi 400 Bad Request nếu iOS gửi thiếu dữ liệu
            return sendError(res, "Vui lòng cung cấp đầy đủ tên đăng nhập/email và mật khẩu", 400);
        }

        const customer = await findCustomerByUsernameOrEmail(identifier);
        
        if (!customer) {
            // NOTE: Lỗi 404 Not Found do không tìm thấy user
            return sendError(res, "Tài khoản không tồn tại", 404);
        }

        // NOTE: So sánh mật khẩu dạng văn bản bình thường, đúng bằng nhau thì cho qua
        if (customer.password !== password) {
            // NOTE: Lỗi 401 Unauthorized do sai thông tin đăng nhập
            return sendError(res, "Mật khẩu không chính xác", 401);
        }

        // NOTE: Chuyển đổi dữ liệu database từ snake_case sang camelCase theo đúng chuẩn quy định
        const customerData = {
            customerId: customer.customer_id,
            username: customer.username,
            fullName: customer.full_name,
            email: customer.email,
            dateOfBirth: customer.date_of_birth,
            address: customer.address,
            phoneNumber: customer.phone_number,
            avatarUrl: customer.avatar_url,
            createdAt: customer.created_at // iOS sẽ tự đọc chuỗi thời gian này thành Date
        };

        // Trả về thành công
        return sendSuccess(res, "Đăng nhập thành công", customerData, 200);

    } catch (error) {
        // NOTE: Đẩy lỗi hệ thống xuống middleware errorHandler để xử lý chung
        next(error);
    }
};

export const register = async (req, res, next) => {
    try {
        const { username, password, fullName, phone, email } = req.body;

        // 1. Kiểm tra bắt buộc nhập đủ thông tin (chặn rỗng hoặc chỉ toàn dấu cách)
        if (!username?.trim() || !password?.trim() || !fullName?.trim() || !phone?.trim() || !email?.trim()) {
            return sendError(res, "Vui lòng nhập đầy đủ thông tin, không được bỏ trống!", 400);
        }

        const cleanUsername = username.trim();

        // 2. Kiểm tra trùng tên đăng nhập
        const isExists = await checkUsernameExists(cleanUsername);
        if (isExists) {
            return sendError(res, "Tên đăng nhập đã tồn tại. Vui lòng chọn tên khác!", 400);
        }

        // 3. Lưu thẳng vào Database
        await createCustomer(cleanUsername, password.trim(), fullName.trim(), phone.trim(), email.trim());

        return sendSuccess(res, "Đăng ký tài khoản thành công!", {}, 200);

    } catch (error) {
        console.error("Lỗi register:", error);
        
        // Bắt lỗi dự phòng: Nếu Database của bạn cài đặt cột Email là UNIQUE (duy nhất)
        if (error.code === '23505') {
            return sendError(res, "Email hoặc Tên đăng nhập này đã được sử dụng!", 400);
        }
        next(error);
    }
};

export { login };