const DashboardOverviewManager = {
    apiUrl: '/api/dashboard/overview',
    isInitialized: false,
    timelineDate: new Date(), // Mặc định là hôm nay
    timelineCache: null, // Lưu cache để lọc nội bộ

    init() {
        document.querySelectorAll('.dashboard-module').forEach(m => m.style.display = 'none');
        document.getElementById('dashboard-overview-module').style.display = 'block';

        if (!this.isInitialized) {
            document.getElementById('expireDaysFilter').addEventListener('change', (e) => {
                this.loadData(e.target.value);
            });
            
            // Ẩn tooltip khi di chuột ra ngoài block
            document.addEventListener('mouseover', (e) => {
                if (!e.target.closest('.tl-booking') && !e.target.closest('#tlTooltip')) {
                    const tip = document.getElementById('tlTooltip');
                    if(tip) tip.classList.remove('show');
                }
            });

            this.isInitialized = true;
        }

        this.timelineDate = new Date(); // Reset về hôm nay mỗi lần mở
        this.updateDateDisplay();
        this.loadData(document.getElementById('expireDaysFilter').value);
    },

    changeTimelineDate(step) {
        if (step === 'today') {
            this.timelineDate = new Date();
        } else {
            this.timelineDate.setDate(this.timelineDate.getDate() + step);
        }
        this.updateDateDisplay();
        this.loadData(document.getElementById('expireDaysFilter').value);
    },

    updateDateDisplay() {
        const today = new Date();
        const d = this.timelineDate;
        let isToday = (d.getDate() === today.getDate() && d.getMonth() === today.getMonth() && d.getFullYear() === today.getFullYear());
        
        let displayStr = d.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
        if (isToday) displayStr = 'Hôm nay (' + displayStr + ')';
        
        document.getElementById('tlDateDisplay').textContent = displayStr;
        
        // Cập nhật hiện thị thanh giờ hiện tại
        const timeLine = document.getElementById('tlCurrentTimeLine');
        if (timeLine) {
            if (isToday) {
                timeLine.style.display = 'block';
                this.updateCurrentTimeLine();
            } else {
                timeLine.style.display = 'none';
            }
        }
    },

    updateCurrentTimeLine() {
        const now = new Date();
        const hours = now.getHours();
        const minutes = now.getMinutes();
        const totalMinutes = hours * 60 + minutes;
        
        // 100px là chiều rộng của cột "Phòng" bên trái
        // Phần còn lại của thẻ chứa là 100% diện tích của track
        const widthPercent = (totalMinutes / (24 * 60)) * 100;
        const line = document.getElementById('tlCurrentTimeLine');
        if (line) {
            line.style.left = `calc(100px + (100% - 100px) * ${widthPercent / 100})`;
        }
    },

    async loadData(expireDays = 14) {
        try {
            const res = await fetch(`${this.apiUrl}?expireDays=${expireDays}`);
            const json = await res.json();
            const data = json.data;

            this.timelineCache = data.timelineData;
            this.populateRoomTypeFilter(this.timelineCache.rooms);
            this.renderTimeline();
            
            this.renderLowStock(data.lowStock);
            this.renderExpiring(data.expiringBatches);
        } catch (e) { console.error("Lỗi tải Dashboard:", e); }
    },

    // ===== RENDER TIMELINE =====
    populateRoomTypeFilter(rooms) {
        if (!rooms || rooms.length === 0) return;
        const select = document.getElementById('tlRoomTypeFilter');
        if (!select) return;
        const currentVal = select.value;
        const types = new Set(rooms.map(r => r.room_type_name || 'Khác'));
        let optionsHtml = '<option value="ALL">Tất cả loại phòng</option>';
        types.forEach(t => {
            optionsHtml += `<option value="${t}">${t}</option>`;
        });
        select.innerHTML = optionsHtml;
        if (Array.from(types).includes(currentVal)) {
            select.value = currentVal;
        }
    },

    filterRoomType() {
        this.renderTimeline();
    },

    renderTimeline() {
        const timelineData = this.timelineCache;
        const container = document.getElementById('tlGridContainer');
        if (!timelineData || !timelineData.rooms) {
            container.innerHTML = '<div class="text-center py-5 text-muted">Không có dữ liệu</div>';
            return;
        }

        let rooms = timelineData.rooms;
        const bookings = timelineData.bookings;

        // Lọc theo ComboBox
        const filterVal = document.getElementById('tlRoomTypeFilter')?.value || 'ALL';
        if (filterVal !== 'ALL') {
            rooms = rooms.filter(r => (r.room_type_name || 'Khác') === filterVal);
        }
        
        if (rooms.length === 0) {
            container.innerHTML = '<div class="text-center py-5 text-muted">Không có phòng phù hợp với bộ lọc</div>';
            return;
        }
        
        // Xác định mốc Đầu/Cuối của ngày đang xem (00:00:00 -> 23:59:59)
        const startOfDay = new Date(this.timelineDate);
        startOfDay.setHours(0, 0, 0, 0);
        
        const endOfDay = new Date(this.timelineDate);
        endOfDay.setHours(23, 59, 59, 999);

        // Header chứa thanh 24 giờ
        let html = `
            <div class="tl-hours-header">
                <div class="tl-room-col-header">Phòng</div>
                <div class="tl-hours-row">
        `;
        for(let i = 0; i < 24; i++) {
            html += `<div class="tl-hour-cell">${i}h</div>`;
        }
        html += `</div></div>`;

        // Nhóm các phòng theo Tên Loại Phòng (VIP, Đơn, Đôi...)
        const groupedRooms = {};
        rooms.forEach(r => {
            const typeName = r.room_type_name || 'Khác';
            if (!groupedRooms[typeName]) groupedRooms[typeName] = [];
            groupedRooms[typeName].push(r);
        });

        // Vẽ từng nhóm và từng dòng phòng
        for (const [typeName, typeRooms] of Object.entries(groupedRooms)) {
            html += `<div class="tl-group-row">${typeName}</div>`;
            
            typeRooms.forEach(room => {
                html += `
                    <div class="tl-room-row">
                        <div class="tl-room-col">${room.room_number}</div>
                        <div class="tl-track">
                            <div class="tl-track-bg">`;
                for(let i=0; i<24; i++) { html += `<div></div>`; } // Background dạng lưới xám mờ
                html += `</div>`;
                
                // Vẽ các Booking thuộc phòng này
                const roomBookings = bookings.filter(b => b.room_detail_id === room.room_id);
                roomBookings.forEach(b => {
                    let startTimeUTC = new Date(b.expected_checkin);
                    if (b.booking_status === 'RENTED' && b.actual_checkin) {
                        startTimeUTC = new Date(b.actual_checkin);
                    }
                    
                    let endTimeUTC = b.expected_checkout ? new Date(b.expected_checkout) : null;
                    if (b.booking_status === 'RENTED' && b.is_currently_rented && !endTimeUTC) {
                       // Nếu đang ở thực mà không có checkout dự kiến, cho kéo hiển thị đến hết hôm nay để nhìn trực quan
                       endTimeUTC = new Date(); 
                       endTimeUTC.setHours(23, 59, 59, 999);
                    }
                    if (b.booking_status === 'RENTED' && !b.is_currently_rented && b.actual_checkout) {
                        endTimeUTC = new Date(b.actual_checkout);
                    }

                    if (!startTimeUTC || isNaN(startTimeUTC.getTime()) || !endTimeUTC || isNaN(endTimeUTC.getTime())) return;

                    // Lọc: Nếu lịch không giao cắt với ngày đang nằm trên Timeline thì bỏ qua
                    if (endTimeUTC <= startOfDay || startTimeUTC >= endOfDay) return;

                    // Giới hạn (Clamp) khoảng hiển thị lọt thỏm trong 0h - 24h của ngày
                    const displayStart = startTimeUTC < startOfDay ? startOfDay : startTimeUTC;
                    const displayEnd = endTimeUTC > endOfDay ? endOfDay : endTimeUTC;

                    const totalMsOfDay = 24 * 60 * 60 * 1000;
                    const msFromStart = displayStart.getTime() - startOfDay.getTime();
                    const durationMs = displayEnd.getTime() - displayStart.getTime();

                    const leftPercent = (msFromStart / totalMsOfDay) * 100;
                    const widthPercent = (durationMs / totalMsOfDay) * 100;
                    const finalWidth = widthPercent < 1 ? 1 : widthPercent;

                    const bgClass = b.booking_status === 'RESERVED' ? 'bg-reserved' : 'bg-rented';
                    const startStr = displayStart.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit'});
                    const rentTypeStr = b.rent_type === 'DAILY' ? 'Ngày' : 'Giờ';

                    // Prepare Tooltip Data
                    let tipStart = startTimeUTC.toLocaleString('vi-VN');
                    let tipEnd = endTimeUTC.toLocaleString('vi-VN');
                    
                    // Encode data thành chuỗi an toàn
                    const bData = escape(JSON.stringify({
                        guest_name: b.guest_name || 'Khách vãng lai',
                        status: b.booking_status,
                        rent_type: rentTypeStr,
                        room_name: room.room_type_name + ' - P' + room.room_number,
                        start: tipStart,
                        end: tipEnd
                    }));

                    html += `
                        <div class="tl-booking ${bgClass}" 
                             style="left: ${leftPercent}%; width: ${finalWidth}%;"
                             onmouseover="DashboardOverviewManager.showTooltip(event, '${bData}')">
                            <span class="tl-booking-time">${startStr}</span>
                            ${room.room_type_name} - P${room.room_number}
                        </div>
                    `;
                });

                html += `</div></div>`; 
            });
        }
        
        container.innerHTML = html;
        this.updateCurrentTimeLine();
    },

    showTooltip(e, dataStr) {
        const data = JSON.parse(unescape(dataStr));
        const tooltip = document.getElementById('tlTooltip');
        
        let statusText = data.status === 'RESERVED' ? 'Đặt trước' : 'Đang thuê';
        let statusColor = data.status === 'RESERVED' ? '#f59e0b' : '#3b82f6';

        tooltip.innerHTML = `
            <div class="ti-title">${data.room_name} &nbsp;&bull;&nbsp; ${data.guest_name}</div>
            <p>Loại thuê: <span class="ti-val">${data.rent_type}</span></p>
            <p>Trạng thái: <span class="ti-val" style="color:${statusColor}">${statusText}</span></p>
            <p>Bắt đầu: <span class="ti-val">${data.start}</span></p>
            <p>Kết thúc: <span class="ti-val">${data.end}</span></p>
        `;

        let x = e.pageX + 15;
        let y = e.pageY + 15;
        
        // Điều chỉnh nếu tooltip bị tràn sát cạnh màn hình phải / dưới
        if (x + 220 > window.innerWidth) x = e.pageX - 230;
        if (y + 120 > window.innerHeight) y = e.pageY - 130;
        
        tooltip.style.left = x + 'px';
        tooltip.style.top = y + 'px';
        tooltip.classList.add('show');
    },

    // ===== RENDER TABLE KHO (GIỮ NGUYÊN) =====
    renderLowStock(data) {
        const tbody = document.getElementById('lowStockTableBody');
        if (!data || data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" class="text-center text-success py-4"><i class="fa-solid fa-circle-check me-2"></i>Tồn kho đang ở mức an toàn.</td></tr>';
            return;
        }

        tbody.innerHTML = data.map(item => `
            <tr>
                <td class="text-muted small">${item.sku || '-'}</td>
                <td class="fw-bold">${item.name}</td>
                <td class="text-center fw-bold ${item.total_qty == 0 ? 'text-danger' : 'text-warning'} fs-5">
                    ${item.total_qty}
                </td>
            </tr>
        `).join('');
    },

    renderExpiring(data) {
        const tbody = document.getElementById('expiringTableBody');
        if (!data || data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="4" class="text-center text-success py-4"><i class="fa-solid fa-circle-check me-2"></i>Không có lô hàng nào sắp hết hạn.</td></tr>';
            return;
        }

        tbody.innerHTML = data.map(item => {
            const expDate = new Date(item.exp_date).toLocaleDateString('vi-VN');
            const mfgDate = item.mfg_date ? new Date(item.mfg_date).toLocaleDateString('vi-VN') : '-';
            
            let statusText = '';
            if (item.days_left < 0) {
                statusText = `<span class="badge bg-danger mb-1">ĐÃ HẾT HẠN</span><br><small class="text-dark fw-semibold">${expDate}</small>`;
            } else {
                statusText = `<span class="badge border border-warning text-dark mb-1">Còn ${item.days_left} ngày</span><br><small class="text-dark fw-semibold">${expDate}</small>`;
            }

            return `
            <tr>
                <td><span class="fw-bold">${item.name}</span><br><small class="text-muted">Lô: ${item.batch_code || 'Không có'}</small></td>
                <td class="text-center fw-bold">${item.quantity}</td>
                <td class="text-muted small">${mfgDate}</td>
                <td class="text-end">${statusText}</td>
            </tr>
        `}).join('');
    }
};

window.DashboardOverviewManager = DashboardOverviewManager;