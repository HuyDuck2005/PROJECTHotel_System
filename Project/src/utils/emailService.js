import nodemailer from 'nodemailer';
import pool from '../config/database.js'; // Nhớ trỏ đúng đường dẫn file DB của bạn
import moment from 'moment';

// 1. Cấu hình tài khoản gửi Email (Nên dùng Gmail)
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'ziber678@gmail.com', // Thay bằng Email của khách sạn/của bạn
        pass: 'majk qkdt xddx lsio'  // CHÚ Ý: Đây là Mật khẩu ứng dụng (App Password) của Gmail, không phải pass đăng nhập bình thường!
    }
});

// 2. Hàm lấy dữ liệu và Gửi
export const sendBookingConfirmationEmail = async (orderCode) => {
    try {
        // Lấy TOÀN BỘ dữ liệu (Khách, Phòng, Thanh toán, Booking) thông qua lệnh JOIN
        const query = `
            SELECT 
                b.booking_code, b.expected_checkin, b.expected_checkout, b.rent_type,
                b.guest_name, b.guest_phone, b.guest_email,
                rd.room_number, rt.name AS room_type_name,
                pt.transaction_id, pt.amount AS paid_amount, pt.created_at AS payment_time
            FROM bookings b
            JOIN room_details rd ON b.room_detail_id = rd.id
            JOIN room_types rt ON b.room_type_id = rt.id
            JOIN payment_transactions pt ON b.booking_id = pt.booking_id
            WHERE b.payos_order_code = $1
        `;
        
        const { rows } = await pool.query(query, [orderCode]);
        if (rows.length === 0) return; // Không tìm thấy đơn thì thôi
        
        const data = rows[0];
        
        // Link tự tạo Barcode (Mã vạch) dựa trên Booking Code
        const barcodeUrl = `https://barcode.tec-it.com/barcode.ashx?data=${data.booking_code}&code=Code128&dpi=96&dataseparator=`;

        // Format lại ngày giờ cho đẹp
        const checkinStr = moment(data.expected_checkin).format('HH:mm DD/MM/YYYY');
        const checkoutStr = moment(data.expected_checkout).format('HH:mm DD/MM/YYYY');
        const paymentTimeStr = moment(data.payment_time).format('HH:mm:ss DD/MM/YYYY');
        
        // 3. Thiết kế Giao diện Email (HTML)
        const mailOptions = {
            from: '"Hệ thồng InnkeeperHub" <email_cua_ban@gmail.com>',
            to: data.guest_email, // Gửi đến email của khách
            subject: `[Xác nhận thanh toán] Mã đặt phòng: ${data.booking_code}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #ddd; padding: 20px; border-radius: 10px;">
                    <h2 style="color: #2e6c80; text-align: center;">Xác Nhận Đặt Phòng Thành Công 🎉</h2>
                    <p>Xin chào <b>${data.guest_name}</b>,</p>
                    <p>Cảm ơn bạn đã lựa chọn dịch vụ của chúng tôi. Dưới đây là thông tin chi tiết về phòng bạn đã đặt và biên lai thanh toán.</p>
                    
                    <div style="text-align: center; margin: 20px 0;">
                        <p style="margin-bottom: 5px; font-weight: bold;">Mã quét tại quầy Lễ tân:</p>
                        <img src="${barcodeUrl}" alt="Barcode" style="max-width: 100%; height: auto;" />
                        <p style="font-size: 18px; letter-spacing: 2px;"><b>${data.booking_code}</b></p>
                    </div>

                    <table style="width: 100%; border-collapse: collapse; margin-top: 20px;">
                        <tr style="background-color: #f8f9fa;"><td style="padding: 10px; border: 1px solid #ddd;"><b>Thông tin Khách:</b></td><td style="padding: 10px; border: 1px solid #ddd;">${data.guest_phone} - ${data.guest_email}</td></tr>
                        <tr><td style="padding: 10px; border: 1px solid #ddd;"><b>Phòng:</b></td><td style="padding: 10px; border: 1px solid #ddd;">${data.room_number} (${data.room_type_name})</td></tr>
                        <tr style="background-color: #f8f9fa;"><td style="padding: 10px; border: 1px solid #ddd;"><b>Loại hình thuê:</b></td><td style="padding: 10px; border: 1px solid #ddd;">${data.rent_type === 'HOURLY' ? 'Thuê theo giờ' : 'Thuê theo ngày'}</td></tr>
                        <tr><td style="padding: 10px; border: 1px solid #ddd;"><b>Nhận phòng:</b></td><td style="padding: 10px; border: 1px solid #ddd;">${checkinStr}</td></tr>
                        <tr style="background-color: #f8f9fa;"><td style="padding: 10px; border: 1px solid #ddd;"><b>Trả phòng:</b></td><td style="padding: 10px; border: 1px solid #ddd;">${checkoutStr}</td></tr>
                        <tr><td style="padding: 10px; border: 1px solid #ddd;"><b>Số tiền đã thanh toán:</b></td><td style="padding: 10px; border: 1px solid #ddd;"><b style="color: green;">${data.paid_amount.toLocaleString('vi-VN')} VNĐ</b></td></tr>
                        <tr style="background-color: #f8f9fa;"><td style="padding: 10px; border: 1px solid #ddd;"><b>Mã giao dịch (Bank):</b></td><td style="padding: 10px; border: 1px solid #ddd;">${data.transaction_id}</td></tr>
                        <tr><td style="padding: 10px; border: 1px solid #ddd;"><b>Thời gian GD:</b></td><td style="padding: 10px; border: 1px solid #ddd;">${paymentTimeStr}</td></tr>
                    </table>
                    
                    <p style="text-align: center; margin-top: 30px; font-size: 12px; color: #888;">Quý khách vui lòng đưa mã Barcode này cho Lễ tân khi đến nhận phòng. Xin cảm ơn!</p>
                </div>
            `
        };

        // Tiến hành gửi
        await transporter.sendMail(mailOptions);
        console.log(`📧 Đã gửi Email hóa đơn thành công cho khách hàng: ${data.guest_email}`);

    } catch (error) {
        console.error("❌ Lỗi khi gửi Email xác nhận:", error);
    }
};

