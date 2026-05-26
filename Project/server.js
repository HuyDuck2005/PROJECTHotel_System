import dotenv from 'dotenv';
import app from './src/app.js';
import pool, { testConnection } from './src/config/database.js';

dotenv.config();

const PORT = process.env.PORT || 3000;

// Khởi động server
app.listen(PORT, () => {
    console.log(`🚀 Server Homestay đang chạy tại http://localhost:${PORT}`);
    console.log(`📡 Sẵn sàng nhận kết nối từ iOS...`);
});

testConnection();