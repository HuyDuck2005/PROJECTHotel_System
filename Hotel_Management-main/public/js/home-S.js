/**
 * home-S.js — Script dành cho màn hình nhân viên (STAFF)
 * Xử lý: sidebar toggle, submenu, logout modal
 */
document.addEventListener('DOMContentLoaded', () => {

    // --- Toggle sidebar (mobile / tablet) ---
    const btnToggle = document.getElementById('btnToggleSidebar');
    const sidebar   = document.querySelector('.sidebar-left');

    const overlay = document.createElement('div');
    overlay.classList.add('sidebar-overlay');
    document.body.appendChild(overlay);

    function openSidebar()  { sidebar.classList.add('open'); overlay.classList.add('active'); document.body.style.overflow = 'hidden'; }
    function closeSidebar() { sidebar.classList.remove('open'); overlay.classList.remove('active'); document.body.style.overflow = ''; }

    if (btnToggle) btnToggle.addEventListener('click', () => {
        sidebar.classList.contains('open') ? closeSidebar() : openSidebar();
    });
    overlay.addEventListener('click', closeSidebar);
    window.addEventListener('resize', () => { if (window.innerWidth >= 1024) closeSidebar(); });

    // --- Toggle submenu sidebar ---
    document.querySelectorAll('.submenu-toggle').forEach(toggle => {
        toggle.addEventListener('click', e => {
            e.preventDefault();
            const parentItem = toggle.closest('.nav-item');
            const isOpen = parentItem.classList.contains('open');
            document.querySelectorAll('.submenu-toggle').forEach(t => {
                const p = t.closest('.nav-item');
                if (p !== parentItem) p.classList.remove('open');
            });
            parentItem.classList.toggle('open', !isOpen);
        });
    });

    // --- Nav actions ---
    const pageTitle = document.querySelector('.page-title');

    document.querySelectorAll('.nav-action[data-action]').forEach(link => {
        link.addEventListener('click', e => {
            e.preventDefault();
            const action = link.dataset.action;

            // Highlight
            document.querySelectorAll('.nav-action').forEach(l => l.classList.remove('active'));
            link.classList.add('active');

            if (action === 'room-details') {
                if (pageTitle) pageTitle.textContent = 'Quản lý chi tiết phòng';
                RoomDetailStaffManager.init();
            }
        });
    });

    // --- Logout modal ---
    const btnLogout = document.querySelector('a[href="/auth/logout"]');
    if (btnLogout) {
        const modalHTML = `
            <div class="logout-modal-backdrop" id="logoutModalBackdrop">
                <div class="logout-modal">
                    <div class="modal-icon"><i class="fa-solid fa-right-from-bracket"></i></div>
                    <h3>Xác nhận đăng xuất</h3>
                    <p>Bạn có chắc chắn muốn đăng xuất<br>khỏi hệ thống không?</p>
                    <div class="logout-modal-actions">
                        <button class="btn-cancel-logout" id="btnCancelLogout">Hủy</button>
                        <button class="btn-confirm-logout" id="btnConfirmLogout">Đăng xuất</button>
                    </div>
                </div>
            </div>`;
        document.body.insertAdjacentHTML('beforeend', modalHTML);

        const backdrop  = document.getElementById('logoutModalBackdrop');
        const btnCancel  = document.getElementById('btnCancelLogout');
        const btnConfirm = document.getElementById('btnConfirmLogout');

        btnLogout.addEventListener('click', e => { e.preventDefault(); backdrop.classList.add('active'); });
        btnCancel.addEventListener('click', () => backdrop.classList.remove('active'));
        backdrop.addEventListener('click', e => { if (e.target === backdrop) backdrop.classList.remove('active'); });
        btnConfirm.addEventListener('click', () => { window.location.href = '/auth/logout'; });
    }

    // --- Tự động khởi tạo module khi vào trang ---
    RoomDetailStaffManager.init();

    // Highlight menu item đang active
    document.querySelector('.nav-action[data-action="room-details"]')?.classList.add('active');
});