// Thêm vào cuối file src/utils/emailService.js

export const sendCheckinReminderEmail = async (bookingData) => {
    try {
        const checkinStr = moment(bookingData.expected_checkin).format('HH:mm DD/MM/YYYY');
        
        const mailOptions = {
            from: '"Hệ thống InnkeeperHub" <ziber678@gmail.com>', // Nên đổi thành email thật của khách sạn
            to: bookingData.guest_email,
            subject: `[Nhắc nhở] Sắp tới giờ nhận phòng - Mã: ${bookingData.booking_code}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #ddd; padding: 20px; border-radius: 10px;">
                    <h2 style="color: #d9534f; text-align: center;">⏰ Nhắc Nhở Nhận Phòng</h2>
                    <p>Xin chào <b>${bookingData.guest_name}</b>,</p>
                    <p>InnkeeperHub xin thông báo, chỉ còn khoảng <b>2 tiếng nữa</b> là đến thời gian nhận phòng của bạn. Vui lòng sắp xếp thời gian di chuyển để không bị trễ nhé!</p>
                    
                    <table style="width: 100%; border-collapse: collapse; margin-top: 20px; margin-bottom: 20px;">
                        <tr style="background-color: #f8f9fa;"><td style="padding: 10px; border: 1px solid #ddd;"><b>Mã đặt phòng:</b></td><td style="padding: 10px; border: 1px solid #ddd; letter-spacing: 1px;"><b>${bookingData.booking_code}</b></td></tr>
                        <tr><td style="padding: 10px; border: 1px solid #ddd;"><b>Phòng:</b></td><td style="padding: 10px; border: 1px solid #ddd;">${bookingData.room_number} (${bookingData.room_type_name})</td></tr>
                        <tr style="background-color: #f8f9fa;"><td style="padding: 10px; border: 1px solid #ddd;"><b>Thời gian Check-in:</b></td><td style="padding: 10px; border: 1px solid #ddd; color: #d9534f;"><b>${checkinStr}</b></td></tr>
                    </table>
                    
                    <p style="text-align: center; font-size: 14px;">Bạn vui lòng xuất trình mã Barcode hoặc mã đặt phòng cho Lễ tân khi đến nơi.</p>
                    <p style="text-align: center; font-size: 12px; color: #888; margin-top: 20px;">Chúc bạn có một trải nghiệm tuyệt vời tại InnkeeperHub!</p>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`📧 Đã gửi Email nhắc nhở check-in thành công cho: ${bookingData.guest_email}`);

    } catch (error) {
        console.error("❌ Lỗi khi gửi Email nhắc nhở:", error);
    }
};

// Thêm vào cuối file src/utils/emailService.js

export const sendImmediateCheckinReminderEmail = async (bookingData) => {
    try {
        const checkinStr = moment(bookingData.expected_checkin).format('HH:mm DD/MM/YYYY');
        
        const mailOptions = {
            from: '"Hệ thống InnkeeperHub" <ziber678@gmail.com>', 
            to: bookingData.guest_email,
            subject: `[GẤP] Chỉ còn 5 phút là đến giờ nhận phòng! - Mã: ${bookingData.booking_code}`,
            html: `
                <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #ff9800; padding: 20px; border-radius: 10px; background-color: #fffaf0;">
                    <h2 style="color: #ff5722; text-align: center;">🔥 Sắp Đến Giờ Nhận Phòng!</h2>
                    <p>Xin chào <b>${bookingData.guest_name}</b>,</p>
                    <p>Chỉ còn đúng <b>5 phút nữa</b> là đến thời gian nhận phòng của bạn tại InnkeeperHub. Vui lòng di chuyển đến quầy Lễ tân để làm thủ tục nhận phòng ngay nhé!</p>
                    
                    <table style="width: 100%; border-collapse: collapse; margin-top: 20px; margin-bottom: 20px;">
                        <tr style="background-color: #ffe0b2;"><td style="padding: 10px; border: 1px solid #ffcc80;"><b>Mã đặt phòng:</b></td><td style="padding: 10px; border: 1px solid #ffcc80; letter-spacing: 1px;"><b>${bookingData.booking_code}</b></td></tr>
                        <tr><td style="padding: 10px; border: 1px solid #ffcc80;"><b>Phòng:</b></td><td style="padding: 10px; border: 1px solid #ffcc80;">${bookingData.room_number} (${bookingData.room_type_name})</td></tr>
                        <tr style="background-color: #ffe0b2;"><td style="padding: 10px; border: 1px solid #ffcc80;"><b>Thời gian Check-in:</b></td><td style="padding: 10px; border: 1px solid #ffcc80; color: #d84315;"><b>${checkinStr}</b></td></tr>
                    </table>
                    
                    <p style="text-align: center; font-size: 14px; color: #d84315; font-weight: bold;">Lễ tân đang chờ đón bạn!</p>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`📧 Đã gửi Email nhắc nhở SÁT GIỜ (5 phút) cho: ${bookingData.guest_email}`);

    } catch (error) {
        console.error("❌ Lỗi khi gửi Email nhắc nhở Sát giờ:", error);
    }
};

export const sendOTPEmail = async (email, otpCode) => {
    try {
        const mailOptions = {
            from: '"Hệ thống InnkeeperHub" <ziber678@gmail.com>',
            to: email,
            subject: `[InnkeeperHub] Mã xác thực OTP của bạn là: ${otpCode}`,
            html: `
                <div style="font-family: Arial; padding: 20px; text-align: center;">
                    <h2>Xác thực tài khoản</h2>
                    <p>Mã OTP để đăng ký tài khoản của bạn là:</p>
                    <h1 style="color: #4CAF50; letter-spacing: 5px;">${otpCode}</h1>
                    <p>Mã này sẽ hết hạn trong 5 phút. Vui lòng không chia sẻ mã này cho bất kỳ ai.</p>
                </div>
            `
        };
        await transporter.sendMail(mailOptions);
    } catch (error) {
        console.error("Lỗi gửi Email OTP:", error);
    }
};