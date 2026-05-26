import { getYouMightLikeRooms } from '../models/recommendationModel.js';
import { sendSuccess } from '../utils/responseHandler.js';

// NOTE: Controller xử lý API "Có thể bạn sẽ thích"
const getSuggestedRooms = async (req, res, next) => {
    try {
        // Có thể nhận limit từ App gửi lên, mặc định là 10
        const limit = parseInt(req.query.limit) || 10;
        const suggestedRooms = await getYouMightLikeRooms(limit);

        if (!suggestedRooms || suggestedRooms.length === 0) {
            return sendSuccess(res, "Chưa có dữ liệu phòng để đề xuất", [], 200);
        }

        // Tự động lấy base URL từ request — hoạt động với localhost, ngrok và server thật
        const baseUrl = `${req.protocol}://${req.get('host')}`;

        // Map lại dữ liệu theo đúng chuẩn JSON bạn yêu cầu
        const formattedData = suggestedRooms.map(room => ({
            roomDetailId: room.room_detail_id,
            roomtypes: room.roomtypes, // Tên loại phòng (VD: Phòng Đôi Cao Cấp)
            roomname: room.roomname,   // Tên phòng (VD: 201)
            capacity: room.capacity || 2,
            floor: room.floor || 1,    // Số tầng
            bedType: room.bed_type || "Đang cập nhật",
            roomSize: room.room_size || 0,
            // Xử lý amenities từ chuỗi JSON của Database thành mảng (Array)
            amenities: typeof room.amenities === 'string' ? JSON.parse(room.amenities) : (room.amenities || []),
            // Ghép URL đầy đủ để iOS load được ảnh — tự động dùng đúng host (localhost hoặc ngrok)
            roomImgUrl: room.room_img_url ? `${baseUrl}${room.room_img_url}` : "",
            totalBookings: parseInt(room.total_bookings, 10)
        }));

        return sendSuccess(res, "Lấy bảng xếp hạng phòng chi tiết thành công", formattedData, 200);

    } catch (error) {
        next(error); 
    }
};

export { getSuggestedRooms };