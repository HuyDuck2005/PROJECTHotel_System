// src/config/payos.js
import payosPackage from '@payos/node';

// 1. ÉP THẲNG BIẾN MÔI TRƯỜNG VÀO HỆ THỐNG ĐỂ "QUA MẶT" PAYOS
process.env.PAYOS_CLIENT_ID = "82f30262-dcbc-4983-8394-f1dbda664868";
process.env.PAYOS_API_KEY = "4dcd9725-3231-4d78-a55a-42ac90347fa9";
process.env.PAYOS_CHECKSUM_KEY = "91d283664db65398f7ce1777170a04909912619977c792c5ac01c9a1ff8f487d";

// 2. Quét tìm đúng cái Class khởi tạo
const PayOSClass = typeof payosPackage === 'function' 
    ? payosPackage 
    : (payosPackage.default || payosPackage.PayOS);

// 3. Khởi tạo PayOS (Nó sẽ tự động đọc từ process.env mà ta vừa ép ở trên)
const payos = new PayOSClass(
    process.env.PAYOS_CLIENT_ID,
    process.env.PAYOS_API_KEY,
    process.env.PAYOS_CHECKSUM_KEY
);

export default payos;