import express from 'express';
import { login } from '../controllers/authController.js';
import { register } from '../controllers/authController.js';

const router = express.Router();

// NOTE: Đường dẫn API để App iOS gọi đăng nhập. Dùng phương thức POST để truyền tài khoản/mật khẩu trong body.
router.post('/login', login);
router.post('/register', register);
export default router;