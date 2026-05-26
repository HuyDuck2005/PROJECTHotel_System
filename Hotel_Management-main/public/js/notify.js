// =========================================
//  showNotify() — Hàm thông báo dùng chung toàn hệ thống
//  Cách dùng:
//    showNotify('Thêm mới thành công!');              // xanh (success)
//    showNotify('Có lỗi xảy ra!', 'error');           // đỏ
//    showNotify('Vui lòng kiểm tra lại!', 'warning'); // vàng
// =========================================
function showNotify(message, type = 'success') {
    // Xóa thông báo cũ nếu còn đang hiện
    const old = document.getElementById('notifyBackdrop');
    if (old) old.remove();

    const cfg = {
        success: { icon: 'fa-circle-check', title: 'Thành công' },
        error: { icon: 'fa-circle-xmark', title: 'Có lỗi xảy ra' },
        warning: { icon: 'fa-triangle-exclamation', title: 'Cảnh báo' }
    };

    const { icon, title } = cfg[type] || cfg.success;

    const el = document.createElement('div');
    el.id = 'notifyBackdrop';
    el.className = 'notify-backdrop';
    el.innerHTML = `
        <div class="notify-box">
            <div class="notify-header ${type}">
                <i class="fa-solid ${icon}"></i>
                <span>${title}</span>
            </div>
            <div class="notify-body">${message}</div>
            <div class="notify-close-bar ${type === 'success' ? '' : type}"></div>
        </div>`;
    document.body.appendChild(el);

    // Kích hoạt animation (cần 1 frame để class active có hiệu lực)
    requestAnimationFrame(() => el.classList.add('active'));

    // Tự đóng sau 3.2 giây
    const timer = setTimeout(() => el.remove(), 3200);

    // Click backdrop để đóng sớm
    el.addEventListener('click', (e) => {
        if (e.target === el) { clearTimeout(timer); el.remove(); }
    });
}
