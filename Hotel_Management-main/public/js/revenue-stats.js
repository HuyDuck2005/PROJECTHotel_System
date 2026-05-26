const RevenueStats = {
    chart: null,
    currentPeriod: 'month',   // Default: tháng

    // Month navigation state
    selectedMonth: new Date().getMonth() + 1,  // 1-12
    selectedYear:  new Date().getFullYear(),
    chunkIndex: 0,  // 0=1-10, 1=11-20, 2=21-end

    // Year view state
    selectedYearView: new Date().getFullYear(),

    // ─────────────────────────────────────────
    // FORMAT tiền gọn: 50k, 1.5tr, 50tr...
    // ─────────────────────────────────────────
    fmtShort(v) {
        v = Number(v) || 0;
        if (v >= 1_000_000) {
            const n = v / 1_000_000;
            return (n % 1 === 0 ? n : parseFloat(n.toFixed(1))) + 'tr';
        }
        if (v >= 1_000) return Math.round(v / 1_000) + 'k';
        return v + 'đ';
    },

    fmtFull(v) {
        return Number(v || 0).toLocaleString('vi-VN') + ' đ';
    },

    // ─────────────────────────────────────────
    // INIT: Khởi tạo toàn bộ module
    // ─────────────────────────────────────────
    async init() {
        document.querySelectorAll('.dashboard-module').forEach(m => m.style.display = 'none');
        document.getElementById('revenue-stats-module').style.display = 'block';

        // Ngày hôm nay (Vietnam time phía client)
        const now = new Date();
        document.getElementById('rvKpiDate').textContent =
            now.toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

        // Reset về tháng hiện tại, chunk đầu tiên
        this.selectedMonth  = now.getMonth() + 1;
        this.selectedYear   = now.getFullYear();
        this.chunkIndex     = 0;
        // Tính chunk phù hợp với ngày hiện tại để mặc định thấy dữ liệu hôm nay
        const today = now.getDate();
        if (today > 20)      this.chunkIndex = 2;
        else if (today > 10) this.chunkIndex = 1;
        else                 this.chunkIndex = 0;

        // Active button mặc định = Tháng
        document.querySelectorAll('.rv-period-btn').forEach(b => b.classList.remove('active'));
        document.querySelector('.rv-period-btn[data-period="month"]')?.classList.add('active');

        // Build selects
        const mSel = document.getElementById('rvMonthSel');
        if (mSel) mSel.value = this.selectedMonth;
        this._buildYearOptions('rvMonthYearSel', this.selectedYear);
        this._buildYearOptions('rvYearSel', this.selectedYearView);

        // Hiện month nav mặc định
        document.getElementById('rvMonthNav')?.classList.add('visible');
        document.getElementById('rvYearNav')?.classList.remove('visible');

        await this.loadKpi();
        await this.loadChart();
    },

    // Tạo option năm từ 1990 đến năm hiện tại + 5
    _buildYearOptions(elId, selectedVal) {
        const sel = document.getElementById(elId);
        if (!sel) return;
        const curYear = new Date().getFullYear();
        const endYear = curYear + 5;
        const rows = [];
        for (let y = endYear; y >= 1990; y--) {
            rows.push(`<option value="${y}" ${y === selectedVal ? 'selected' : ''}>${y}</option>`);
        }
        sel.innerHTML = rows.join('');
    },

    // ─────────────────────────────────────────
    // KPI HÔM NAY
    // ─────────────────────────────────────────
    async loadKpi() {
        try {
            const res = await fetch('/api/revenue/kpi');
            const { data } = await res.json();
            document.getElementById('rvKpiAmount').textContent = this.fmtFull(data.today || 0);
            document.getElementById('rvKpiBills').textContent  = (data.today_bills || 0) + ' HĐ';
        } catch (e) { console.error('KPI error:', e); }
    },

    // ─────────────────────────────────────────
    // ĐỔI KỲ (period buttons)
    // ─────────────────────────────────────────
    setPeriod(period) {
        this.currentPeriod = period;
        document.querySelectorAll('.rv-period-btn').forEach(b => b.classList.remove('active'));
        document.querySelector(`.rv-period-btn[data-period="${period}"]`)?.classList.add('active');

        const monthNav = document.getElementById('rvMonthNav');
        const yearNav  = document.getElementById('rvYearNav');
        monthNav?.classList.toggle('visible', period === 'month');
        yearNav?.classList.toggle('visible', period === 'year');

        if (period === 'month') this.chunkIndex = 0;
        this.loadChart();
    },

    // ─────────────────────────────────────────
    // ĐIỀU HƯỚNG CHUNK THÁNG (±10 ngày)
    // ─────────────────────────────────────────
    prevChunk() {
        if (this.chunkIndex > 0) {
            this.chunkIndex--;
        } else {
            // Lùi về tháng trước, chunk cuối
            this.selectedMonth--;
            if (this.selectedMonth < 1) { this.selectedMonth = 12; this.selectedYear--; this._buildYearOptions('rvMonthYearSel', this.selectedYear); }
            const mSel = document.getElementById('rvMonthSel');
            if (mSel) mSel.value = this.selectedMonth;
            this.chunkIndex = 2;
        }
        this.loadChart();
    },

    nextChunk() {
        const lastDay  = new Date(this.selectedYear, this.selectedMonth, 0).getDate();
        const maxChunk = lastDay <= 20 ? 1 : 2;
        if (this.chunkIndex < maxChunk) {
            this.chunkIndex++;
        } else {
            // Tiến sang tháng sau
            this.selectedMonth++;
            if (this.selectedMonth > 12) { this.selectedMonth = 1; this.selectedYear++; this._buildYearOptions('rvMonthYearSel', this.selectedYear); }
            const mSel = document.getElementById('rvMonthSel');
            if (mSel) mSel.value = this.selectedMonth;
            this.chunkIndex = 0;
        }
        this.loadChart();
    },

    onMonthChange() {
        this.selectedMonth = parseInt(document.getElementById('rvMonthSel').value);
        this.selectedYear  = parseInt(document.getElementById('rvMonthYearSel').value);
        this.chunkIndex    = 0;
        this.loadChart();
    },

    onYearChange() {
        this.selectedYearView = parseInt(document.getElementById('rvYearSel').value);
        this.loadChart();
    },

    // Tính [startDay, endDay] từ chunkIndex và tháng hiện tại
    _chunkRange() {
        const lastDay = new Date(this.selectedYear, this.selectedMonth, 0).getDate();
        const starts  = [1, 11, 21];
        const ends    = [10, 20, lastDay];
        const s       = starts[this.chunkIndex] ?? 1;
        const e       = Math.min(ends[this.chunkIndex] ?? lastDay, lastDay);
        return { startDay: s, endDay: e };
    },

    // ─────────────────────────────────────────
    // LOAD + VẼ CHART (chỉ final_amount)
    // ─────────────────────────────────────────
    async loadChart() {
        const period = this.currentPeriod;
        let url = `/api/revenue/chart?period=${period}`;
        let chartTitle = '';
        const monthNames = ['','Th.1','Th.2','Th.3','Th.4','Th.5','Th.6','Th.7','Th.8','Th.9','Th.10','Th.11','Th.12'];

        if (period === 'month') {
            const { startDay, endDay } = this._chunkRange();
            url += `&year=${this.selectedYear}&month=${this.selectedMonth}&startDay=${startDay}&endDay=${endDay}`;
            document.getElementById('rvChunkLabel').textContent =
                `${startDay} – ${endDay} / ${monthNames[this.selectedMonth]}.${this.selectedYear}`;
            chartTitle = `Doanh thu — ${monthNames[this.selectedMonth]}/${this.selectedYear}`;
        } else if (period === 'year') {
            url += `&year=${this.selectedYearView}`;
            chartTitle = `Doanh thu 12 tháng năm ${this.selectedYearView}`;
        }

        try {
            const res       = await fetch(url);
            const { data }  = await res.json();
            const labels    = data.map(d => d.label);
            const totals    = data.map(d => Number(d.total || 0));
            const maxVal    = Math.max(...totals);

            const ctx = document.getElementById('chartRevenue').getContext('2d');
            if (this.chart) this.chart.destroy();

            // Gradient fill
            const gradient = ctx.createLinearGradient(0, 0, 0, 330);
            gradient.addColorStop(0,   'rgba(1, 92, 224, 0.85)'); // var(--light-blue)
            gradient.addColorStop(1,   'rgba(52, 155, 235, 0.55)'); // #349beb

            this.chart = new Chart(ctx, {
                type: 'bar',
                data: {
                    labels,
                    datasets: [{
                        label: 'Doanh thu (đ)',
                        data: totals,
                        backgroundColor: gradient,
                        borderRadius: 9,
                        borderSkipped: false,
                        hoverBackgroundColor: 'rgba(245,158,11,0.85)',
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    interaction: { mode: 'index', intersect: false },
                    scales: {
                        x: {
                            grid: { display: false },
                            ticks: { font: { size: 11, weight: '600' } }
                        },
                        y: {
                            beginAtZero: true,
                            grid: { color: 'rgba(0,0,0,0.05)' },
                            ticks: {
                                font: { size: 11 },
                                callback: v => this.fmtShort(v)
                            }
                        }
                    },
                    plugins: {
                        legend: { display: false },
                        title: {
                            display: true,
                            text: chartTitle,
                            font: { size: 13, weight: '700' },
                            color: '#475569',
                            padding: { bottom: 12 }
                        },
                        tooltip: {
                            callbacks: {
                                label: ctx => `Doanh thu: ${Number(ctx.raw).toLocaleString('vi-VN')} đ`
                            }
                        }
                    }
                }
            });

            // Nếu toàn bộ = 0 → hiện thông báo
            if (maxVal === 0) {
                const emptyMsg = document.getElementById('rvEmptyMsg');
                if (emptyMsg) emptyMsg.style.display = 'block';
            } else {
                const emptyMsg = document.getElementById('rvEmptyMsg');
                if (emptyMsg) emptyMsg.style.display = 'none';
            }
        } catch (e) { console.error('Chart error:', e); }
    }
};
