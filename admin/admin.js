/**
 * IARH FUMÉ - Admin Panel Shared Layout & Helpers
 */
(function (global) {
    'use strict';

    const Store = global.IarhStore;
    if (!Store) return;

    function requireAdmin() {
        if (!Store.isAdminLoggedIn()) {
            Store.setFlash('warning', 'Silakan login sebagai Administrator terlebih dahulu.');
            window.location.href = 'login.html';
            return null;
        }
        return Store.getCurrentAdmin();
    }

    function renderAdminShell(pageTitle, activeKey) {
        const admin = requireAdmin();
        if (!admin) return null;

        const navItems = [
            { group: 'Navigasi Utama' },
            { key: 'dashboard', href: 'index.html', label: 'Dashboard' },
            { key: 'products', href: 'products.html', label: 'Kelola Produk' },
            { key: 'orders', href: 'orders.html', label: 'Kelola Pesanan' },
            { key: 'users', href: 'users.html', label: 'Kelola User' },
            { group: 'Laporan Bisnis' },
            { key: 'reports', href: 'reports.html', label: 'Laporan Penjualan' },
            { group: 'Pengaturan' },
            { key: 'profile', href: 'profile.html', label: 'Profil & Password' },
            { group: 'Tautan Cepat' },
            { key: 'store', href: '../index.html', label: 'Kunjungi Toko ↗', blank: true }
        ];

        const sidebarNavHtml = navItems.map(it => {
            if (it.group) return `<div class="admin-nav-group">${it.group}</div>`;
            return `<a href="${it.href}" class="${it.key === activeKey ? 'active' : ''}" ${it.blank ? 'target="_blank"' : ''}>${it.label}</a>`;
        }).join('');

        const mobileNavHtml = navItems
            .filter(it => !it.group)
            .map(it => `<a href="${it.href}" class="${it.key === activeKey ? 'active' : ''}" ${it.blank ? 'target="_blank"' : ''}>${it.label}</a>`)
            .join('') + `<a href="#" id="admMobileLogout" style="color:#f87171;">Keluar</a>`;

        const initial = Store.escapeHtml((admin.nama || 'A').charAt(0).toUpperCase());
        const todayStr = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
        const flash = Store.popFlash();

        const root = document.getElementById('adminApp');
        const pageInner = root ? root.innerHTML : '';

        document.body.innerHTML = `
            <div class="admin-layout">
                <aside class="admin-sidebar">
                    <div class="admin-brand">
                        <h1>IARH FUMÉ</h1>
                        <p>Admin Workspace</p>
                    </div>
                    <nav class="admin-nav">${sidebarNavHtml}</nav>
                    <div class="admin-sidebar-foot">
                        <a href="profile.html" class="admin-user-pill">
                            <div class="admin-avatar">${initial}</div>
                            <div style="overflow:hidden;">
                                <strong>${Store.escapeHtml(admin.nama)}</strong>
                                <small>@${Store.escapeHtml(admin.username)}</small>
                            </div>
                        </a>
                        <button type="button" class="admin-logout-btn" id="admLogoutBtn">Logout</button>
                    </div>
                </aside>

                <div class="admin-main-wrap">
                    <header class="admin-topbar">
                        <div class="admin-topbar-left">
                            <button type="button" class="admin-mobile-toggle" id="admMobBtn">☰</button>
                            <h2>${Store.escapeHtml(pageTitle)}</h2>
                        </div>
                        <div class="admin-topbar-right">
                            <span class="admin-date-chip">${todayStr}</span>
                            <a href="../index.html" target="_blank" class="btn-adm outline" style="padding:7px 14px;">Lihat Toko</a>
                        </div>
                    </header>

                    <div class="admin-mobile-nav" id="admMobNav">${mobileNavHtml}</div>

                    <main class="admin-content" id="adminMainContent">
                        ${flash ? `<div class="adm-flash ${flash.type === 'error' ? 'error' : ''}" id="admFlashBanner"><span>${Store.escapeHtml(flash.message)}</span><button type="button" style="background:none;border:none;font-size:18px;cursor:pointer;" onclick="this.parentElement.remove()">&times;</button></div>` : ''}
                        ${pageInner}
                    </main>

                    <footer class="admin-footer">
                        <span>© 2026 IARH FUMÉ — Fragrance Management System</span>
                        <span>Pure HTML / CSS / JS Edition</span>
                    </footer>
                </div>
            </div>

            <div class="adm-modal-backdrop" id="admModalBackdrop">
                <div class="adm-modal">
                    <h3 id="admModalTitle" style="font-size:15px;letter-spacing:2px;text-transform:uppercase;margin-bottom:10px;"></h3>
                    <p id="admModalMsg" style="font-size:13px;color:#555;line-height:1.6;margin-bottom:20px;"></p>
                    <div style="display:flex;justify-content:flex-end;gap:10px;">
                        <button type="button" class="btn-adm outline" id="admModalCancel">Batal</button>
                        <button type="button" class="btn-adm" id="admModalOk">Ya, Lanjutkan</button>
                    </div>
                </div>
            </div>
        `;

        document.getElementById('admMobBtn').onclick = () => {
            document.getElementById('admMobNav').classList.toggle('open');
        };

        const doLogout = (e) => {
            if (e) e.preventDefault();
            Store.logoutAdmin();
            Store.setFlash('success', 'Anda telah keluar dari Panel Admin.');
            window.location.href = 'login.html';
        };
        document.getElementById('admLogoutBtn').onclick = doLogout;
        const mobLogout = document.getElementById('admMobileLogout');
        if (mobLogout) mobLogout.onclick = doLogout;

        // Refresh read-only admin views automatically when remote Supabase data changed
        const pageFile = window.location.pathname.split('/').pop().toLowerCase();
        if (['index.html', 'products.html', 'orders.html', 'users.html', 'reports.html', ''].includes(pageFile)) {
            global.addEventListener('iarh:synced', (ev) => {
                if (ev.detail && ev.detail.changed) {
                    window.location.reload();
                }
            });
        }

        return admin;
    }

    function confirmModal(title, msg, confirmLabel = 'Ya, Lanjutkan') {
        return new Promise(resolve => {
            const backdrop = document.getElementById('admModalBackdrop');
            document.getElementById('admModalTitle').textContent = title;
            document.getElementById('admModalMsg').textContent = msg;
            const okBtn = document.getElementById('admModalOk');
            okBtn.textContent = confirmLabel;
            backdrop.classList.add('open');

            const close = (val) => {
                backdrop.classList.remove('open');
                resolve(val);
            };
            document.getElementById('admModalCancel').onclick = () => close(false);
            okBtn.onclick = () => close(true);
        });
    }

    function showToast(msg, isError = false) {
        const toast = document.createElement('div');
        toast.textContent = msg;
        Object.assign(toast.style, {
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: isError ? '#991b1b' : '#111',
            color: '#fff',
            padding: '12px 20px',
            borderRadius: '4px',
            zIndex: '99999',
            fontSize: '13px',
            fontFamily: 'Inter, sans-serif',
            boxShadow: '0 10px 25px rgba(0,0,0,0.2)'
        });
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 2200);
    }

    function exportReportToExcel(report) {
        let totalQty = 0;
        let totalModalAll = 0;
        let totalSalesAll = 0;
        let totalProfitAll = 0;

        const rowsHtml = report.reportRows.length > 0
            ? report.reportRows.map((r, idx) => {
                const modalLine = r.harga_modal * r.jumlah;
                totalQty += r.jumlah;
                totalModalAll += modalLine;
                totalSalesAll += r.subtotal;
                totalProfitAll += r.laba_item;
                return `
                    <tr>
                        <td align="center">${idx + 1}</td>
                        <td align="center" style="mso-number-format:'\\@';">${Store.escapeHtml(r.invoice)}</td>
                        <td align="center">${Store.escapeHtml(Store.formatDateTimeID(r.tanggal))}</td>
                        <td>${Store.escapeHtml(r.pembeli)}</td>
                        <td>${Store.escapeHtml(r.nama_produk)}</td>
                        <td align="center">${r.jumlah}</td>
                        <td align="right">${r.harga}</td>
                        <td align="right">${r.harga_modal}</td>
                        <td align="right"><b>${r.subtotal}</b></td>
                        <td align="right"><b>${r.laba_item}</b></td>
                        <td align="center">${Store.escapeHtml(r.status_pesanan)}</td>
                    </tr>
                `;
            }).join('') + `
                <tr style="background:#f5f5f5;font-weight:bold;">
                    <td colspan="5" align="center">TOTAL KESELURUHAN</td>
                    <td align="center">${totalQty}</td>
                    <td></td>
                    <td align="right">${totalModalAll}</td>
                    <td align="right">${totalSalesAll}</td>
                    <td align="right">${totalProfitAll}</td>
                    <td></td>
                </tr>
            `
            : `<tr><td colspan="11" align="center">Tidak ada transaksi pada periode yang dipilih.</td></tr>`;

        const html = `
            <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
            <head><meta charset="UTF-8"><style>
                body { font-family: Arial, sans-serif; font-size: 11pt; }
                th { background: #111111; color: #ffffff; padding: 8px; border: 1px solid #333; }
                td { border: 1px solid #cccccc; padding: 6px; }
            </style></head>
            <body>
                <table>
                    <tr><td colspan="11" style="font-size:15pt;font-weight:bold;">LAPORAN REKAPITULASI PENJUALAN & LABA — IARH FUMÉ</td></tr>
                    <tr><td colspan="11">Periode: ${Store.escapeHtml(report.periodLabel)}</td></tr>
                    <tr><td colspan="11"></td></tr>
                    <thead>
                        <tr>
                            <th>No</th><th>Invoice</th><th>Tanggal</th><th>Nama Pembeli</th><th>Produk</th>
                            <th>Jumlah</th><th>Harga Jual (Rp)</th><th>Harga Modal (Rp)</th>
                            <th>Total Penjualan (Rp)</th><th>Laba Bersih (Rp)</th><th>Status</th>
                        </tr>
                    </thead>
                    <tbody>${rowsHtml}</tbody>
                </table>
            </body>
            </html>
        `;

        const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const stamp = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '');
        a.href = url;
        a.download = `Laporan_Penjualan_IARH_FUME_${stamp}.xls`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }

    global.IarhAdmin = {
        renderAdminShell,
        confirmModal,
        showToast,
        exportReportToExcel
    };
})(window);
