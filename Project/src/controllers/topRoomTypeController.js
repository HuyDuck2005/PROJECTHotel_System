// src/controllers/statisticController.js
import { getAllBookedRoomTypesRanking } from '../models/topRoomTypeModel.js'; //
import { sendSuccess } from '../utils/responseHandler.js'; //

// NOTE: Hàm Controller xử lý lấy toàn bộ bảng xếp hạng loại phòng cho App iOS
const getRoomTypeRankings = async (req, res, next) => {
    try {
        // Gọi Model để lấy toàn bộ dữ liệu đã được xếp hạng
        const rankedRooms = await getAllBookedRoomTypesRanking();

        if (!rankedRooms || rankedRooms.length === 0) {
            // Trường hợp hệ thống chưa có hóa đơn nào
            return sendSuccess(res, "Chưa có dữ liệu đặt phòng nào để xếp hạng", [], 200); //
        }

        // NOTE: Chuyển đổi dữ liệu database từ snake_case sang camelCase chuẩn cho iOS
        // Bắt buộc ép kiểu totalBookings về Integer vì hàm COUNT() của PostgreSQL mặc định trả về kiểu chuỗi (String)
        const formattedData = rankedRooms.map(room => ({
            roomTypeId: room.room_type_id,
            roomTypeName: room.room_type_name,
            totalBookings: parseInt(room.total_bookings, 10),
            // Thêm 2 dòng này: Ép kiểu dữ liệu DECIMAL của PostgreSQL về số Float/Double cho iOS
            hourlyPrice: parseFloat(room.hourly_price), 
            dailyPrice: parseFloat(room.daily_price)
        }));

        // Trả về thành công cùng mảng dữ liệu
        return sendSuccess(res, "Lấy bảng xếp hạng loại phòng thành công", formattedData, 200); //

    } catch (error) {
        // Đẩy lỗi hệ thống xuống middleware errorHandler để xử lý chung
        next(error); 
    }
};

export { getRoomTypeRankings };