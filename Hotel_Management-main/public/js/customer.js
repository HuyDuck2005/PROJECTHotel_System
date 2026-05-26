const CustomerManager = {
    apiBaseUrl: '/api/customers',
    isInitialized: false,

    init() {
        document.querySelectorAll('.dashboard-module').forEach(m => m.style.display = 'none');
        document.getElementById('customer-management-module').style.display = 'block';

        if (!this.isInitialized) {
            document.getElementById('btnAddCustomer').addEventListener('click', () => this.showModal());
            document.getElementById('btnSaveCustomer').addEventListener('click', () => this.saveData());
            document.getElementById('btnConfirmDeleteCust').addEventListener('click', () => {
                this.executeDelete(document.getElementById('deleteCustId').value);
            });

            // Live Search
            document.getElementById('searchCustomer').addEventListener('input', (e) => {
                this.handleSearch(e.target.value);
            });

            this.isInitialized = true;
        }
        this.loadData();
    },

    async loadData() {
        try {
            const res = await fetch(this.apiBaseUrl);
            const json = await res.json();
            window.allCustomers = json.data;
            document.getElementById('searchCustomer').value = '';
            this.renderTable(window.allCustomers);
        } catch (err) {
            document.getElementById('customerTableBody').innerHTML = `<tr><td colspan="4" class="text-center text-danger">Lỗi tải dữ liệu!</td></tr>`;
        }
    },

    handleSearch(keyword) {
        const lowerKeyword = keyword.toLowerCase().trim();
        if (!lowerKeyword) {
            this.renderTable(window.allCustomers);
            return;
        }
        const filteredData = window.allCustomers.filter(item => {
            const name = (item.full_name || '').toLowerCase();
            const phone = (item.phone_number || '').toLowerCase();
            const email = (item.email || '').toLowerCase();
            return name.includes(lowerKeyword) || phone.includes(lowerKeyword) || email.includes(lowerKeyword);
        });
        this.renderTable(filteredData);
    },

    renderTable(data) {
        const tbody = document.getElementById('customerTableBody');
        if (!data || data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">Không tìm thấy khách hàng nào.</td></tr>';
            return;
        }
        tbody.innerHTML = data.map((item) => `
            <tr>
                <td class="fw-bold">${item.full_name}</td>
                <td>${item.phone_number || '<span class="text-muted">Trống</span>'}</td>
                <td>${item.email || '<span class="text-muted">Trống</span>'}</td>
                <td class="text-end">
                    <button class="btn btn-sm btn-outline-warning" onclick="CustomerManager.clickEdit('${item.customer_id}')"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn btn-sm btn-outline-danger" onclick="CustomerManager.clickDelete('${item.customer_id}')"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `).join('');
    },

    clickEdit(id) {
        const item = window.allCustomers.find(c => c.customer_id === id);
        if (item) {
            // Xử lý hiển thị ngày sinh (cắt lấy phần YYYY-MM-DD nếu có)
            let dob = '';
            if (item.date_of_birth) dob = new Date(item.date_of_birth).toISOString().split('T')[0];

            this.showModal(item.customer_id, item.username, item.full_name, item.phone_number, item.email, dob, item.address);
        }
    },

    clickDelete(id) {
        document.getElementById('deleteCustId').value = id;
        bootstrap.Modal.getOrCreateInstance(document.getElementById('deleteCustomerModal')).show();
    },

    showModal(id = '', username = '', full_name = '', phone = '', email = '', dob = '', address = '') {
        document.getElementById('custId').value = id;
        document.getElementById('custUsername').value = username;
        document.getElementById('custFullName').value = full_name;
        document.getElementById('custPhone').value = phone || '';
        document.getElementById('custEmail').value = email || '';
        document.getElementById('custDob').value = dob || '';
        document.getElementById('custAddress').value = address || '';

        const isEdit = id !== '';
        // Ẩn nhóm mật khẩu khi ở chế độ chỉnh sửa
        document.getElementById('custPasswordGroup').style.display = isEdit ? 'none' : 'block';

        document.getElementById('customerModalLabel').textContent = isEdit ? 'Cập nhật khách hàng' : 'Thêm khách hàng mới';
        bootstrap.Modal.getOrCreateInstance(document.getElementById('customerModal')).show();
    },

    async saveData() {
        const id = document.getElementById('custId').value;
        const payload = {
            username: document.getElementById('custUsername').value,
            full_name: document.getElementById('custFullName').value,
            phone_number: document.getElementById('custPhone').value,
            email: document.getElementById('custEmail').value,
            date_of_birth: document.getElementById('custDob').value || null,
            address: document.getElementById('custAddress').value
        };

        if (!id) payload.password = document.getElementById('custPassword').value;

        const method = id ? 'PUT' : 'POST';
        const url = id ? `${this.apiBaseUrl}/${id}` : this.apiBaseUrl;

        try {
            const res = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                bootstrap.Modal.getInstance(document.getElementById('customerModal')).hide();
                showNotify(id ? 'Cập nhật khách hàng thành công!' : 'Thêm khách hàng thành công!');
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
                bootstrap.Modal.getInstance(document.getElementById('deleteCustomerModal')).hide();
                showNotify('Xóa khách hàng thành công!');
                this.loadData();
            } else showNotify('Lỗi khi xóa!', 'error');
        } catch (e) { showNotify('Lỗi kết nối!', 'error'); }
    }
};

window.CustomerManager = CustomerManager;