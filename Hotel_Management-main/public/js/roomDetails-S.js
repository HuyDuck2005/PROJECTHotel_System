/**
 * roomDetails-S.js — Module quản lý chi tiết phòng dành cho NHÂN VIÊN
 * - Hiển thị các loại phòng được quản lý phân công (gọi /api/room-types — server tự lọc theo staff)
 * - Hiển thị danh sách phòng theo tầng (accordion giống Manager)
 * - Chỉ cho phép cập nhật trạng thái CLEANING → AVAILABLE
 */
const RoomDetailStaffManager = {
    apiTypesUrl: '/api/room-types',
    apiDetailUrl: '/api/room-details',

    currentTypeId: null,
    currentTypeName: '',
    currentRooms: [],
    isInitialized: false,

    // ============================================================
    // KHỞI TẠO MODULE
    // ============================================================
    init() {
        // Ẩn tất cả module, hiện module này
        document.querySelectorAll('.dashboard-module').forEach(m => m.style.display = 'none');
        const mod = document.getElementById('room-details-module');
        if (mod) mod.style.display = 'block';

        if (!this.isInitialized) {
            const btnSave = document.getElementById('btnSaveRoomDetail-S');
            if (btnSave) {
                btnSave.addEventListener('click', () => this.saveStatus());
            }
            this.isInitialized = true;
        }

        this.goBack(); // Luôn về bước 1 khi click menu
    },

    // ============================================================
    // BƯỚC 1: TẢI & HIỂN THỊ LOẠI PHÒNG
    // ============================================================
    async loadTypes() {
        const grid = document.getElementById('rd-types-grid');
        if (!grid) return;
        grid.innerHTML = '<div class="col-12 text-center text-muted"><i class="fa-solid fa-spinner fa-spin me-2"></i>Đang tải...</div>';

        try {
            const res = await fetch(this.apiTypesUrl);
            if (!res.ok) throw new Error('API error');
            const json = await res.json();
            const types = json.data || [];
            this.renderTypesGrid(types);
        } catch (err) {
            grid.innerHTML = '<div class="col-12 text-center text-danger"><i class="fa-solid fa-triangle-exclamation me-2"></i>Lỗi tải danh sách loại phòng.</div>';
        }
    },

    renderTypesGrid(types) {
        const grid = document.getElementById('rd-types-grid');
        if (!grid) return;

        if (!types || types.length === 0) {
            grid.innerHTML = `
                <div class="col-12">
                    <div class="alert alert-info d-flex align-items-center gap-3">
                        <i class="fa-solid fa-circle-info fa-2x"></i>
                        <div>
                            <strong>Chưa có loại phòng nào được phân công.</strong><br>
                            <small>Vui lòng liên hệ quản lý để được phân công quản lý loại phòng.</small>
                        </div>
                    </div>
                </div>`;
            return;
        }

        grid.innerHTML = types.map(t => `
            <div class="col-md-4 col-sm-6">
                <div class="card h-100 shadow-sm border-0 room-type-card"
                     style="cursor: pointer; transition: transform 0.15s, box-shadow 0.15s;"
                     onmouseover="this.style.transform='translateY(-4px)'; this.style.boxShadow='0 8px 20px rgba(0,0,0,0.12)'"
                     onmouseout="this.style.transform=''; this.style.boxShadow=''"
                     onclick="RoomDetailStaffManager.openRoomList('${t.id}', '${t.name}')">
                    <div class="card-body text-center py-4">
                        <i class="fa-solid fa-door-open fa-3x text-primary mb-3"></i>
                        <h5 class="card-title fw-bold mb-1">${t.name}</h5>
                        <p class="card-text text-muted small mb-0">Nhấn để xem danh sách phòng</p>
                    </div>
                </div>
            </div>
        `).join('');
    },

    // ============================================================
    // ĐIỀU HƯỚNG
    // ============================================================
    goBack() {
        this.currentTypeId = null;
        this.currentTypeName = '';
        this.currentRooms = [];
        const step1 = document.getElementById('rd-step1-types');
        const step2 = document.getElementById('rd-step2-rooms');
        if (step2) step2.style.display = 'none';
        if (step1) step1.style.display = 'block';
        this.loadTypes();
    },

    openRoomList(typeId, typeName) {
        this.currentTypeId = typeId;
        this.currentTypeName = typeName;

        const step1 = document.getElementById('rd-step1-types');
        const step2 = document.getElementById('rd-step2-rooms');
        const title = document.getElementById('rd-selected-type-name');

        if (step1) step1.style.display = 'none';
        if (step2) step2.style.display = 'block';
        if (title) title.textContent = `Danh sách phòng: ${typeName}`;

        this.loadRoomsByType();
    },

    // ============================================================
    // BƯỚC 2: TẢI & HIỂN THỊ PHÒNG (ACCORDION THEO TẦNG)
    // ============================================================
    async loadRoomsByType() {
        const tbody = document.getElementById('roomDetailTableBody-S');
        if (!tbody) return;
        tbody.innerHTML = '<tr><td class="text-center py-4"><i class="fa-solid fa-spinner fa-spin me-2"></i>Đang tải dữ liệu...</td></tr>';

        try {
            const res = await fetch(this.apiDetailUrl);
            if (!res.ok) throw new Error('API error');
            const json = await res.json();
            const allRooms = json.data || [];

            // Lọc theo loại phòng đang chọn
            const filtered = allRooms.filter(r => String(r.room_type_id) === String(this.currentTypeId));
            this.currentRooms = filtered;
            this.renderRoomsAccordion(filtered);
        } catch (err) {
            tbody.innerHTML = '<tr><td class="text-center text-danger py-4"><i class="fa-solid fa-triangle-exclamation me-2"></i>Lỗi tải danh sách phòng.</td></tr>';
        }
    },

    renderRoomsAccordion(rooms) {
        const tbody = document.getElementById('roomDetailTableBody-S');
        if (!tbody) return;

        if (!rooms || rooms.length === 0) {
            tbody.innerHTML = '<tr><td class="text-center text-muted py-4">Loại phòng này chưa có phòng nào.</td></tr>';
            return;
        }

        const RENTED_STATUSES = ['HOURLY_RENTED', 'DAILY_RENTED'];

        const getStatusBadge = (status) => {
            const map = {
                'AVAILABLE':     '<span class="badge bg-success">Phòng trống</span>',
                'MAINTENANCE':   '<span class="badge" style="background-color:#fd7e14;">Đang sửa chữa</span>',
                'CLEANING':      '<span class="badge bg-info text-dark">Cần dọn dẹp</span>',
                'HOURLY_RENTED': '<span class="badge bg-danger">Thuê theo giờ</span>',
                'DAILY_RENTED':  '<span class="badge bg-danger">Thuê theo ngày</span>',
                'RESERVED':      '<span class="badge bg-warning text-dark">Đặt trước</span>',
            };
            return map[status] || `<span class="badge bg-secondary">${status}</span>`;
        };

        // Nhóm phòng theo tầng
        const floorMap = new Map();
        rooms.forEach(item => {
            const floorKey = (item.floor !== null && item.floor !== undefined && item.floor !== '') ? String(item.floor) : 'Chưa xác định';
            if (!floorMap.has(floorKey)) floorMap.set(floorKey, []);
            floorMap.get(floorKey).push(item);
        });

        // Sắp xếp tầng
        const sortedFloors = Array.from(floorMap.keys()).sort((a, b) => {
            if (a === 'Chưa xác định') return 1;
            if (b === 'Chưa xác định') return -1;
            const na = parseInt(a), nb = parseInt(b);
            if (!isNaN(na) && !isNaN(nb)) return na - nb;
            return a.localeCompare(b);
        });

        const accordionId = 'floorAccordion-S';
        let html = `<tr><td class="p-0"><div class="accordion" id="${accordionId}">`;

        sortedFloors.forEach((floorKey, floorIdx) => {
            const floorRooms = floorMap.get(floorKey);
            const collapseId = `floor-s-collapse-${floorIdx}`;
            const headingId  = `floor-s-heading-${floorIdx}`;
            const isFirst    = floorIdx === 0;

            const totalRooms     = floorRooms.length;
            const availableCount = floorRooms.filter(r => r.status === 'AVAILABLE').length;
            const rentedCount    = floorRooms.filter(r => RENTED_STATUSES.includes(r.status)).length;
            const cleaningCount  = floorRooms.filter(r => r.status === 'CLEANING').length;
            const maintCount     = floorRooms.filter(r => r.status === 'MAINTENANCE').length;
            const reservedCount  = floorRooms.filter(r => r.status === 'RESERVED').length;

            html += `
            <div class="accordion-item border-0 border-bottom">
                <h2 class="accordion-header" id="${headingId}">
                    <button class="accordion-button ${isFirst ? '' : 'collapsed'} fw-semibold py-3 px-4"
                            type="button"
                            data-bs-toggle="collapse"
                            data-bs-target="#${collapseId}"
                            aria-expanded="${isFirst}"
                            aria-controls="${collapseId}"
                            style="background: #f8f9ff;">
                        <i class="fa-solid fa-layer-group me-2 text-primary"></i>
                        Tầng ${floorKey}
                        <span class="ms-3 d-flex gap-2 align-items-center flex-wrap">
                            <span class="badge bg-secondary" title="Tổng số phòng">${totalRooms} phòng</span>
                            ${availableCount ? `<span class="badge bg-success">${availableCount} trống</span>` : ''}
                            ${rentedCount    ? `<span class="badge bg-danger">${rentedCount} đang thuê</span>` : ''}
                            ${reservedCount  ? `<span class="badge bg-warning text-dark">${reservedCount} đặt trước</span>` : ''}
                            ${cleaningCount  ? `<span class="badge bg-info text-dark">${cleaningCount} cần dọn</span>` : ''}
                            ${maintCount     ? `<span class="badge" style="background-color:#fd7e14;">${maintCount} sửa chữa</span>` : ''}
                        </span>
                    </button>
                </h2>
                <div id="${collapseId}" class="accordion-collapse collapse ${isFirst ? 'show' : ''}"
                     aria-labelledby="${headingId}" data-bs-parent="#${accordionId}">
                    <div class="accordion-body p-0">
                        <table class="table table-hover mb-0 align-middle">
                            <thead class="table-light">
                                <tr>
                                    <th>Số phòng</th>
                                    <th>Tầng</th>
                                    <th>Trạng thái</th>
                                    <th>Ghi chú</th>
                                    <th class="text-end">Thao tác</th>
                                </tr>
                            </thead>
                            <tbody>`;

            floorRooms.forEach(item => {
                const canUpdate   = item.status === 'CLEANING';
                const isRented    = RENTED_STATUSES.includes(item.status);
                const isBlocked   = item.status === 'MAINTENANCE' || isRented || item.status === 'AVAILABLE' || item.status === 'RESERVED';

                let btnTitle = 'Đánh dấu phòng đã dọn xong';
                if (item.status === 'MAINTENANCE') btnTitle = 'Phòng đang sửa chữa, không thể cập nhật';
                else if (isRented) btnTitle = 'Phòng đang được thuê, không thể cập nhật';
                else if (item.status === 'AVAILABLE') btnTitle = 'Phòng đã ở trạng thái trống';
                else if (item.status === 'RESERVED') btnTitle = 'Phòng đã được đặt trước';

                html += `
                <tr>
                    <td class="fw-bold text-dark">${item.room_number}</td>
                    <td>Tầng ${item.floor || '-'}</td>
                    <td>${getStatusBadge(item.status)}</td>
                    <td class="text-muted">${item.notes || ''}</td>
                    <td class="text-end">
                        <button class="btn btn-sm ${canUpdate ? 'btn-success' : 'btn-outline-secondary'}"
                                ${canUpdate ? `onclick="RoomDetailStaffManager.clickUpdateStatus('${item.id}')"` : 'disabled'}
                                title="${btnTitle}">
                            <i class="fa-solid ${canUpdate ? 'fa-broom' : 'fa-lock'}"></i>
                            ${canUpdate ? ' Hoàn thành dọn' : ''}
                        </button>
                    </td>
                </tr>`;
            });

            html += `       </tbody>
                        </table>
                    </div>
                </div>
            </div>`;
        });

        html += '</div></td></tr>';
        tbody.innerHTML = html;
    },

    // ============================================================
    // CẬP NHẬT TRẠNG THÁI (CLEANING → AVAILABLE)
    // ============================================================
    clickUpdateStatus(roomId) {
        const room = this.currentRooms.find(r => String(r.id) === String(roomId));
        if (!room) return;

        if (room.status !== 'CLEANING') {
            typeof showNotify === 'function' && showNotify('Chỉ có thể cập nhật phòng đang ở trạng thái "Cần dọn dẹp".', 'error');
            return;
        }

        const idInput = document.getElementById('rdId-S');
        const numInput = document.getElementById('rdRoomNumber-S');
        const curStatusInput = document.getElementById('rdCurrentStatus-S');

        if (idInput) idInput.value = room.id;
        if (numInput) numInput.value = room.room_number;
        if (curStatusInput) curStatusInput.value = 'Cần dọn dẹp';

        bootstrap.Modal.getOrCreateInstance(document.getElementById('roomDetailModal-S')).show();
    },

    async saveStatus() {
        const id = document.getElementById('rdId-S')?.value;
        if (!id) return;

        const btn = document.getElementById('btnSaveRoomDetail-S');
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-1"></i> Đang lưu...';
        }

        try {
            const res = await fetch(`${this.apiDetailUrl}/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: 'AVAILABLE' })
            });

            if (res.ok) {
                bootstrap.Modal.getInstance(document.getElementById('roomDetailModal-S'))?.hide();
                typeof showNotify === 'function' && showNotify('Cập nhật trạng thái phòng thành công!');
                this.loadRoomsByType();
            } else {
                const err = await res.json();
                typeof showNotify === 'function' && showNotify(err.error || 'Lỗi cập nhật trạng thái.', 'error');
            }
        } catch (e) {
            typeof showNotify === 'function' && showNotify('Lỗi kết nối server.', 'error');
        } finally {
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = '<i class="fa-solid fa-check me-1"></i> Xác nhận hoàn thành dọn phòng';
            }
        }
    }
};

window.RoomDetailStaffManager = RoomDetailStaffManager;

// Gắn sự kiện menu khi trang load
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.nav-action[data-action="room-details"]').forEach(el => {
        el.addEventListener('click', e => {
            e.preventDefault();
            RoomDetailStaffManager.init();
            // Cập nhật tiêu đề trang
            const pageTitle = document.querySelector('.page-title');
            if (pageTitle) pageTitle.textContent = 'Quản lý chi tiết phòng';
        });
    });

    document.querySelectorAll('.nav-action[data-action="room-types"]').forEach(el => {
        el.addEventListener('click', e => {
            e.preventDefault();
            // Nhân viên không có chức năng quản lý loại phòng (read-only qua room-details)
        });
    });
});
