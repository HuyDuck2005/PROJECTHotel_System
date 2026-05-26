const CategoryManager = {
    apiBaseUrl: '/api/categories',
    isInitialized: false,

    init() {
        // Ẩn các module khác, hiện module danh mục
        document.querySelectorAll('.dashboard-module').forEach(m => m.style.display = 'none');
        document.getElementById('category-management-module').style.display = 'block';

        if (!this.isInitialized) {
            document.getElementById('btnAddCategory').addEventListener('click', () => this.showModal());
            document.getElementById('btnSaveCategory').addEventListener('click', () => this.saveData());
            document.getElementById('btnConfirmDeleteCat').addEventListener('click', () => {
                this.executeDelete(document.getElementById('deleteCatId').value);
            });

            // Live Search (Lọc theo tên danh mục)
            document.getElementById('searchCategory').addEventListener('input', (e) => {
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
            window.allCategories = json.data;
            document.getElementById('searchCategory').value = '';
            this.renderTable(window.allCategories);
        } catch (err) {
            document.getElementById('categoryTableBody').innerHTML = `<tr><td colspan="3" class="text-center text-danger">Lỗi tải dữ liệu!</td></tr>`;
        }
    },

    handleSearch(keyword) {
        const lowerKeyword = keyword.toLowerCase().trim();
        if (!lowerKeyword) {
            this.renderTable(window.allCategories);
            return;
        }
        const filteredData = window.allCategories.filter(item => {
            const name = (item.name || '').toLowerCase();
            return name.includes(lowerKeyword);
        });
        this.renderTable(filteredData);
    },

    renderTable(data) {
        const tbody = document.getElementById('categoryTableBody');
        if (!data || data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted">Chưa có danh mục nào.</td></tr>';
            return;
        }

        tbody.innerHTML = data.map((item) => `
            <tr>
                <td class="fw-bold text-dark">${item.name}</td>
                <td class="text-muted">${item.description || 'Không có mô tả'}</td>
                <td class="text-end">
                    <button class="btn btn-sm btn-outline-warning" onclick="CategoryManager.clickEdit('${item.category_id}')"><i class="fa-solid fa-pen"></i></button>
                    <button class="btn btn-sm btn-outline-danger" onclick="CategoryManager.clickDelete('${item.category_id}')"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `).join('');
    },

    clickEdit(id) {
        const item = window.allCategories.find(c => c.category_id === id);
        if (item) {
            this.showModal(item.category_id, item.name, item.description);
        }
    },

    clickDelete(id) {
        document.getElementById('deleteCatId').value = id;
        bootstrap.Modal.getOrCreateInstance(document.getElementById('deleteCategoryModal')).show();
    },

    showModal(id = '', name = '', description = '') {
        document.getElementById('catId').value = id;
        document.getElementById('catName').value = name;
        document.getElementById('catDescription').value = description || '';

        const isEdit = id !== '';
        document.getElementById('categoryModalLabel').textContent = isEdit ? 'Cập nhật danh mục' : 'Thêm danh mục mới';
        bootstrap.Modal.getOrCreateInstance(document.getElementById('categoryModal')).show();
    },

    async saveData() {
        const id = document.getElementById('catId').value;
        const payload = {
            name: document.getElementById('catName').value,
            description: document.getElementById('catDescription').value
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
                bootstrap.Modal.getInstance(document.getElementById('categoryModal')).hide();
                showNotify(id ? 'Cập nhật danh mục thành công!' : 'Thêm danh mục thành công!');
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
                bootstrap.Modal.getInstance(document.getElementById('deleteCategoryModal')).hide();
                showNotify('Xóa danh mục thành công!');
                this.loadData();
            } else showNotify('Lỗi khi xóa!', 'error');
        } catch (e) { showNotify('Lỗi kết nối!', 'error'); }
    }
};

window.CategoryManager = CategoryManager;