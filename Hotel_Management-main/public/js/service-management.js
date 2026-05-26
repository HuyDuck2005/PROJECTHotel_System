// --- Tiện ích định dạng tiền ---
function formatPrice(value) {
    const raw = String(value).replace(/\D/g, '');
    if (!raw) return '';
    return raw.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function parsePriceInput(formatted) {
    return parseInt(String(formatted).replace(/\./g, ''), 10) || 0;
}
// --------------------------------

const ServiceManager = {
    apiBaseUrl: '/api/services',
    isInitialized: false,
    currentCategory: 'FB', // Mặc định mở Tab Đồ ăn trước

    init() {
        // Ẩn các module khác, hiện module này
        document.querySelectorAll('.dashboard-module').forEach(m => m.style.display = 'none');
        document.getElementById('service-management-module').style.display = 'block';

        if (!this.isInitialized) {
            // Sự kiện các nút chức năng
            document.getElementById('btnAddService').addEventListener('click', () => this.showModal());
            document.getElementById('btnSaveService').addEventListener('click', () => this.saveData());
            document.getElementById('btnConfirmDeleteSv').addEventListener('click', () => {
                this.executeDelete(document.getElementById('deleteSvId').value);
            });

            // Sự kiện Chuyển Tab (Lọc dữ liệu)
            document.querySelectorAll('#serviceTabs button[data-bs-toggle="tab"]').forEach(tab => {
                tab.addEventListener('shown.bs.tab', (e) => {
                    this.currentCategory = e.target.getAttribute('data-category');

                    // Đổi nhãn nút Thêm cho hợp ngữ cảnh
                    document.getElementById('addBtnLabel').textContent =
                        this.currentCategory === 'FB' ? 'Món / Thức uống' : 'Gói Giặt ủi';

                    // Xóa trắng ô tìm kiếm và vẽ lại bảng
                    document.getElementById('searchService').value = '';
                    this.renderTable(window.allServices);
                });
            });

            // Sự kiện Tìm kiếm
            document.getElementById('searchService').addEventListener('input', (e) => {
                this.handleSearch(e.target.value);
            });

            // Gắn auto-format cho ô nhập giá tiền
            document.querySelectorAll('.price-input').forEach(input => {
                input.addEventListener('input', function () {
                    const start = this.selectionStart;
                    const lengthBefore = this.value.length;
                    this.value = formatPrice(this.value);
                    const lengthAfter = this.value.length;
                    this.setSelectionRange(start + (lengthAfter - lengthBefore), start + (lengthAfter - lengthBefore));
                });
                input.addEventListener('keypress', function (e) {
                    if (!/[0-9]/.test(e.key)) e.preventDefault();
                });
            });

            this.isInitialized = true;
        }

        this.loadData();
    },

    async loadData() {
        try {
            const res = await fetch(this.apiBaseUrl);
            const json = await res.json();
            window.allServices = json.data;
            this.renderTable(window.allServices);
        } catch (err) {
            document.getElementById('serviceTableBody').innerHTML = `<tr><td colspan="5" class="text-center text-danger">Lỗi tải dữ liệu!</td></tr>`;
        }
    },

    handleSearch(keyword) {
        const lowerKeyword = keyword.toLowerCase().trim();
        this.renderTable(window.allServices, lowerKeyword);
    },

    // Hàm vẽ bảng (Tự động lọc theo Tab hiện tại và Keyword nếu có)
    renderTable(data, keyword = '') {
        const tbody = document.getElementById('serviceTableBody');

        // 1. Lọc theo Tab (FB hoặc LAUNDRY)
        let filteredData = data.filter(item => item.category === this.currentCategory);

        // 2. Lọc theo Keyword (nếu đang tìm kiếm)
        if (keyword) {
            filteredData = filteredData.filter(item => (item.name || '').toLowerCase().includes(keyword));
        }

        if (!filteredData || filteredData.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Không có dịch vụ nào trong danh mục này.</td></tr>';
            return;
        }

        tbody.innerHTML = filteredData.map((item) => {
            const statusBadge = item.is_active
                ? '<span class="badge bg-success">Đang bán</span>'
                : '<span class="badge bg-secondary">Tạm ngưng</span>';

            return `
            <tr>
                <td class="fw-bold text-dark">${item.name}</td>
                <td><span class="badge bg-light text-dark border">${item.unit}</span></td>
                <td class="text-end fw-bold text-danger">${Number(item.price).toLocaleString('vi-VN')} đ</td>
                <td class="text-center">${statusBadge}</td>
                <td class="text-end">
                    <button class="btn btn-sm btn-outline-warning" onclick="ServiceManager.clickEdit('${item.service_id}')"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn btn-sm btn-outline-danger ms-1" onclick="ServiceManager.clickDelete('${item.service_id}')"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `}).join('');
    },

    clickEdit(id) {
        const item = window.allServices.find(s => s.service_id === id);
        if (item) {
            this.showModal(item.service_id, item.category, item.name, item.unit, item.price, item.description, item.is_active);
        }
    },

    clickDelete(id) {
        document.getElementById('deleteSvId').value = id;
        bootstrap.Modal.getOrCreateInstance(document.getElementById('deleteServiceModal')).show();
    },

    showModal(id = '', category = this.currentCategory, name = '', unit = '', price = '', description = '', is_active = true) {
        document.getElementById('svId').value = id;
        document.getElementById('svCategory').value = category; // Gắn cứng theo Tab hiện tại
        document.getElementById('svName').value = name;
        document.getElementById('svUnit').value = unit;
        document.getElementById('svPrice').value = price ? formatPrice(price) : '';
        document.getElementById('svDescription').value = description || '';
        document.getElementById('svIsActive').checked = is_active;

        const titlePrefix = category === 'FB' ? 'Đồ ăn/Thức uống' : 'Dịch vụ Giặt ủi';
        document.getElementById('serviceModalLabel').textContent = id ? `Cập nhật ${titlePrefix}` : `Thêm ${titlePrefix} mới`;

        bootstrap.Modal.getOrCreateInstance(document.getElementById('serviceModal')).show();
    },

    async saveData() {
        const id = document.getElementById('svId').value;
        const payload = {
            category: document.getElementById('svCategory').value,
            name: document.getElementById('svName').value,
            unit: document.getElementById('svUnit').value,
            price: parsePriceInput(document.getElementById('svPrice').value),
            description: document.getElementById('svDescription').value,
            is_active: document.getElementById('svIsActive').checked
        };

        if (!payload.name || !payload.unit || payload.price === '') {
            return showNotify("Vui lòng nhập đầy đủ Tên, Đơn vị và Giá tiền!", 'warning');
        }

        const method = id ? 'PUT' : 'POST';
        const url = id ? `${this.apiBaseUrl}/${id}` : this.apiBaseUrl;

        try {
            const res = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                bootstrap.Modal.getInstance(document.getElementById('serviceModal')).hide();
                showNotify(id ? 'Cập nhật dịch vụ thành công!' : 'Thêm dịch vụ thành công!');
                this.loadData();
            } else {
                const err = await res.json();
                showNotify(err.error || 'Có lỗi xảy ra!', 'error');
            }
        } catch (e) { showNotify('Lỗi kết nối server!', 'error'); }
    },

    async executeDelete(id) {
        try {
            const res = await fetch(`${this.apiBaseUrl}/${id}`, { method: 'DELETE' });
            if (res.ok) {
                bootstrap.Modal.getInstance(document.getElementById('deleteServiceModal')).hide();
                showNotify('Xóa dịch vụ thành công!');
                this.loadData();
            } else showNotify('Lỗi khi xóa!', 'error');
        } catch (e) { showNotify('Lỗi kết nối!', 'error'); }
    }
};

window.ServiceManager = ServiceManager;