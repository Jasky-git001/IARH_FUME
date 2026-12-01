/**
 * IARH FUMÉ - Storefront Progressive Enhancement & UI Helpers
 */
(function (global) {
    'use strict';

    const Store = global.IarhStore;
    if (!Store) return;

    function toggleMenu() {
        const navLinks = document.getElementById('nav-links');
        if (navLinks) navLinks.classList.toggle('active');
    }
    global.toggleMenu = toggleMenu;

    function showToast(message, isError = false) {
        const toast = document.createElement('div');
        toast.textContent = message;
        Object.assign(toast.style, {
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: isError ? '#991b1b' : '#111',
            color: '#fff',
            padding: '12px 20px',
            borderRadius: '6px',
            opacity: '0',
            transform: 'translateY(10px)',
            transition: 'all 0.35s ease',
            zIndex: '99999',
            fontSize: '13px',
            fontFamily: 'Inter, sans-serif',
            boxShadow: '0 10px 25px rgba(0,0,0,0.18)'
        });
        document.body.appendChild(toast);
        requestAnimationFrame(() => {
            toast.style.opacity = '1';
            toast.style.transform = 'translateY(0)';
        });
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(10px)';
            setTimeout(() => toast.remove(), 350);
        }, 2200);
    }

    function ensureModalContainer() {
        let backdrop = document.getElementById('iarhModalBackdrop');
        if (!backdrop) {
            backdrop = document.createElement('div');
            backdrop.id = 'iarhModalBackdrop';
            backdrop.className = 'iarh-modal-backdrop';
            backdrop.innerHTML = `
                <div class="iarh-modal">
                    <h3 id="iarhModalTitle"></h3>
                    <p id="iarhModalMessage"></p>
                    <div id="iarhModalExtra"></div>
                    <div class="iarh-modal-actions" id="iarhModalActions"></div>
                </div>
            `;
            document.body.appendChild(backdrop);
        }
        return backdrop;
    }

    function openConfirmModal({ title, message, confirmText = 'Konfirmasi', cancelText = 'Batal', withInput = false, inputPlaceholder = '' }) {
        return new Promise(resolve => {
            const backdrop = ensureModalContainer();
            const titleEl = document.getElementById('iarhModalTitle');
            const msgEl = document.getElementById('iarhModalMessage');
            const extraEl = document.getElementById('iarhModalExtra');
            const actionsEl = document.getElementById('iarhModalActions');

            titleEl.textContent = title;
            msgEl.textContent = message;
            extraEl.innerHTML = withInput
                ? `<textarea id="iarhModalInput" class="form-control" rows="3" placeholder="${Store.escapeHtml(inputPlaceholder)}"></textarea><div id="iarhModalErr" style="color:#b91c1c;font-size:12px;margin-top:6px;display:none;"></div>`
                : '';

            actionsEl.innerHTML = `
                <button type="button" class="btn-outline" id="iarhModalCancel">${Store.escapeHtml(cancelText)}</button>
                <button type="button" class="btn-solid-sm" id="iarhModalOk">${Store.escapeHtml(confirmText)}</button>
            `;

            backdrop.classList.add('open');

            const close = (val) => {
                backdrop.classList.remove('open');
                resolve(val);
            };

            document.getElementById('iarhModalCancel').onclick = () => close(null);
            document.getElementById('iarhModalOk').onclick = () => {
                if (withInput) {
                    const input = document.getElementById('iarhModalInput');
                    const err = document.getElementById('iarhModalErr');
                    const val = (input.value || '').trim();
                    if (!val) {
                        err.textContent = 'Harap isi keterangan terlebih dahulu.';
                        err.style.display = 'block';
                        return;
                    }
                    close(val);
                } else {
                    close(true);
                }
            };
        });
    }

    function updateCartBadge() {
        const badge = document.getElementById('cartBadge');
        if (!badge) return;
        const count = Store.getCartCount();
        if (count > 0) {
            badge.textContent = count;
            badge.classList.add('show');
        } else {
            badge.textContent = '0';
            badge.classList.remove('show');
        }
    }
    global.updateCartBadge = updateCartBadge;

    // Unified addToCart handler (supports both productId or productName)
    function handleAddToCart(productOrName, qty = 1, event = null) {
        if (event) {
            event.preventDefault();
            event.stopPropagation();
        }
        let prod = null;
        if (typeof productOrName === 'number') {
            prod = Store.getProductById(productOrName);
        } else {
            prod = Store.getProductByName(productOrName);
        }
        if (!prod) {
            showToast('Produk tidak ditemukan.', true);
            return;
        }
        const res = Store.addToCart(prod.id, qty);
        if (!res.ok) {
            if (res.code === 'auth_required') {
                Store.setFlash('warning', 'Silakan masuk ke akun pembeli terlebih dahulu untuk menambahkan produk ke keranjang.');
                const current = encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search);
                window.location.href = `login.html?redirect=${current}`;
                return;
            }
            showToast(res.error, true);
            return;
        }
        updateCartBadge();
        showToast(`${prod.nama_produk} added to cart!`);
    }

    // Override global addToCart(name, price, image, event) used in existing Parfume Web HTML
    global.addToCart = function (name, price, image, event) {
        handleAddToCart(name, 1, event);
    };

    function handleBuyNow(productId, qty = 1) {
        const res = Store.setBuyNowItem(productId, qty);
        if (!res.ok) {
            if (res.code === 'auth_required') {
                Store.setFlash('warning', 'Silakan masuk ke akun pembeli terlebih dahulu untuk melanjutkan pembelian.');
                const current = encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search);
                window.location.href = `login.html?redirect=${current}`;
                return;
            }
            showToast(res.error || 'Tidak dapat memproses pembelian.', true);
            return;
        }
        window.location.href = 'checkout.html?mode=buy_now';
    }

    function enhanceNavbar() {
        const navbar = document.querySelector('header.navbar');
        if (!navbar) return;

        const navLinks = navbar.querySelector('.nav-links');
        const cartBtn = navbar.querySelector('.cart-btn');
        const isAdmin = Store.isAdminLoggedIn();
        const user = Store.getCurrentUser();

        if (navLinks && !navLinks.dataset.enhanced) {
            navLinks.dataset.enhanced = '1';

            // Make logo clickable to home
            const logo = navbar.querySelector('.logo');
            if (logo && !logo.querySelector('a')) {
                logo.style.cursor = 'pointer';
                logo.onclick = () => { window.location.href = 'index.html'; };
            }

            // Ensure Catalog link exists
            if (!navLinks.querySelector('a[href="products.html"]')) {
                const catalogLink = document.createElement('a');
                catalogLink.href = 'products.html';
                catalogLink.textContent = 'Catalog';
                const contactLink = navLinks.querySelector('a[href*="#contact"]');
                if (contactLink) {
                    navLinks.insertBefore(catalogLink, contactLink);
                } else {
                    navLinks.appendChild(catalogLink);
                }
            }

            // Add Orders link if user is logged in
            if (user && !navLinks.querySelector('a[href="orders.html"]')) {
                const ordLink = document.createElement('a');
                ordLink.href = 'orders.html';
                ordLink.textContent = 'Orders';
                navLinks.appendChild(ordLink);
            }

            // Mobile-only auth links inside hamburger drawer
            if (isAdmin) {
                const admLink = document.createElement('a');
                admLink.href = 'admin/index.html';
                admLink.textContent = 'Admin Panel';
                admLink.className = 'mobile-only-auth';
                navLinks.appendChild(admLink);
            } else if (user) {
                const profLink = document.createElement('a');
                profLink.href = 'profile.html';
                profLink.textContent = 'Profile';
                profLink.className = 'mobile-only-auth';
                navLinks.appendChild(profLink);

                const outLink = document.createElement('a');
                outLink.href = '#logout';
                outLink.textContent = 'Logout';
                outLink.className = 'mobile-only-auth';
                outLink.onclick = (e) => {
                    e.preventDefault();
                    Store.logoutUser();
                    Store.setFlash('success', 'Anda telah berhasil logout.');
                    window.location.href = 'index.html';
                };
                navLinks.appendChild(outLink);
            } else {
                const inLink = document.createElement('a');
                inLink.href = 'login.html';
                inLink.textContent = 'Login';
                inLink.className = 'mobile-only-auth';
                navLinks.appendChild(inLink);

                const regLink = document.createElement('a');
                regLink.href = 'register.html';
                regLink.textContent = 'Register';
                regLink.className = 'mobile-only-auth';
                navLinks.appendChild(regLink);
            }
        }

        // Hide cart for Admin preview mode
        if (cartBtn && isAdmin) {
            cartBtn.style.display = 'none';
        }

        // Inject auth controls right after cart button (or at end of navbar)
        let authWrap = navbar.querySelector('.nav-auth-wrap');
        if (!authWrap) {
            authWrap = document.createElement('div');
            authWrap.className = 'nav-auth-wrap';
            navbar.appendChild(authWrap);
        }

        if (isAdmin) {
            const admin = Store.getCurrentAdmin();
            authWrap.innerHTML = `
                <span class="admin-preview-pill">Preview Admin</span>
                <a href="admin/index.html" class="nav-auth-link primary">Admin Panel</a>
                <button type="button" class="nav-auth-link" id="navLogoutBtn">Logout</button>
            `;
            document.getElementById('navLogoutBtn').onclick = () => {
                Store.logoutAll();
                Store.setFlash('success', 'Anda telah keluar dari sesi Admin.');
                window.location.href = 'index.html';
            };
        } else if (user) {
            const initial = Store.escapeHtml((user.nama || 'U').charAt(0).toUpperCase());
            const firstName = Store.escapeHtml((user.nama || 'User').split(' ')[0]);
            authWrap.innerHTML = `
                <div class="nav-user-menu">
                    <button type="button" class="nav-user-btn" id="navUserToggle">
                        <span class="nav-user-avatar">${initial}</span>
                        <span>${firstName}</span>
                        <span style="font-size:10px;opacity:0.6;">▼</span>
                    </button>
                    <div class="nav-user-dropdown" id="navUserDropdown">
                        <div class="nav-user-dropdown-head">
                            <small>Customer Account</small>
                            <strong>${Store.escapeHtml(user.nama)}</strong>
                            <span style="font-size:11px;color:#777;">${Store.escapeHtml(user.email)}</span>
                        </div>
                        <a href="profile.html">Profil Saya</a>
                        <a href="orders.html">Riwayat Pesanan</a>
                        <a href="cart.html">Keranjang Belanja</a>
                        <button type="button" class="danger" id="navUserLogout">Keluar</button>
                    </div>
                </div>
            `;
            const toggle = document.getElementById('navUserToggle');
            const dd = document.getElementById('navUserDropdown');
            toggle.onclick = (e) => {
                e.stopPropagation();
                dd.classList.toggle('open');
            };
            document.addEventListener('click', () => dd.classList.remove('open'));
            document.getElementById('navUserLogout').onclick = () => {
                Store.logoutUser();
                Store.setFlash('success', 'Anda telah berhasil logout.');
                window.location.href = 'index.html';
            };
        } else {
            authWrap.innerHTML = `
                <a href="login.html" class="nav-auth-link">Masuk</a>
                <a href="register.html" class="nav-auth-link primary">Daftar</a>
            `;
        }

        updateCartBadge();
    }

    function enhanceFooter() {
        const footerBottom = document.querySelector('.footer-bottom');
        if (!footerBottom || footerBottom.dataset.enhanced) return;
        footerBottom.dataset.enhanced = '1';
        const link = document.createElement('span');
        link.innerHTML = ` &nbsp;·&nbsp; <a href="admin/login.html" style="color:#888;text-decoration:none;letter-spacing:1px;">Admin Portal</a>`;
        footerBottom.appendChild(link);
    }

    function renderFlashBanner() {
        const flash = Store.popFlash();
        if (!flash) return;
        const banner = document.createElement('div');
        banner.className = `iarh-flash ${flash.type || 'success'}`;
        banner.innerHTML = `
            <span>${Store.escapeHtml(flash.message)}</span>
            <button type="button" class="iarh-flash-close">&times;</button>
        `;
        banner.querySelector('.iarh-flash-close').onclick = () => banner.remove();

        const navbar = document.querySelector('header.navbar');
        if (navbar && navbar.nextSibling) {
            navbar.parentNode.insertBefore(banner, navbar.nextSibling);
        } else {
            document.body.prepend(banner);
        }
        setTimeout(() => { if (banner.parentNode) banner.remove(); }, 5000);
    }

    // Sync index.html #collection with Store (preserves existing card design!)
    function enhanceHomeCollection() {
        const collectionEl = document.getElementById('collection');
        if (!collectionEl) return;

        const products = Store.getProducts({ sort: 'id_asc' });
        collectionEl.innerHTML = products.map(p => {
            const url = Store.getProductDetailUrl(p);
            const hoverImg = p.foto_hover || p.foto;
            const ratingHtml = p.rating > 0
                ? `<span class="card-rating-mini">★ ${Number(p.rating).toFixed(1)}</span>`
                : `<span style="color:#999;">Baru</span>`;
            const stockHtml = p.stok > 0
                ? `<span>Stok: ${p.stok}</span>`
                : `<span class="card-stock-out">Habis</span>`;
            const btnHtml = (!Store.isAdminLoggedIn() && p.stok > 0)
                ? `<button class="add-cart-btn" data-prod-id="${p.id}">+</button>`
                : '';

            return `
                <a href="${Store.escapeHtml(url)}" class="card-link">
                    <div class="card">
                        <div class="img-box">
                            <img src="${Store.escapeHtml(p.foto)}" class="img-main" alt="${Store.escapeHtml(p.nama_produk)}">
                            <img src="${Store.escapeHtml(hoverImg)}" class="img-hover" alt="${Store.escapeHtml(p.nama_produk)}">
                        </div>
                        <h3>${Store.escapeHtml(p.nama_produk)}</h3>
                        <p>${Store.escapeHtml(p.tag)}</p>
                        <span>${Store.formatRupiah(p.harga_jual)}</span>
                        <div class="card-meta-row">
                            ${ratingHtml}
                            ${stockHtml}
                        </div>
                        ${btnHtml}
                    </div>
                </a>
            `;
        }).join('');

        collectionEl.querySelectorAll('.add-cart-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const pid = Number(btn.getAttribute('data-prod-id'));
                handleAddToCart(pid, 1, e);
            });
        });
    }

    // Build shared Reviews & Rating Section HTML + bindings
    function renderReviewsSection(container, product) {
        if (!container || !product) return;

        const reviews = Store.getProductReviews(product.id);
        const reviewCount = reviews.length;
        const isAdmin = Store.isAdminLoggedIn();
        const user = Store.getCurrentUser();
        const eligibility = user ? Store.getUserReviewEligibility(user.id, product.id) : { purchasedOrder: null, pendingOrder: null, myReview: null };

        const starCounts = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        reviews.forEach(r => {
            const rt = Math.min(5, Math.max(1, Math.round(Number(r.rating))));
            starCounts[rt]++;
        });

        const avgRound = Math.round(Number(product.rating || 0));
        const renderStars = (count) => {
            let html = '';
            for (let i = 1; i <= 5; i++) {
                html += `<span class="${i <= count ? '' : 'dim'}">★</span>`;
            }
            return html;
        };

        let formBlockHtml = '';
        if (user && eligibility.purchasedOrder) {
            const selectedRating = eligibility.myReview ? eligibility.myReview.rating : 5;
            const prevComment = eligibility.myReview ? eligibility.myReview.komentar : '';
            formBlockHtml = `
                <div class="iarh-box review-form-box">
                    <h3>${eligibility.myReview ? 'Perbarui Ulasan Anda' : 'Beri Rating & Komentar'}</h3>
                    <p class="sub">Terverifikasi dari pesanan <strong>${Store.escapeHtml(eligibility.purchasedOrder.invoice)}</strong></p>
                    <form id="iarhReviewForm">
                        <input type="hidden" id="reviewRatingInput" value="${selectedRating}">
                        <div class="star-picker" id="iarhStarPicker">
                            ${[1, 2, 3, 4, 5].map(s => `<button type="button" class="star-pick-btn ${s <= selectedRating ? 'active' : ''}" data-star="${s}">★</button>`).join('')}
                            <span id="reviewRatingLabel" style="font-size:12px;margin-left:8px;font-weight:600;">${selectedRating} / 5</span>
                        </div>
                        <textarea id="reviewCommentInput" class="review-textarea" rows="3" required placeholder="Bagikan pengalaman Anda mengenai aroma, ketahanan, dan pengemasan...">${Store.escapeHtml(prevComment)}</textarea>
                        <button type="submit" class="btn-full">${eligibility.myReview ? 'Simpan Perubahan Ulasan' : 'Kirim Ulasan'}</button>
                    </form>
                </div>
            `;
        } else if (user && eligibility.pendingOrder) {
            const st = eligibility.pendingOrder.status_pesanan;
            formBlockHtml = `
                <div class="iarh-box review-form-box">
                    <h3>Status Pesanan: ${Store.escapeHtml(st)}</h3>
                    <p class="sub">${st === 'Dikirim'
                        ? `Pesanan <strong>${Store.escapeHtml(eligibility.pendingOrder.invoice)}</strong> telah dikirim. Konfirmasi <strong>Pesanan Selesai</strong> di Riwayat Pesanan untuk membuka form ulasan.`
                        : `Form ulasan terbuka setelah pesanan <strong>${Store.escapeHtml(eligibility.pendingOrder.invoice)}</strong> dikirim dan Anda mengonfirmasi <strong>Pesanan Selesai</strong>.`}</p>
                    <a href="orders.html" class="btn-outline" style="width:100%;">Buka Riwayat Pesanan</a>
                </div>
            `;
        } else if (user) {
            formBlockHtml = `
                <div class="iarh-box review-form-box">
                    <h3>Ulasan Pembeli Terverifikasi</h3>
                    <p class="sub" style="margin-bottom:0;">Form penilaian bintang dan komentar terbuka setelah Anda membeli parfum ini dan mengonfirmasi <strong>Pesanan Selesai</strong>.</p>
                </div>
            `;
        } else if (!isAdmin) {
            const current = encodeURIComponent(window.location.pathname.split('/').pop() + window.location.search + '#ulasan');
            formBlockHtml = `
                <div class="iarh-box review-form-box">
                    <h3>Sudah Membeli Parfum Ini?</h3>
                    <p class="sub">Masuk ke akun pembeli untuk memberikan rating dan ulasan terverifikasi.</p>
                    <a href="login.html?redirect=${current}" class="btn-outline" style="width:100%;">Masuk Akun Pembeli</a>
                </div>
            `;
        }

        const listHtml = reviews.length > 0
            ? reviews.map(r => `
                <div class="review-item">
                    <div class="review-item-head">
                        <div>
                            <div>
                                <span class="review-author">${Store.escapeHtml(r.nama_pembeli)}</span>
                                <span class="review-verified">Verified Buyer</span>
                            </div>
                            <div class="review-meta">${Store.formatDateTimeID(r.created_at)}${r.invoice ? ' · ' + Store.escapeHtml(r.invoice) : ''}</div>
                        </div>
                        <div class="rating-stars">${renderStars(r.rating)}</div>
                    </div>
                    <p class="review-body">${Store.escapeHtml(r.komentar).replace(/\n/g, '<br>')}</p>
                </div>
            `).join('')
            : `
                <div class="iarh-box" style="text-align:center;padding:40px 24px;color:#777;">
                    <p style="font-size:14px;color:#111;margin-bottom:6px;font-weight:500;">Belum Ada Ulasan Pembeli</p>
                    <p style="font-size:12px;">Jadilah pelanggan pertama yang membeli dan memberikan ulasan untuk ${Store.escapeHtml(product.nama_produk)}.</p>
                </div>
            `;

        container.innerHTML = `
            <div class="iarh-reviews-section" id="ulasan">
                <div class="iarh-reviews-header">
                    <small>Verified Customer Reviews</small>
                    <h2>Rating &amp; Ulasan (${reviewCount})</h2>
                </div>
                <div class="iarh-reviews-grid">
                    <div>
                        <div class="iarh-box">
                            <div class="rating-summary-flex">
                                <div class="rating-big-score">
                                    <strong>${reviewCount > 0 ? Number(product.rating).toFixed(1) : '0.0'}</strong>
                                    <div class="rating-stars">${renderStars(avgRound)}</div>
                                    <small style="font-size:11px;color:#777;">${reviewCount} ulasan</small>
                                </div>
                                <div class="rating-bars">
                                    ${[5, 4, 3, 2, 1].map(s => {
                                        const cnt = starCounts[s];
                                        const pct = reviewCount > 0 ? Math.round((cnt / reviewCount) * 100) : 0;
                                        return `
                                            <div class="rating-bar-row">
                                                <span style="width:24px;">${s} ★</span>
                                                <div class="rating-bar-track"><div class="rating-bar-fill" style="width:${pct}%"></div></div>
                                                <span style="width:18px;text-align:right;">${cnt}</span>
                                            </div>
                                        `;
                                    }).join('')}
                                </div>
                            </div>
                        </div>
                        ${formBlockHtml}
                    </div>
                    <div>${listHtml}</div>
                </div>
            </div>
        `;

        // Bind star picker & form submit
        const picker = document.getElementById('iarhStarPicker');
        if (picker) {
            picker.querySelectorAll('.star-pick-btn').forEach(btn => {
                btn.onclick = () => {
                    const star = Number(btn.getAttribute('data-star'));
                    document.getElementById('reviewRatingInput').value = star;
                    document.getElementById('reviewRatingLabel').textContent = `${star} / 5`;
                    picker.querySelectorAll('.star-pick-btn').forEach(b => {
                        b.classList.toggle('active', Number(b.getAttribute('data-star')) <= star);
                    });
                };
            });
        }

        const reviewForm = document.getElementById('iarhReviewForm');
        if (reviewForm) {
            reviewForm.onsubmit = (e) => {
                e.preventDefault();
                const ratingVal = Number(document.getElementById('reviewRatingInput').value);
                const commentVal = document.getElementById('reviewCommentInput').value;
                const res = Store.saveReview(user.id, product.id, ratingVal, commentVal);
                if (!res.ok) {
                    showToast(res.error, true);
                    return;
                }
                showToast('Terima kasih! Ulasan Anda berhasil disimpan.');
                const updatedProd = Store.getProductById(product.id);
                renderReviewsSection(container, updatedProd);
                enhanceStaticProductPageMeta(updatedProd);
            };
        }
    }

    function enhanceStaticProductPageMeta(prod) {
        const info = document.querySelector('.product-detail .product-info');
        if (!info || !prod) return;

        // Sync live price from store
        const priceEl = info.querySelector('.product-price');
        if (priceEl) {
            priceEl.textContent = Store.formatRupiah(prod.harga_jual);
        }

        // Insert or update meta strip (rating, sold, stock)
        let strip = info.querySelector('.detail-meta-strip');
        if (!strip) {
            strip = document.createElement('div');
            strip.className = 'detail-meta-strip';
            const h1 = info.querySelector('h1');
            if (h1 && h1.nextSibling) {
                info.insertBefore(strip, h1.nextSibling);
            } else {
                info.prepend(strip);
            }
        }
        const reviews = Store.getProductReviews(prod.id);
        const soldCount = Store.getProductSoldCount(prod.id);
        strip.innerHTML = `
            <a href="#ulasan" class="detail-rating-pill">
                <span>★ ${reviews.length > 0 ? Number(prod.rating).toFixed(1) : '0.0'}</span>
                <span style="color:#777;font-weight:400;">(${reviews.length} ulasan)</span>
            </a>
            <span>${soldCount} terjual</span>
            <span class="detail-stock-pill ${prod.stok > 0 ? '' : 'out'}">
                ${prod.stok > 0 ? `Stok: ${prod.stok}` : 'Stok Habis'}
            </span>
        `;
    }

    // Enhance existing static product pages (bassalt.html, blacksteel.html, etc.)
    function enhanceStaticProductPage() {
        const detailSection = document.querySelector('section.product-detail');
        if (!detailSection || detailSection.dataset.dynamicPage === '1') return;

        const fileName = window.location.pathname.split('/').pop();
        const prod = Store.getProductByPage(fileName);
        if (!prod) return;

        enhanceStaticProductPageMeta(prod);

        const info = detailSection.querySelector('.product-info');
        const targetEl = info ? (info.querySelector('.detail-purchase-box') || info.querySelector('.product-btn')) : null;
        if (info && targetEl) {
            const purchaseWrap = document.createElement('div');
            purchaseWrap.className = 'detail-purchase-box';

            if (Store.isAdminLoggedIn()) {
                purchaseWrap.innerHTML = `
                    <div class="detail-admin-note">
                        <strong>Mode Pratinjau Administrator</strong><br>
                        Akun Admin tidak dapat membeli atau melakukan checkout produk.
                        <div>
                            <a href="admin/product-edit.html?id=${prod.id}">Edit Produk Ini</a>
                            <a href="admin/products.html" style="background:transparent;color:#111;border:1px solid #111;">Kelola Produk</a>
                        </div>
                    </div>
                `;
            } else if (prod.stok > 0) {
                purchaseWrap.innerHTML = `
                    <div class="detail-qty-row">
                        <span class="detail-qty-label">Jumlah</span>
                        <div class="detail-qty-ctrl">
                            <button type="button" id="staticQtyMinus">−</button>
                            <span id="staticQtyVal">1</span>
                            <button type="button" id="staticQtyPlus">+</button>
                        </div>
                    </div>
                    <div class="detail-action-row">
                        <button type="button" class="product-btn" id="staticAddCartBtn">Add to Cart</button>
                        <button type="button" class="product-btn-solid" id="staticBuyNowBtn">Buy Now</button>
                    </div>
                `;
            } else {
                purchaseWrap.innerHTML = `
                    <button type="button" class="product-btn" disabled style="opacity:0.45;cursor:not-allowed;">
                        Stok Habis
                    </button>
                `;
            }

            targetEl.replaceWith(purchaseWrap);

            if (!Store.isAdminLoggedIn() && prod.stok > 0) {
                let qty = 1;
                const valEl = document.getElementById('staticQtyVal');
                document.getElementById('staticQtyMinus').onclick = () => {
                    if (qty > 1) {
                        qty--;
                        valEl.textContent = qty;
                    }
                };
                document.getElementById('staticQtyPlus').onclick = () => {
                    if (qty < prod.stok) {
                        qty++;
                        valEl.textContent = qty;
                    }
                };
                document.getElementById('staticAddCartBtn').onclick = (e) => handleAddToCart(prod.id, qty, e);
                document.getElementById('staticBuyNowBtn').onclick = () => handleBuyNow(prod.id, qty);
            }
        }

        // Append reviews section inside .product-detail
        let revHost = document.getElementById('iarhReviewsHost');
        if (!revHost) {
            revHost = document.createElement('div');
            revHost.id = 'iarhReviewsHost';
            detailSection.appendChild(revHost);
        }
        renderReviewsSection(revHost, prod);
    }

    // Enhance cart.html (auth check, stock validation, clear cart)
    function enhanceCartPage() {
        const cartItemsContainer = document.getElementById('cartItems');
        if (!cartItemsContainer) return;

        if (Store.isAdminLoggedIn()) {
            Store.setFlash('warning', 'Akun Admin tidak memiliki keranjang belanja.');
            window.location.href = 'admin/index.html';
            return;
        }
        const user = Store.getCurrentUser();
        if (!user) {
            Store.setFlash('warning', 'Silakan masuk ke akun pembeli untuk mengakses keranjang belanja.');
            window.location.href = 'login.html?redirect=cart.html';
            return;
        }

        const cartTotal = document.getElementById('cartTotal');
        const emptyMessage = document.getElementById('emptyMessage');
        const cartSummary = document.getElementById('cartSummary');
        const checkoutBtn = document.getElementById('checkoutBtn');
        const container = document.querySelector('.cart-container');

        // Track selected cart item IDs (default: all checked)
        let selectedIds = null;

        // Add subtle top action bar (Select All + Continue Shopping + Clear Cart)
        let topBar = document.getElementById('cartTopActions');
        if (!topBar && container) {
            topBar = document.createElement('div');
            topBar.id = 'cartTopActions';
            topBar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;flex-wrap:wrap;gap:12px;';
            topBar.innerHTML = `
                <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap;">
                    <label class="cart-select-all-label">
                        <input type="checkbox" id="cartSelectAll" checked>
                        <span>Pilih Semua</span>
                    </label>
                    <a href="products.html" style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#111;text-decoration:underline;">← Lanjut Belanja</a>
                </div>
                <button type="button" id="clearCartBtn" class="btn-outline" style="padding:8px 14px;font-size:11px;">Kosongkan Keranjang</button>
            `;
            container.insertBefore(topBar, cartItemsContainer);
            document.getElementById('clearCartBtn').onclick = async () => {
                const ok = await openConfirmModal({
                    title: 'Kosongkan Keranjang?',
                    message: 'Seluruh parfum di dalam keranjang belanja Anda akan dihapus.',
                    confirmText: 'Ya, Kosongkan'
                });
                if (ok) {
                    Store.clearCart();
                    selectedIds = new Set();
                    render();
                }
            };
        }

        const summaryLabel = cartSummary ? cartSummary.querySelector('span:first-child') : null;

        function updateTotals(items) {
            const chosen = items.filter(it => selectedIds.has(it.cart_id));
            const total = chosen.reduce((s, it) => s + it.harga_jual * it.jumlah, 0);
            cartTotal.textContent = Store.formatRupiah(total);
            if (summaryLabel) {
                summaryLabel.textContent = `Total (${chosen.length} item dipilih)`;
            }
            const selectAllEl = document.getElementById('cartSelectAll');
            if (selectAllEl) {
                selectAllEl.checked = items.length > 0 && chosen.length === items.length;
            }
            if (checkoutBtn) {
                checkoutBtn.textContent = chosen.length > 0 ? `Checkout (${chosen.length})` : 'Pilih Produk';
            }
        }

        function render() {
            const items = Store.getCartItems(user.id);
            cartItemsContainer.innerHTML = '';

            if (items.length === 0) {
                emptyMessage.style.display = 'block';
                emptyMessage.innerHTML = `Your cart is empty<br><br><a href="products.html" class="btn-solid-sm">Jelajahi Koleksi</a>`;
                cartSummary.style.display = 'none';
                checkoutBtn.style.display = 'none';
                if (topBar) topBar.style.display = 'none';
                updateCartBadge();
                return;
            }

            if (selectedIds === null) {
                selectedIds = new Set(items.map(it => it.cart_id));
            } else {
                const validIds = new Set(items.map(it => it.cart_id));
                selectedIds = new Set([...selectedIds].filter(id => validIds.has(id)));
            }

            if (topBar) topBar.style.display = 'flex';
            emptyMessage.style.display = 'none';
            cartSummary.style.display = 'flex';
            checkoutBtn.style.display = 'block';

            items.forEach(item => {
                const isChecked = selectedIds.has(item.cart_id);
                const div = document.createElement('div');
                div.className = 'cart-item';
                const detailUrl = Store.getProductDetailUrl({ id: item.product_id, page_url: item.page_url });
                div.innerHTML = `
                    <label class="cart-check-wrap" title="Pilih item untuk checkout">
                        <input type="checkbox" class="cart-item-check" data-id="${item.cart_id}" ${isChecked ? 'checked' : ''}>
                    </label>
                    <img src="${Store.escapeHtml(item.foto)}" alt="${Store.escapeHtml(item.nama_produk)}">
                    <div class="item-info">
                        <h3><a href="${Store.escapeHtml(detailUrl)}" style="color:inherit;text-decoration:none;">${Store.escapeHtml(item.nama_produk)}</a></h3>
                        <p>${Store.formatRupiah(item.harga_jual)} · <span style="font-size:12px;color:#888;">Stok: ${item.stok}</span></p>
                        <div class="qty-control">
                            <button type="button" data-act="dec" data-id="${item.cart_id}">-</button>
                            <span>${item.jumlah}</span>
                            <button type="button" data-act="inc" data-id="${item.cart_id}" ${item.jumlah >= item.stok ? 'disabled style="opacity:0.4;cursor:not-allowed;"' : ''}>+</button>
                        </div>
                    </div>
                    <button type="button" class="remove-btn" data-act="rem" data-id="${item.cart_id}" data-name="${Store.escapeHtml(item.nama_produk)}">&times;</button>
                `;
                cartItemsContainer.appendChild(div);
            });

            updateTotals(items);
            updateCartBadge();

            const selectAllEl = document.getElementById('cartSelectAll');
            if (selectAllEl) {
                selectAllEl.onchange = () => {
                    if (selectAllEl.checked) {
                        selectedIds = new Set(items.map(it => it.cart_id));
                    } else {
                        selectedIds = new Set();
                    }
                    cartItemsContainer.querySelectorAll('.cart-item-check').forEach(cb => {
                        cb.checked = selectAllEl.checked;
                    });
                    updateTotals(items);
                };
            }

            cartItemsContainer.querySelectorAll('.cart-item-check').forEach(cb => {
                cb.onchange = () => {
                    const id = Number(cb.getAttribute('data-id'));
                    if (cb.checked) selectedIds.add(id);
                    else selectedIds.delete(id);
                    updateTotals(items);
                };
            });

            cartItemsContainer.querySelectorAll('button[data-act]').forEach(btn => {
                btn.onclick = async () => {
                    const id = Number(btn.getAttribute('data-id'));
                    const act = btn.getAttribute('data-act');
                    if (act === 'inc') {
                        const res = Store.updateCartQty(id, 1);
                        if (!res.ok && res.error) showToast(res.error, true);
                        render();
                    } else if (act === 'dec') {
                        Store.updateCartQty(id, -1);
                        render();
                    } else if (act === 'rem') {
                        const nm = btn.getAttribute('data-name');
                        const ok = await openConfirmModal({
                            title: 'Hapus Item?',
                            message: `Hapus ${nm} dari keranjang belanja Anda?`,
                            confirmText: 'Hapus'
                        });
                        if (ok) {
                            Store.removeCartItem(id);
                            selectedIds.delete(id);
                            render();
                        }
                    }
                };
            });
        }

        global.goToCheckout = function () {
            const ids = selectedIds ? Array.from(selectedIds) : [];
            if (ids.length === 0) {
                showToast('Harap pilih minimal 1 parfum untuk di-checkout!', true);
                return;
            }
            Store.setSelectedCartIds(ids);
            window.location.href = 'checkout.html?mode=cart_selected';
        };

        render();
    }

    // Enhance checkout.html (user autofill, buy_now support, shipping options, Midtrans sandbox flow)
    function enhanceCheckoutPage() {
        const itemsBox = document.getElementById('summaryItems');
        const totalBox = document.getElementById('checkoutTotal');
        if (!itemsBox || !totalBox) return;

        if (Store.isAdminLoggedIn()) {
            Store.setFlash('warning', 'Akun Admin tidak dapat melakukan checkout.');
            window.location.href = 'admin/index.html';
            return;
        }
        const user = Store.getCurrentUser();
        if (!user) {
            Store.setFlash('warning', 'Silakan masuk ke akun pembeli sebelum melakukan checkout.');
            window.location.href = 'login.html?redirect=' + encodeURIComponent('checkout.html' + window.location.search);
            return;
        }

        // Fix BNI logo bug in original checkout.html
        const bniImg = document.querySelector('input[name="sub_bank"][value="BNI"] + .payment-card img');
        if (bniImg) bniImg.src = 'bank/BNI.png';

        const params = new URLSearchParams(window.location.search);
        const mode = params.get('mode') === 'buy_now' ? 'buy_now' : 'cart';
        let items = [];
        if (mode === 'buy_now') {
            const bn = Store.getBuyNowItem();
            if (bn) items = [bn];
        } else {
            items = Store.getSelectedCartItems(user.id);
        }

        if (items.length === 0) {
            Store.setFlash('warning', 'Tidak ada produk terpilih untuk di-checkout.');
            window.location.href = 'cart.html';
            return;
        }

        // Prefill user data
        const nameInput = document.getElementById('inputName');
        const emailInput = document.getElementById('inputEmail');
        const phoneInput = document.getElementById('inputPhone');
        const addrInput = document.getElementById('inputAddress');

        if (nameInput && !nameInput.value) nameInput.value = user.nama;
        if (emailInput && !emailInput.value) emailInput.value = user.email;
        if (phoneInput && !phoneInput.value) phoneInput.value = user.no_hp;
        if (addrInput && !addrInput.value) addrInput.value = user.alamat;

        const COURIERS = [
            { name: 'Pos Indonesia', eta: '3-4 hari', cost: 12000 },
            { name: 'SiCepat', eta: '2-3 hari', cost: 14000 },
            { name: 'JNE', eta: '2-3 hari', cost: 15000, default: true },
            { name: 'J&T Express', eta: '2-3 hari', cost: 16000 },
            { name: 'AnterAja', eta: '1 hari', cost: 24000 },
            { name: 'SiCepat', eta: '1 hari', cost: 25000 },
            { name: 'JNE', eta: '1 hari', cost: 28000 },
            { name: 'GoSend / GrabExpress', eta: 'Hari ini', cost: 35000 }
        ];

        // Add optional order note & Indonesian couriers shipping selector cleanly inside left checkout box
        if (addrInput && !document.getElementById('inputNote')) {
            const noteInput = document.createElement('input');
            noteInput.type = 'text';
            noteInput.id = 'inputNote';
            noteInput.placeholder = 'Order Note (Optional, e.g. Gift wrap / Tester)';
            addrInput.insertAdjacentElement('afterend', noteInput);

            const shipWrap = document.createElement('div');
            shipWrap.style.marginTop = '12px';
            shipWrap.innerHTML = `
                <h2 style="margin-top: 20px;">Kurir &amp; Pengiriman</h2>
                <select id="courierSelect" class="form-control" style="margin-bottom: 16px;">
                    ${COURIERS.map((c, idx) => `<option value="${idx}" ${c.default ? 'selected' : ''}>${c.name} (${c.eta}) = ${Store.formatRupiah(c.cost)}</option>`).join('')}
                </select>
            `;
            noteInput.insertAdjacentElement('afterend', shipWrap);
        }

        const subtotal = items.reduce((s, it) => s + it.harga_jual * it.jumlah, 0);
        const courierSelect = document.getElementById('courierSelect');
        let selectedCourier = COURIERS.find(c => c.default) || COURIERS[0];

        function renderSummary() {
            itemsBox.innerHTML = '';
            items.forEach(it => {
                const div = document.createElement('div');
                div.className = 'summary-item';
                div.innerHTML = `
                    <span>${Store.escapeHtml(it.nama_produk)} × ${it.jumlah}</span>
                    <span>${Store.formatRupiah(it.harga_jual * it.jumlah)}</span>
                `;
                itemsBox.appendChild(div);
            });
            const shipRow = document.createElement('div');
            shipRow.className = 'summary-item';
            shipRow.style.borderTop = '1px solid #eee';
            shipRow.style.paddingTop = '10px';
            shipRow.innerHTML = `<span>Ongkir (${Store.escapeHtml(selectedCourier.name)})</span><span>${Store.formatRupiah(selectedCourier.cost)}</span>`;
            itemsBox.appendChild(shipRow);

            totalBox.textContent = Store.formatRupiah(subtotal + selectedCourier.cost);
        }

        if (courierSelect) {
            courierSelect.addEventListener('change', () => {
                selectedCourier = COURIERS[Number(courierSelect.value)] || COURIERS[0];
                renderSummary();
            });
        }
        renderSummary();

        // Override placeOrder
        global.placeOrder = async function () {
            const addr = (addrInput ? addrInput.value : '').trim();
            const phone = (phoneInput ? phoneInput.value : '').trim();
            const name = (nameInput ? nameInput.value : '').trim();
            const note = (document.getElementById('inputNote')?.value || '').trim();

            if (!name || !addr || !phone) {
                showToast('Harap isi Nama, Nomor Telepon, dan Alamat Pengiriman!', true);
                return;
            }

            const mainPayment = document.querySelector('input[name="payment"]:checked');
            if (!mainPayment) {
                showToast('Harap pilih metode pembayaran utama!', true);
                return;
            }

            let finalMethod = mainPayment.value;
            if (finalMethod === 'Bank Transfer') {
                const subBank = document.querySelector('input[name="sub_bank"]:checked');
                if (!subBank) {
                    showToast('Harap pilih bank tujuan (BCA, Mandiri, BNI, atau BRI)!', true);
                    return;
                }
                finalMethod = `Bank Transfer (${subBank.value})`;
            }

            const res = Store.createOrder({
                mode,
                alamat_pengiriman: addr,
                catatan: note,
                ongkir: selectedCourier.cost,
                kurir: `${selectedCourier.name} (${selectedCourier.eta})`,
                metode_pembayaran: finalMethod
            });

            if (!res.ok) {
                showToast(res.error, true);
                return;
            }

            await Store.waitForSync();

            if (res.isCOD) {
                Store.setFlash('success', 'Pesanan COD berhasil dibuat dan sedang diproses toko.');
                window.location.href = `order-success.html?order_id=${res.order.id}`;
            } else {
                window.location.href = `payment.html?order_id=${res.order.id}`;
            }
        };
    }

    // Enhance invoice.html (reads ?order_id=... and displays full order details)
    async function enhanceInvoicePage() {
        const invContent = document.getElementById('invoice-content');
        if (!invContent) return;

        const params = new URLSearchParams(window.location.search);
        const orderId = Number(params.get('order_id') || 0);
        const isAdmin = Store.isAdminLoggedIn();
        const user = Store.getCurrentUser();

        if (!orderId) return; // keep fallback behavior if opened without query param

        if (!isAdmin && !user) {
            window.location.href = 'login.html?redirect=' + encodeURIComponent('invoice.html?order_id=' + orderId);
            return;
        }

        let order = Store.getOrderById(orderId);
        if (!order && Store.isSupabaseEnabled()) {
            await Store.syncFromSupabase();
            order = Store.getOrderById(orderId);
        }

        if (!order) {
            alert('Pesanan tidak ditemukan.');
            window.location.href = isAdmin ? 'admin/orders.html' : 'orders.html';
            return;
        }

        if (!isAdmin && order.user_id !== user.id) {
            alert('Akses ditolak.');
            window.location.href = 'orders.html';
            return;
        }

        document.getElementById('invName').textContent = order.user_nama;
        document.getElementById('invPhone').textContent = order.user_hp;
        document.getElementById('invAddress').textContent = order.alamat_pengiriman;
        document.getElementById('invId').textContent = order.invoice;
        document.getElementById('invDate').textContent = Store.formatDateTimeID(order.tanggal);

        const statusStrong = document.querySelector('.details-col.text-right p strong');
        if (statusStrong) {
            if (order.status_pembayaran === 'Pembayaran Berhasil') statusStrong.textContent = 'PAID';
            else if (order.status_pembayaran === 'Gagal') statusStrong.textContent = 'FAILED';
            else if (order.status_pembayaran === 'Kadaluarsa') statusStrong.textContent = 'EXPIRED';
            else if (order.status_pembayaran === 'Dibatalkan' || order.status_pesanan === 'Dibatalkan') statusStrong.textContent = 'CANCELLED';
            else statusStrong.textContent = 'UNPAID';
        }

        // Update back button to appropriate destination
        const backBtn = document.querySelector('.action-container a.btn');
        if (backBtn) {
            backBtn.href = isAdmin ? `admin/order-detail.html?id=${order.id}` : 'orders.html';
            backBtn.textContent = isAdmin ? 'Back to Admin' : 'Riwayat Pesanan';
        }

        const tbody = document.getElementById('invItems');
        tbody.innerHTML = '';
        order.items.forEach(item => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${Store.escapeHtml(item.nama_produk)}</strong></td>
                <td class="text-center">${item.jumlah}</td>
                <td class="text-right">${Store.formatRupiah(item.harga)}</td>
                <td class="text-right">${Store.formatRupiah(item.subtotal)}</td>
            `;
            tbody.appendChild(tr);
        });

        document.getElementById('invSubtotal').textContent = Store.formatRupiah(order.total_harga);
        const shipLabel = document.querySelector('.total-box .total-row:nth-child(2) span:first-child');
        if (shipLabel) shipLabel.textContent = `Shipping (${order.kurir || 'Reguler'})`;
        const shipSpan = document.querySelector('.total-box .total-row:nth-child(2) span:last-child');
        if (shipSpan) shipSpan.textContent = Store.formatRupiah(order.ongkir);
        document.getElementById('invTotal').textContent = Store.formatRupiah(order.total_pembayaran);

        // Update PDF & WhatsApp functions to use current order
        global.downloadPDF = async function () {
            if (typeof html2pdf === 'undefined') {
                window.print();
                return;
            }
            try {
                const opt = {
                    margin: 0.4,
                    filename: `Invoice_IARH_FUME_${order.invoice}.pdf`,
                    image: { type: 'jpeg', quality: 0.98 },
                    html2canvas: { scale: 2, useCORS: true },
                    jsPDF: { unit: 'in', format: 'a4', orientation: 'portrait' }
                };
                await html2pdf().set(opt).from(invContent).save();
            } catch (err) {
                window.print();
            }
        };

        global.sendToWhatsApp = function () {
            const phone = '6281234567890';
            let text = `Halo IARH FUMÉ, saya ingin konfirmasi pesanan:\n\n`;
            text += `*Order ID:* ${order.invoice}\n`;
            text += `*Nama:* ${order.user_nama}\n`;
            text += `*Kurir:* ${order.kurir || 'Reguler'}\n`;
            text += `*Metode:* ${order.metode_pembayaran}\n`;
            text += `*Total Pembayaran:* ${Store.formatRupiah(order.total_pembayaran)}\n\n`;
            text += `Terima kasih.`;
            window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank');
        };
    }

    document.addEventListener('DOMContentLoaded', () => {
        enhanceNavbar();
        enhanceFooter();
        renderFlashBanner();
        enhanceHomeCollection();
        enhanceStaticProductPage();
        enhanceCartPage();
        enhanceCheckoutPage();
        enhanceInvoicePage();
    });

    global.addEventListener('iarh:synced', () => {
        enhanceNavbar();
        enhanceHomeCollection();
        enhanceStaticProductPage();
    });

    global.IarhUI = {
        showToast,
        openConfirmModal,
        handleAddToCart,
        handleBuyNow,
        renderReviewsSection,
        updateCartBadge
    };
})(window);
