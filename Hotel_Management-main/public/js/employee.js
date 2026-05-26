const EmployeeManager = {
    apiBaseUrl: '/api/employees',
    isInitialized: false,

    init() {
        document.querySelectorAll('.dashboard-module').forEach(m => m.style.display = 'none');
        document.getElementById('employee-management-module').style.display = 'block';

        if (!this.isInitialized) {
            // Sự kiện các nút
            document.getElementById('btnAddEmployee').addEventListener('click', () => this.showModal());
            document.getElementById('btnSaveEmployee').addEventListener('click', () => this.saveData());
            document.getElementById('btnConfirmDeleteEmp').addEventListener('click', () => {
                const id = document.getElementById('deleteEmpId').value;
                this.executeDelete(id);
            });

            // SỰ KIỆN TÌM KIẾM (Live Search)
            document.getElementById('searchEmployee').addEventListener('input', (e) => {
                this.handleSearch(e.target.value);
            });

            // Sự kiện thay đổi Role để ẩn hiện chọn loại phòng
            const roleSelect = document.getElementById('empRole');
            if (roleSelect) {
                roleSelect.addEventListener('change', (e) => {
                    document.getElementById('empRoomTypesGroup').style.display = e.target.value === 'STAFF' ? 'block' : 'none';
                });
            }

            this.isInitialized = true;
        }

        this.loadRoomTypes();
        this.loadData();
    },

    async loadRoomTypes() {
        try {
            const res = await fetch('/api/room-types');
            const json = await res.json();
            window.allAdminRoomTypes = json.data || [];
            
            const container = document.getElementById('empRoomTypeCheckboxes');
            if (!container) return;
            
            if (window.allAdminRoomTypes.length === 0) {
                container.innerHTML = '<div class="col-12 text-muted small fst-italic">Chưa có loại phòng nào trên hệ thống.</div>';
                return;
            }
            
            container.innerHTML = window.allAdminRoomTypes.map(rt => `
                <div class="col-md-6">
                    <div class="form-check">
                        <input class="form-check-input rt-checkbox" type="checkbox" value="${rt.id}" id="rt_chk_${rt.id}">
                        <label class="form-check-label" for="rt_chk_${rt.id}">${rt.name}</label>
                    </div>
                </div>
            `).join('');
        } catch (e) {
            console.error('Lỗi load danh sách loại phòng', e);
        }
    },

    async loadData() {
        try {
            const res = await fetch(this.apiBaseUrl);
            const json = await res.json();

            // Lưu giữ toàn bộ mảng gốc vào biến toàn cục để tìm kiếm
            window.allEmployees = json.data;

            // Reset ô tìm kiếm mỗi khi load lại dữ liệu
            document.getElementById('searchEmployee').value = '';

            this.renderTable(window.allEmployees);
        } catch (err) {
            document.getElementById('employeeTableBody').innerHTML = `<tr><td colspan="5" class="text-center text-danger">Lỗi tải dữ liệu!</td></tr>`;
        }
    },

    // Hàm xử lý tìm kiếm
    handleSearch(keyword) {
        const lowerKeyword = keyword.toLowerCase().trim();

        // Nếu xóa trắng ô tìm kiếm thì hiện lại toàn bộ
        if (!lowerKeyword) {
            this.renderTable(window.allEmployees);
            return;
        }

        // Lọc dữ liệu theo username, full_name hoặc email
        const filteredData = window.allEmployees.filter(item => {
            const username = (item.username || '').toLowerCase();
            const fullName = (item.full_name || '').toLowerCase();
            const email = (item.email || '').toLowerCase();

            return username.includes(lowerKeyword) ||
                fullName.includes(lowerKeyword) ||
                email.includes(lowerKeyword);
        });

        // Vẽ lại bảng với dữ liệu đã lọc
        this.renderTable(filteredData);
    },

    renderTable(data) {
        const tbody = document.getElementById('employeeTableBody');
        if (!data || data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="text-center text-muted">Không tìm thấy nhân viên nào.</td></tr>';
            return;
        }

        tbody.innerHTML = data.map((item) => {
            const roleBadge = item.role === 'MANAGER' ? '<span class="badge bg-primary">Quản lý</span>' : '<span class="badge bg-info text-dark">Nhân viên</span>';
            return `
            <tr>
                <td class="fw-bold">${item.username}</td>
                <td>${item.full_name}</td>
                <td>${roleBadge}</td>
                <td>${item.email || '<span class="text-muted">Trống</span>'}</td>
                <td class="text-end">
                    <button class="btn btn-sm btn-outline-warning" onclick="EmployeeManager.clickEdit('${item.user_id}')"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn btn-sm btn-outline-danger" onclick="EmployeeManager.clickDelete('${item.user_id}')"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `}).join('');
    },

    clickEdit(id) {
        // Tìm nhân viên trong mảng gốc bằng ID
        const item = window.allEmployees.find(emp => emp.user_id === id);
        if (item) {
            this.showModal(item.user_id, item.username, item.full_name, item.role, item.email, item.assigned_room_types);
        }
    },

    clickDelete(id) {
        document.getElementById('deleteEmpId').value = id;
        bootstrap.Modal.getOrCreateInstance(document.getElementById('deleteEmployeeModal')).show();
    },

    showModal(id = '', username = '', full_name = '', role = 'STAFF', email = '', assigned_room_types = []) {
        document.getElementById('empId').value = id;
        document.getElementById('empUsername').value = username;
        document.getElementById('empFullName').value = full_name;
        document.getElementById('empRole').value = role;
        document.getElementById('empEmail').value = email || '';

        // Nếu là sửa, khóa ô username và ẩn ô password
        const isEdit = id !== '';
        document.getElementById('empUsername').disabled = isEdit;
        document.getElementById('empPasswordGroup').style.display = isEdit ? 'none' : 'block';
        
        // Ẩn/Hiện phần Loại phòng
        document.getElementById('empRoomTypesGroup').style.display = role === 'STAFF' ? 'block' : 'none';
        
        // Cập nhật check/uncheck cho loại phòng
        document.querySelectorAll('.rt-checkbox').forEach(chk => {
            chk.checked = assigned_room_types.includes(chk.value);
        });

        document.getElementById('employeeModalLabel').textContent = isEdit ? 'Cập nhật nhân viên' : 'Thêm nhân viên mới';
        bootstrap.Modal.getOrCreateInstance(document.getElementById('employeeModal')).show();
    },

    async saveData() {
        const id = document.getElementById('empId').value;
        const payload = {
            username: document.getElementById('empUsername').value,
            full_name: document.getElementById('empFullName').value,
            role: document.getElementById('empRole').value,
            email: document.getElementById('empEmail').value
        };
        
        if (payload.role === 'STAFF') {
            payload.assigned_room_types = Array.from(document.querySelectorAll('.rt-checkbox:checked')).map(chk => chk.value);
        } else {
            payload.assigned_room_types = [];
        }

        if (!id) payload.password = document.getElementById('empPassword').value;

        const method = id ? 'PUT' : 'POST';
        const url = id ? `${this.apiBaseUrl}/${id}` : this.apiBaseUrl;

        try {
            const res = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                bootstrap.Modal.getInstance(document.getElementById('employeeModal')).hide();
                showNotify(id ? 'Cập nhật nhân viên thành công!' : 'Thêm nhân viên thành công!');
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
                bootstrap.Modal.getInstance(document.getElementById('deleteEmployeeModal')).hide();
                showNotify('Xóa nhân viên thành công!');
                this.loadData();
            } else showNotify('Lỗi khi xóa!', 'error');
        } catch (e) { showNotify('Lỗi kết nối!', 'error'); }
    }
};

window.EmployeeManager = EmployeeManager;