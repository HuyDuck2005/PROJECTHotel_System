import { getAllRoomTypesWithDetails } from '../models/roomTypeModel.js'; 
import { sendSuccess } from '../utils/responseHandler.js'; 

// NOTE: Hàm Controller xử lý lấy toàn bộ danh sách loại phòng và chi tiết phòng cho App iOS
const getRoomTypesList = async (req, res, next) => {
    try {
        // Gọi Model để lấy toàn bộ dữ liệu từ CSDL
        const rows = await getAllRoomTypesWithDetails();

        if (!rows || rows.length === 0) {
            // Trường hợp hệ thống chưa thêm loại phòng nào
            return sendSuccess(res, "Hệ thống chưa có dữ liệu loại phòng", [], 200); 
        }

        // NOTE: Lấy base URL từ request để map đường dẫn ảnh tự động (như trong recommendation)
        const baseUrl = `${req.protocol}://${req.get('host')}`;
        
        // NOTE: Dùng Map để nhóm các phòng chi tiết vào đúng loại phòng của nó
        const typeMap = new Map();

        rows.forEach(row => {
            // Nếu loại phòng này chưa có trong Map thì tạo mới
            if (!typeMap.has(row.type_id)) {
                typeMap.set(row.type_id, {
                    id: row.type_id,
                    name: row.type_name,
                    description: row.type_description,
                    hourlyPrice: parseFloat(row.hourly_price), 
                    dailyPrice: parseFloat(row.daily_price),
                    rooms: [] // Mảng rỗng chờ chứa các phòng chi tiết
                });
            }

            // Nếu dòng này có chứa thông tin phòng chi tiết (tránh trường hợp Loại phòng trống, không có phòng nào)
            if (row.room_id) {
                typeMap.get(row.type_id).rooms.push({
                    id: row.room_id,
                    roomNumber: row.room_number,
                    status: row.status,
                    floor: row.floor,
                    notes: row.notes,
                    capacity: row.capacity,
                    bedType: row.bed_type,
                    roomSize: row.room_size,
                    viewType: row.view_type,
                    // Xử lý amenities từ chuỗi JSON của Database thành mảng (Array)
                    amenities: typeof row.amenities === 'string' ? JSON.parse(row.amenities) : (row.amenities || []),
                    // Ghép URL đầy đủ để iOS load được ảnh
                    roomImgUrl: row.room_img_url ? `${baseUrl}${row.room_img_url}` : ""
                });
            }
        });

        // Chuyển Map thành Mảng (Array) để trả về cho iOS
        const formattedData = Array.from(typeMap.values());

        // Trả về thành công cùng mảng dữ liệu đã format
        return sendSuccess(res, "Lấy danh sách tất cả loại phòng và chi tiết thành công", formattedData, 200); 

    } catch (error) {
        // Đẩy lỗi hệ thống xuống middleware errorHandler để xử lý chung
        next(error); 
    }
};

export { getRoomTypesList };