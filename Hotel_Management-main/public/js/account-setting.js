const AccountSettingManager = {
    apiUrl: '/api/account-setting',
    isInitialized: false,
    cacheData: { profile: null, system: null },

    init() {
        document.querySelectorAll('.dashboard-module').forEach(m => m.style.display = 'none');
        document.getElementById('account-setting-module').style.display = 'block';

        if (!this.isInitialized) {
            document.getElementById('btnSavePersonal').addEventListener('click', () => this.savePersonal());
            document.getElementById('btnSaveSystem').addEventListener('click', () => this.saveSystem());

            // Preview Avatar
            document.getElementById('accAvatarUpload').addEventListener('change', (e) => this.previewImage(e, 'accAvatarPreview'));
            // Preview Logo
            document.getElementById('ssLogoUpload').addEventListener('change', (e) => this.previewImage(e, 'ssLogoPreview'));

            // Toggle xem mật khẩu (view mode: ••••••••)
            document.getElementById('btnToggleViewPass').addEventListener('click', () => {
                const span = document.getElementById('v-password');
                const icon = document.getElementById('iconViewPass');
                if (span.dataset.hidden === 'true') {
                    span.textContent = this.cacheData.profile?.password || '';
                    span.dataset.hidden = 'false';
                    icon.className = 'fa-solid fa-eye-slash';
                } else {
                    span.textContent = '••••••••';
                    span.dataset.hidden = 'true';
                    icon.className = 'fa-solid fa-eye';
                }
            });

            // Toggle hiện/ẩn mật khẩu (edit mode: input)
            document.getElementById('btnToggleEditPass').addEventListener('click', () => {
                const input = document.getElementById('i-password');
                const icon = document.getElementById('iconEditPass');
                if (input.type === 'password') {
                    input.type = 'text';
                    icon.className = 'fa-solid fa-eye-slash';
                } else {
                    input.type = 'password';
                    icon.className = 'fa-solid fa-eye';
                }
            });

            this.isInitialized = true;
        }
        this.loadData();
    },

    toggleEdit(type, isEdit) {
        if (type === 'personal') {
            document.querySelectorAll('.acc-view-mode').forEach(el => el.classList.toggle('d-none', isEdit));
            document.querySelectorAll('#content-personal .view-data').forEach(el => el.classList.toggle('d-none', isEdit));
            document.querySelectorAll('.acc-edit-mode').forEach(el => el.classList.toggle('d-none', !isEdit));
            document.querySelectorAll('#content-personal .edit-data').forEach(el => el.classList.toggle('d-none', !isEdit));
        } else {
            document.querySelectorAll('.sys-view-mode').forEach(el => el.classList.toggle('d-none', isEdit));
            document.querySelectorAll('.sys-edit-mode').forEach(el => el.classList.toggle('d-none', !isEdit));
        }
    },

    previewImage(e, previewId) {
        if (e.target.files[0]) {
            const reader = new FileReader();
            reader.onload = (ev) => document.getElementById(previewId).src = ev.target.result;
            reader.readAsDataURL(e.target.files[0]);
        }
    },

    async loadData() {
        try {
            const res = await fetch(`${this.apiUrl}/data`);
            const { profile, system } = await res.json();
            this.cacheData = { profile, system };
            this.renderUI();
        } catch (e) {
            console.error("Lỗi tải dữ liệu cài đặt.", e);
            showNotify('Không thể tải dữ liệu cài đặt. Lỗi: ' + (e.message || e), 'error');
        }
    },

    formatDate(dateStr) {
        if (!dateStr) return '---';
        const d = new Date(dateStr);
        if (isNaN(d)) return '---';
        return d.toLocaleDateString('vi-VN');
    },

    toDateInput(dateStr) {
        if (!dateStr) return '';
        return new Date(dateStr).toISOString().split('T')[0];
    },

    renderUI() {
        const p = this.cacheData.profile || {};
        const s = this.cacheData.system || {};

        const val = (v) => v || '---';
        const roleLabel = { admin: 'Quản lý (Admin)', manager: 'Quản lý', staff: 'Nhân viên', receptionist: 'Lễ tân' };

        // ===== PROFILE =====
        document.getElementById('accAvatarPreview').src = p.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(p.full_name || 'U')}&background=0D6EFD&color=fff`;
        document.getElementById('accDisplayName').innerText = val(p.full_name);
        document.getElementById('accDisplayEmail').innerText = val(p.email);
        document.getElementById('accDisplayRole').innerText = roleLabel[p.role] || val(p.role);

        // View
        document.getElementById('v-full-name').innerText = val(p.full_name);
        document.getElementById('v-username').innerText = val(p.username);
        // Mật khẩu: hiện luôn dạng ẩn, đặt data-hidden=true
        const passSpan = document.getElementById('v-password');
        passSpan.textContent = '••••••••';
        passSpan.dataset.hidden = 'true';
        document.getElementById('iconViewPass').className = 'fa-solid fa-eye';
        // Xóa input mật khẩu edit mọi lần renderUI
        document.getElementById('i-password').value = '';
        document.getElementById('i-password').type = 'password';
        document.getElementById('iconEditPass').className = 'fa-solid fa-eye';
        document.getElementById('v-email').innerText = val(p.email);
        document.getElementById('v-phone').innerText = val(p.phone_number);
        document.getElementById('v-dob').innerText = this.formatDate(p.date_of_birth);
        document.getElementById('v-gender').innerText = p.gender === 'NAM' ? 'Nam' : p.gender === 'NU' ? 'Nữ' : (p.gender === 'KHAC' ? 'Khác' : val(p.gender));
        document.getElementById('v-cccd').innerText = val(p.cccd_number);
        document.getElementById('v-cccd-date').innerText = this.formatDate(p.cccd_issue_date);
        document.getElementById('v-cccd-place').innerText = val(p.cccd_issue_place);
        document.getElementById('v-address').innerText = val(p.permanent_address);

        // Edit inputs
        document.getElementById('i-full-name').value = p.full_name || '';
        document.getElementById('i-username').value = p.username || '';
        document.getElementById('i-email').value = p.email || '';
        document.getElementById('i-phone').value = p.phone_number || '';
        document.getElementById('i-dob').value = this.toDateInput(p.date_of_birth);
        document.getElementById('i-gender').value = p.gender || '';
        document.getElementById('i-cccd').value = p.cccd_number || '';
        document.getElementById('i-cccd-date').value = this.toDateInput(p.cccd_issue_date);
        document.getElementById('i-cccd-place').value = p.cccd_issue_place || '';
        document.getElementById('i-address').value = p.permanent_address || '';

        // ===== SYSTEM =====
        document.getElementById('ssLogoPreview').src = s.logo_url || '/img/no-logo.png';

        document.getElementById('v-sys-name').innerText = val(s.business_name);
        document.getElementById('v-sys-type').innerText = val(s.business_type);
        document.getElementById('v-sys-tax').innerText = val(s.tax_code);
        document.getElementById('v-sys-legal').innerText = val(s.legal_representative);
        document.getElementById('v-sys-address').innerText = val(s.business_address);
        document.getElementById('v-sys-hotline').innerText = val(s.hotline);
        document.getElementById('v-sys-email').innerText = val(s.email_contact);
        document.getElementById('v-sys-bank-name').innerText = val(s.bank_name);
        document.getElementById('v-sys-bank-acc').innerText = val(s.bank_account_number);
        document.getElementById('v-sys-bank-owner').innerText = val(s.bank_account_name);

        document.getElementById('i-sys-name').value = s.business_name || '';
        document.getElementById('i-sys-type').value = s.business_type || '';
        document.getElementById('i-sys-tax').value = s.tax_code || '';
        document.getElementById('i-sys-legal').value = s.legal_representative || '';
        document.getElementById('i-sys-address').value = s.business_address || '';
        document.getElementById('i-sys-hotline').value = s.hotline || '';
        document.getElementById('i-sys-email').value = s.email_contact || '';
        document.getElementById('i-sys-bank-name').value = s.bank_name || '';
        document.getElementById('i-sys-bank-acc').value = s.bank_account_number || '';
        document.getElementById('i-sys-bank-owner').value = s.bank_account_name || '';
    },

    async savePersonal() {
        const btnSave = document.getElementById('btnSavePersonal');
        const fileInput = document.getElementById('accAvatarUpload');

        // 1. Upload avatar mới nếu user chọn file
        let finalAvatarUrl = this.cacheData.profile?.avatar_url || '';
        if (fileInput.files.length > 0) {
            btnSave.disabled = true;
            btnSave.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i>Đang tải ảnh...';

            const formData = new FormData();
            formData.append('avatar', fileInput.files[0]);

            try {
                const uploadRes = await fetch('/api/upload/avatars', { method: 'POST', body: formData });
                const uploadData = await uploadRes.json();
                if (uploadRes.ok && uploadData.url) {
                    finalAvatarUrl = uploadData.url;
                } else {
                    btnSave.disabled = false;
                    btnSave.innerHTML = '<i class="fa-solid fa-floppy-disk me-1"></i>Lưu hồ sơ';
                    return showNotify('Lỗi tải ảnh lên!', 'error');
                }
            } catch (err) {
                btnSave.disabled = false;
                btnSave.innerHTML = '<i class="fa-solid fa-floppy-disk me-1"></i>Lưu hồ sơ';
                return showNotify('Lỗi kết nối khi tải ảnh!', 'error');
            }
        }

        // 2. Gửi toàn bộ dữ liệu lên server
        btnSave.disabled = true;
        btnSave.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i>Đang lưu...';

        const payload = {
            full_name: document.getElementById('i-full-name').value,
            username: document.getElementById('i-username').value,
            email: document.getElementById('i-email').value,
            phone_number: document.getElementById('i-phone').value,
            date_of_birth: document.getElementById('i-dob').value || null,
            gender: document.getElementById('i-gender').value,
            cccd_number: document.getElementById('i-cccd').value,
            cccd_issue_date: document.getElementById('i-cccd-date').value || null,
            cccd_issue_place: document.getElementById('i-cccd-place').value,
            permanent_address: document.getElementById('i-address').value,
            avatar_url: finalAvatarUrl,
            // Chỉ gửi password mới nếu user có nhập vào ô, nếu để trống thì DB giữ mật khẩu cũ
            password: document.getElementById('i-password').value || null
        };

        try {
            const res = await fetch(`${this.apiUrl}/personal`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const result = await res.json();
            if (res.ok) {
                this.cacheData.profile = result.data;
                this.renderUI();
                this.toggleEdit('personal', false);
                showNotify('Cập nhật hồ sơ thành công!');
            } else {
                showNotify(result.error || 'Có lỗi xảy ra!', 'error');
            }
        } catch (e) {
            showNotify('Lỗi kết nối server!', 'error');
        } finally {
            btnSave.disabled = false;
            btnSave.innerHTML = '<i class="fa-solid fa-floppy-disk me-1"></i>Lưu hồ sơ';
        }
    },

    async saveSystem() {
        const btnSave = document.getElementById('btnSaveSystem');
        const fileInput = document.getElementById('ssLogoUpload');

        // 1. Upload logo mới nếu user chọn file
        let finalLogoUrl = this.cacheData.system?.logo_url || '';
        if (fileInput.files.length > 0) {
            btnSave.disabled = true;
            btnSave.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i>Đang tải logo...';

            const formData = new FormData();
            formData.append('logo', fileInput.files[0]);

            try {
                const uploadRes = await fetch('/api/upload/logos', { method: 'POST', body: formData });
                const uploadData = await uploadRes.json();
                if (uploadRes.ok && uploadData.url) {
                    finalLogoUrl = uploadData.url;
                } else {
                    btnSave.disabled = false;
                    btnSave.innerHTML = '<i class="fa-solid fa-floppy-disk me-1"></i>Lưu hệ thống';
                    return showNotify('Lỗi tải logo lên!', 'error');
                }
            } catch (err) {
                btnSave.disabled = false;
                btnSave.innerHTML = '<i class="fa-solid fa-floppy-disk me-1"></i>Lưu hệ thống';
                return showNotify('Lỗi kết nối khi tải logo!', 'error');
            }
        }

        // 2. Gửi toàn bộ dữ liệu hệ thống lên server
        btnSave.disabled = true;
        btnSave.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i>Đang lưu...';

        const payload = {
            business_name: document.getElementById('i-sys-name').value,
            business_type: document.getElementById('i-sys-type').value,
            tax_code: document.getElementById('i-sys-tax').value,
            legal_representative: document.getElementById('i-sys-legal').value,
            business_address: document.getElementById('i-sys-address').value,
            hotline: document.getElementById('i-sys-hotline').value,
            email_contact: document.getElementById('i-sys-email').value,
            bank_name: document.getElementById('i-sys-bank-name').value,
            bank_account_number: document.getElementById('i-sys-bank-acc').value,
            bank_account_name: document.getElementById('i-sys-bank-owner').value,
            logo_url: finalLogoUrl
        };

        try {
            const res = await fetch(`${this.apiUrl}/system`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            const result = await res.json();
            if (res.ok) {
                this.cacheData.system = result.data;
                this.renderUI();
                this.toggleEdit('system', false);
                showNotify('Cập nhật hệ thống thành công!');
            } else {
                showNotify(result.error || 'Có lỗi xảy ra!', 'error');
            }
        } catch (e) {
            showNotify('Lỗi kết nối server!', 'error');
        } finally {
            btnSave.disabled = false;
            btnSave.innerHTML = '<i class="fa-solid fa-floppy-disk me-1"></i>Lưu hệ thống';
        }
    }
};

window.AccountSettingManager = AccountSettingManager;