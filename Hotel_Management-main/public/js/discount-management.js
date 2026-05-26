function formatPrice(value) {
    const raw = String(value).replace(/\D/g, '');
    if (!raw) return '';
    return raw.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function parsePriceInput(formatted) {
    return parseInt(String(formatted).replace(/\./g, ''), 10) || 0;
}

// Chuyển đổi datetime DB sang chuẩn input type="datetime-local" (YYYY-MM-DDThh:mm)
function formatToDatetimeLocal(isoString) {
    if (!isoString) return '';
    const date = new Date(isoString);
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
    return date.toISOString().slice(0, 16);
}

const DiscountManager = {
    apiBaseUrl: '/api/discounts',
    isInitialized: false,

    init() {
        document.querySelectorAll('.dashboard-module').forEach(m => m.style.display = 'none');
        document.getElementById('discount-management-module').style.display = 'block';

        if (!this.isInitialized) {
            document.getElementById('btnAddDiscount').addEventListener('click', () => this.showModal());
            document.getElementById('btnSaveDiscount').addEventListener('click', () => this.saveData());
            document.getElementById('btnConfirmDeleteDc').addEventListener('click', () => {
                this.executeDelete(document.getElementById('deleteDcId').value);
            });

            document.getElementById('searchDiscount').addEventListener('input', (e) => {
                this.handleSearch(e.target.value);
            });

            // Gắn format tiền tệ
            document.querySelectorAll('#discountForm .price-input').forEach(input => {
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
            window.allDiscounts = json.data;
            this.renderTable(window.allDiscounts);
        } catch (err) {
            document.getElementById('discountTableBody').innerHTML = `<tr><td colspan="5" class="text-center text-danger">Lỗi tải dữ liệu!</td></tr>`;
        }
    },

    handleSearch(keyword) {
        const lowerKeyword = keyword.toLowerCase().trim();
        const filteredData = window.allDiscounts.filter(item => {
            return (item.code || '').toLowerCase().includes(lowerKeyword) ||
                (item.description || '').toLowerCase().includes(lowerKeyword);
        });
        this.renderTable(filteredData);
    },

    renderTable(data) {
        const tbody = document.getElementById('discountTableBody');
        if (!data || data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Không có mã giảm giá nào.</td></tr>';
            return;
        }

        const now = new Date();

        tbody.innerHTML = data.map((item) => {
            // Logic xét trạng thái
            let statusBadge = '';
            const endDate = new Date(item.end_date);

            if (!item.is_active) {
                statusBadge = '<span class="badge bg-secondary">Đã khóa</span>';
            } else if (endDate < now) {
                statusBadge = '<span class="badge bg-danger">Hết hạn</span>';
            } else if (item.usage_limit && item.used_count >= item.usage_limit) {
                statusBadge = '<span class="badge bg-warning text-dark">Hết lượt</span>';
            } else {
                statusBadge = '<span class="badge bg-success">Đang chạy</span>';
            }

            // Cho phép bấm trực tiếp vào dòng (Trừ cột nút Xóa)
            return `
            <tr style="cursor: pointer;" onclick="DiscountManager.clickEdit('${item.discount_id}')" class="hover-shadow-sm">
                <td class="fw-bold text-primary fs-5">${item.code}</td>
                <td class="text-muted" style="max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">
                    ${item.description || '-'}
                </td>
                <td class="text-end fw-bold text-danger">-${Number(item.discount_amount).toLocaleString('vi-VN')} đ</td>
                <td class="text-center">${statusBadge}</td>
                <td class="text-end" onclick="event.stopPropagation()">
                    <button class="btn btn-sm btn-outline-danger" onclick="DiscountManager.clickDelete('${item.discount_id}')">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </td>
            </tr>
        `}).join('');
    },

    clickEdit(id) {
        const item = window.allDiscounts.find(d => d.discount_id === id);
        if (item) {
            this.showModal(
                item.discount_id, item.code, item.description, item.discount_amount,
                item.min_order_value, item.usage_limit, item.used_count,
                item.start_date, item.end_date, item.is_active
            );
        }
    },

    clickDelete(id) {
        document.getElementById('deleteDcId').value = id;
        bootstrap.Modal.getOrCreateInstance(document.getElementById('deleteDiscountModal')).show();
    },

    showModal(id = '', code = '', desc = '', amount = '', minOrder = '0', limit = '', usedCount = 0, start = '', end = '', is_active = true) {
        document.getElementById('dcId').value = id;
        document.getElementById('dcCode').value = code;
        document.getElementById('dcDescription').value = desc || '';
        document.getElementById('dcAmount').value = amount ? formatPrice(amount) : '';
        document.getElementById('dcMinOrder').value = minOrder ? formatPrice(minOrder) : '0';
        document.getElementById('dcUsageLimit').value = limit || '';
        document.getElementById('dcStartDate').value = formatToDatetimeLocal(start);
        document.getElementById('dcEndDate').value = formatToDatetimeLocal(end);
        document.getElementById('dcIsActive').checked = is_active;

        document.getElementById('dcUsedCountText').textContent = id ? `Đã dùng: ${usedCount} lần` : 'Chưa sử dụng';

        document.getElementById('discountModalLabel').textContent = id ? 'Chi tiết Mã giảm giá' : 'Thêm Voucher mới';
        bootstrap.Modal.getOrCreateInstance(document.getElementById('discountModal')).show();
    },

    async saveData() {
        const id = document.getElementById('dcId').value;
        const payload = {
            code: document.getElementById('dcCode').value,
            description: document.getElementById('dcDescription').value,
            discount_amount: parsePriceInput(document.getElementById('dcAmount').value),
            min_order_value: parsePriceInput(document.getElementById('dcMinOrder').value),
            usage_limit: document.getElementById('dcUsageLimit').value ? parseInt(document.getElementById('dcUsageLimit').value) : null,
            start_date: document.getElementById('dcStartDate').value,
            end_date: document.getElementById('dcEndDate').value,
            is_active: document.getElementById('dcIsActive').checked
        };

        if (!payload.code || !payload.discount_amount || !payload.start_date || !payload.end_date) {
            return showNotify("Vui lòng điền đủ Mã code, Số tiền giảm và Thời hạn!", 'warning');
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
                bootstrap.Modal.getInstance(document.getElementById('discountModal')).hide();
                showNotify(id ? 'Cập nhật mã giảm giá thành công!' : 'Thêm voucher thành công!');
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
                bootstrap.Modal.getInstance(document.getElementById('deleteDiscountModal')).hide();
                showNotify('Xóa mã giảm giá thành công!');
                this.loadData();
            } else showNotify('Lỗi khi xóa!', 'error');
        } catch (e) { showNotify('Lỗi kết nối!', 'error'); }
    }
};

window.DiscountManager = DiscountManager;