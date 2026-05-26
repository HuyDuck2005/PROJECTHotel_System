// src/app.js
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { startCronJobs } from './utils/cronJobs.js';

// Import Routes
import authRoutes from './routes/authRoutes.js'; // Thêm dòng này\
import topRoomTypeRoutes from './routes/topRoomTypeRoutes.js';
import recommendationRoutes from './routes/recommendationRoutes.js';
import roomTypeRoutes from './routes/roomTypeRoutes.js'; // Thêm dòng này
import bookingRoutes from './routes/bookingRoutes.js';
import localGuideRoutes from './routes/localGuideRoutes.js'; // Thêm dòng này
import customerRoutes from './routes/customerRoutes.js'; // Thêm dòng này

// Import Middleware lỗi
import errorHandler from './middlewares/errorHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();

// --- 1. MIDDLEWARE NỀN TẢNG ---
// Thay vì dùng app.use(helmet()); mặc định, hãy dùng cấu hình này:
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                // Cho phép chạy script từ chính nó, script inline, và từ unpkg.com (Leaflet)
                scriptSrc: ["'self'", "'unsafe-inline'", "https://unpkg.com"],
                // Cho phép load CSS từ chính nó, CSS inline, và từ unpkg.com
                styleSrc: ["'self'", "'unsafe-inline'", "https://unpkg.com"],
                // Cho phép load ảnh từ chính nó, ảnh base64, ảnh bản đồ OpenStreetMap, và ảnh marker của Leaflet
                imgSrc: ["'self'", "data:", "https://*.tile.openstreetmap.org", "https://unpkg.com"],
                connectSrc: ["'self'", "https://unpkg.com", "https://nominatim.openstreetmap.org"],
            },
        },
    })
);
app.use(cors());
app.use(express.json()); // Đọc JSON từ iOS gửi lên
app.use(express.urlencoded({ extended: true }));

const adminUploadsPath = 'D:/Hotel_System/Hotel_Management-main/public/uploads';

// Báo cho Express biết: khi có request vào route '/uploads', hãy tìm file ở thư mục adminUploadsPath
app.use('/uploads', express.static(adminUploadsPath));
app.use(express.static(path.join(__dirname, '../public')));

app.use('/avatar', express.static(path.join(__dirname, '../avatar')));

// --- 2. ROUTES ---
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/room-types-top', topRoomTypeRoutes);
app.use('/api/v1/recommendations', recommendationRoutes);
app.use('/api/v1/room-types', roomTypeRoutes); // Thêm dòng này
app.use('/api/v1/bookings', bookingRoutes);
app.use('/api/v1/local-guides', localGuideRoutes); // http://localhost:3000/admin_map.html
app.use('/api/v1/customers', customerRoutes);

// --- 3. XỬ LÝ LỖI (Phải đặt cuối cùng) ---
// Nếu không route nào khớp, hoặc code bị crash, nó sẽ chạy vào đây
app.use(errorHandler);
startCronJobs(); // Khởi động hệ thống tự động hóa (Cron Jobs)

export default app;