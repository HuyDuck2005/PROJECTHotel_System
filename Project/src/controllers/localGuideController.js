// src/controllers/localGuideController.js
import { 
    getAllLocalGuides, 
    createLocalGuide, 
    updateLocalGuide, 
    deleteLocalGuide 
} from '../models/localGuideModel.js';
import { sendSuccess, sendError } from '../utils/responseHandler.js';

// ==========================================
// API DÀNH CHO APP IOS
// ==========================================
export const getLocationsForApp = async (req, res, next) => {
    try {
        const locations = await getAllLocalGuides();

        if (!locations || locations.length === 0) {
            return sendSuccess(res, "Chưa có địa điểm đề xuất nào", [], 200);
        }

        const baseUrl = `${req.protocol}://${req.get('host')}`;

        // Format lại dữ liệu cho App iOS (camelCase và ép kiểu số)
        const formattedData = locations.map(loc => ({
            id: loc.id,
            name: loc.name,
            category: loc.category,
            latitude: parseFloat(loc.latitude), 
            longitude: parseFloat(loc.longitude),
            address: loc.address,
            description: loc.description,
            imageUrl: loc.image_url ? `${baseUrl}${loc.image_url}` : "",
            createdAt: loc.created_at
        }));

        return sendSuccess(res, "Lấy danh sách cẩm nang thành công", formattedData, 200);
    } catch (error) {
        next(error);
    }
};

// ==========================================
// API DÀNH CHO ADMIN WEB (THÊM, SỬA, XÓA)
// ==========================================

// 1. THÊM
export const addLocationFromAdmin = async (req, res, next) => {
    try {
        const { name, category, latitude, longitude, address, description, image_url } = req.body;

        if (!name || !category || !latitude || !longitude) {
            return sendError(res, "Vui lòng nhập đủ: name, category, latitude, longitude", 400);
        }

        const newLocation = await createLocalGuide({
            name, category, latitude, longitude, address, description, image_url
        });

        return sendSuccess(res, "Thêm địa điểm thành công", newLocation, 201);
    } catch (error) {
        next(error);
    }
};

// 2. SỬA
export const updateLocationFromAdmin = async (req, res, next) => {
    try {
        const { id } = req.params; // Lấy ID từ URL (VD: /update/123-abc)
        const { name, category, latitude, longitude, address, description, image_url } = req.body;

        const updatedLocation = await updateLocalGuide(id, {
            name, category, latitude, longitude, address, description, image_url
        });

        if (!updatedLocation) {
            return sendError(res, "Không tìm thấy địa điểm để cập nhật", 404);
        }

        return sendSuccess(res, "Cập nhật địa điểm thành công", updatedLocation, 200);
    } catch (error) {
        next(error);
    }
};

// 3. XÓA
export const deleteLocationFromAdmin = async (req, res, next) => {
    try {
        const { id } = req.params;
        const deletedLocation = await deleteLocalGuide(id);

        if (!deletedLocation) {
            return sendError(res, "Không tìm thấy địa điểm để xóa", 404);
        }

        return sendSuccess(res, "Xóa địa điểm thành công", null, 200);
    } catch (error) {
        next(error);
    }
};