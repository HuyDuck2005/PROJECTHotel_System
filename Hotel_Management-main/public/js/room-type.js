// public/js/room-type.js

// --- Tiện ích định dạng tiền ---
function formatPrice(value) {
    // Chỉ dùng cho input người dùng đang gõ — bỏ ký tự không phải số rồi thêm dấu chấm ngàn
    const raw = String(value).replace(/\D/g, '');
    if (!raw) return '';
    return raw.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function parsePriceInput(formatted) {
    // Bỏ dấu chấm, trả về số nguyên
    return parseInt(String(formatted).replace(/\./g, ''), 10) || 0;
}
// --------------------------------

const RoomTypeManager = {
    apiBaseUrl: '/api/room-types',
    isInitialized: false, // Tránh việc gắn sự kiện click nhiều lần

    init() {
        // 1. Ẩn tất cả các chức năng khác và hiện chức năng Quản lý loại phòng
        document.querySelectorAll('.dashboard-module').forEach(m => m.style.display = 'none');
        document.getElementById('room-types-module').style.display = 'block';

        // 2. Chỉ gắn sự kiện cho các nút bấm ở lần chạy đầu tiên
        if (!this.isInitialized) {
            document.getElementById('btnAddRoomType').addEventListener('click', () => this.showModal());
            document.getElementById('btnSaveRoomType').addEventListener('click', () => this.saveData());

            // THÊM ĐOẠN NÀY: Lắng nghe nút "Xóa luôn" trong Modal xác nhận
            document.getElementById('btnConfirmDelete').addEventListener('click', () => {
                const id = document.getElementById('deleteRoomTypeId').value;
                this.executeDelete(id);
            });

            // Gắn auto-format vào các ô nhập giá
            document.querySelectorAll('.price-input').forEach(input => {
                input.addEventListener('input', function () {
                    const start = this.selectionStart;
                    const lengthBefore = this.value.length;
                    this.value = formatPrice(this.value);
                    // Giữ con trỏ ở đúng vị trí sau khi format
                    const lengthAfter = this.value.length;
                    this.setSelectionRange(start + (lengthAfter - lengthBefore), start + (lengthAfter - lengthBefore));
                });
                // Chặn nhập ký tự không phải số
                input.addEventListener('keypress', function (e) {
                    if (!/[0-9]/.test(e.key)) e.preventDefault();
                });
            });

            this.isInitialized = true;
        }

        // 3. Nạp dữ liệu vào bảng
        this.loadData();
    },

    async loadData() {
        try {
            const res = await fetch(this.apiBaseUrl);
            const json = await res.json();
            this.renderTable(json.data);
        } catch (err) {
            console.error('Lỗi tải dữ liệu', err);
            document.getElementById('roomTypeTableBody').innerHTML = `<tr><td colspan="5" class="text-center text-danger">Lỗi tải dữ liệu!</td></tr>`;
        }
    },

    renderTable(data) {
        const tbody = document.getElementById('roomTypeTableBody');
        if (!data || data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Chưa có dữ liệu loại phòng.</td></tr>';
            return;
        }

        window.currentRoomTypes = data;

        tbody.innerHTML = data.map((item, index) => `
            <tr>
                <td class="fw-bold text-dark text-name">${item.name}</td>
                <td class="text-price-day">${Number(item.daily_price).toLocaleString('vi-VN')} vnđ</td>
                <td class="text-price-hour">${Number(item.hourly_price).toLocaleString('vi-VN')} vnđ</td>
                <td class="text-muted">${item.description || ''}</td>
                <td class="text-end">
                    <button class="btn btn-sm btn-outline-warning" onclick="RoomTypeManager.clickEdit(${index})" title="Sửa">
                        <i class="fa-solid fa-pen"></i> </button>
                    <button class="btn btn-sm btn-outline-danger ms-1" onclick="RoomTypeManager.clickDelete(${index})" title="Xóa">
                        <i class="fa-solid fa-trash"></i> </button>
                </td>
            </tr>
        `).join('');
    },

    // Hàm trung gian mở form Sửa
    clickEdit(index) {
        const item = window.currentRoomTypes[index];
        this.showModal(item.id, item.name, item.daily_price, item.hourly_price, item.description || '');
    },

    // Hàm trung gian gọi lệnh Xóa
    clickDelete(index) {
        const item = window.currentRoomTypes[index];

        // Lưu ID của phòng vào ô ẩn bên trong Modal Xóa
        document.getElementById('deleteRoomTypeId').value = item.id;

        // Gọi Modal Xóa hiển thị ra giữa màn hình
        const deleteModal = bootstrap.Modal.getOrCreateInstance(document.getElementById('deleteConfirmModal'));
        deleteModal.show();
    },


    showModal(id = '', name = '', daily = '', hourly = '', desc = '') {
        // Chuyển giá từ DB (ví dụ "200000.00") thành số nguyên sạch trước khi format
        // parseFloat("200000.00") = 200000.0 → Math.trunc = 200000 (số nguyên)
        const dailyInt  = (daily  !== '' && daily  !== null && daily  !== undefined) ? Math.trunc(parseFloat(daily))  : '';
        const hourlyInt = (hourly !== '' && hourly !== null && hourly !== undefined) ? Math.trunc(parseFloat(hourly)) : '';

        // Đổ dữ liệu vào các ô input
        document.getElementById('rtId').value = id;
        document.getElementById('rtName').value = name;
        document.getElementById('rtDailyPrice').value  = dailyInt  ? String(dailyInt).replace(/\B(?=(\d{3})+(?!\d))/g, '.')  : '';
        document.getElementById('rtHourlyPrice').value = hourlyInt ? String(hourlyInt).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : '';
        document.getElementById('rtDescription').value = desc;

        // Đổi tiêu đề form tùy theo trạng thái là Thêm mới hay Cập nhật
        document.getElementById('roomTypeModalLabel').textContent = id ? 'Cập nhật loại phòng' : 'Thêm loại phòng mới';

        // Gọi Modal của Bootstrap hiển thị lên (Dùng getOrCreateInstance để tránh lỗi)
        const modalElement = document.getElementById('roomTypeModal');
        const modal = bootstrap.Modal.getOrCreateInstance(modalElement);
        modal.show();
    },

    async saveData() {
        const id = document.getElementById('rtId').value;
        const name = document.getElementById('rtName').value.trim();
        const rawDaily = document.getElementById('rtDailyPrice').value.trim();
        const rawHourly = document.getElementById('rtHourlyPrice').value.trim();

        // 1. Kiểm tra rỗng trên giao diện
        if (!name) {
            showNotify('Vui lòng nhập tên loại phòng!', 'error');
            return;
        }
        if (!rawDaily || !rawHourly) {
            showNotify('Giá theo ngày và giá theo giờ không được để trống!', 'error');
            return;
        }

        // 2. Ép kiểu và kiểm tra giá trị > 0
        const daily_price = parsePriceInput(rawDaily);
        const hourly_price = parsePriceInput(rawHourly);

        if (daily_price <= 0 || hourly_price <= 0) {
            showNotify('Giá tiền phòng phải lớn hơn 0!', 'error');
            return;
        }

        // 3. Đóng gói payload gửi lên server
        const payload = {
            name: name,
            daily_price: daily_price,
            hourly_price: hourly_price,
            description: document.getElementById('rtDescription').value.trim()
        };

        const method = id ? 'PUT' : 'POST';
        const url = id ? `${this.apiBaseUrl}/${id}` : this.apiBaseUrl;

        try {
            const res = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                const modalElement = document.getElementById('roomTypeModal');
                const modalInstance = bootstrap.Modal.getInstance(modalElement);
                if (modalInstance) { modalInstance.hide(); }
                showNotify(id ? 'Cập nhật loại phòng thành công!' : 'Thêm loại phòng thành công!');
                this.loadData();
            } else {
                const err = await res.json();
                showNotify(err.error || 'Có lỗi xảy ra!', 'error');
            }
        } catch (e) {
            console.error(e);
            showNotify('Lỗi kết nối server!', 'error');
        }
    },

    async executeDelete(id) {
        try {
            const res = await fetch(`${this.apiBaseUrl}/${id}`, { method: 'DELETE' });
            if (res.ok) {
                const modalElement = document.getElementById('deleteConfirmModal');
                const modalInstance = bootstrap.Modal.getInstance(modalElement);
                if (modalInstance) { modalInstance.hide(); }
                showNotify('Xóa loại phòng thành công!');
                this.loadData();
            } else {
                // SỬA Ở ĐÂY: Đọc cục JSON server trả về để lấy câu lỗi chi tiết
                const err = await res.json();
                showNotify(err.error || 'Lỗi khi xóa dữ liệu!', 'error');
            }
        } catch (e) {
            console.error(e);
            showNotify('Lỗi kết nối server!', 'error');
        }
    }
};

window.RoomTypeManager = RoomTypeManager;