/**
 * IARH FUMÉ - Client-Side Database & Business Logic Engine (localStorage)
 * Pure HTML / CSS / JS equivalent of Tanaman Mini's backend database & helpers.
 */
(function (global) {
    'use strict';

    const DB_KEY = 'iarh_fume_db_v2';
    const LEGACY_DB_KEY = 'iarh_fume_db_v1';
    const SESSION_KEY = 'iarh_fume_session_v1';

    // =========================================================================
    // KONFIGURASI SUPABASE (Opsional — isi setelah membuat project di Supabase)
    // Jika dibiarkan kosong (''), aplikasi berjalan lokal menggunakan localStorage.
    // =========================================================================
    const SUPABASE_CONFIG = Object.assign({
        url: 'https://nuckprycbbmnxgqqkihu.supabase.co',      // Contoh: 'https://xxxxxxxxxxxx.supabase.co'
        anonKey: 'sb_publishable_elawmafk839R7Nt78iEDNg_2tXGB7Gs'   // Contoh: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'
    }, global.IarhSupabaseConfig || {});

    function isSupabaseEnabled() {
        return Boolean(SUPABASE_CONFIG.url && SUPABASE_CONFIG.anonKey && typeof global.fetch === 'function');
    }

    function sbHeaders(extra = {}) {
        const headers = {
            apikey: SUPABASE_CONFIG.anonKey,
            'Content-Type': 'application/json'
        };
        // Legacy anon keys (eyJ...) are JWTs and use Bearer auth; new sb_publishable_ keys must only use apikey.
        if (SUPABASE_CONFIG.anonKey && SUPABASE_CONFIG.anonKey.startsWith('eyJ')) {
            headers.Authorization = `Bearer ${SUPABASE_CONFIG.anonKey}`;
        }
        return Object.assign(headers, extra);
    }

    const pendingSyncs = new Set();
    let lastSyncError = null;

    function trackSync(promise) {
        pendingSyncs.add(promise);
        promise.finally(() => pendingSyncs.delete(promise));
        return promise;
    }

    async function sbFetch(table, query = '') {
        const res = await global.fetch(`${SUPABASE_CONFIG.url.replace(/\/$/, '')}/rest/v1/${table}${query}`, {
            headers: sbHeaders()
        });
        if (!res.ok) throw new Error(`Supabase fetch ${table} failed (${res.status})`);
        return res.json();
    }

    function sbRequest(table, method, body = null, query = '', extraHeaders = {}, onSuccess = null) {
        if (!isSupabaseEnabled()) return Promise.resolve(null);
        const p = (async () => {
            try {
                lastSyncError = null;
                const res = await global.fetch(`${SUPABASE_CONFIG.url.replace(/\/$/, '')}/rest/v1/${table}${query}`, {
                    method,
                    headers: sbHeaders(extraHeaders),
                    body: body ? JSON.stringify(body) : undefined,
                    keepalive: true
                });
                const text = await res.text().catch(() => '');
                if (!res.ok) {
                    lastSyncError = `Supabase ${method} ${table} gagal (${res.status}): ${text}`;
                    console.warn('[IARH Supabase]', lastSyncError);
                    return null;
                }
                const data = text ? JSON.parse(text) : null;
                if (typeof onSuccess === 'function') onSuccess(data);
                return data;
            } catch (err) {
                lastSyncError = err.message;
                console.warn('[IARH Supabase Sync]', err.message);
                return null;
            }
        })();
        return trackSync(p);
    }

    function pad2(n) {
        return String(n).padStart(2, '0');
    }

    function toLocalDateStr(date) {
        const d = date instanceof Date ? date : new Date(date);
        return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
    }

    function toLocalDateTimeStr(date) {
        const d = date instanceof Date ? date : new Date(date);
        return `${toLocalDateStr(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
    }

    function daysAgoDateTime(daysAgo, hour = 10, min = 30) {
        const d = new Date();
        d.setDate(d.getDate() - daysAgo);
        d.setHours(hour, min, 0, 0);
        return toLocalDateTimeStr(d);
    }

    function createSeedData() {
        const categories = [
            { id: 1, nama_kategori: 'Woody & Earthy', slug: 'woody-earthy', icon: 'fa-tree' },
            { id: 2, nama_kategori: 'Floral & Soft', slug: 'floral-soft', icon: 'fa-spa' },
            { id: 3, nama_kategori: 'Warm & Amber', slug: 'warm-amber', icon: 'fa-fire-flame-curved' },
            { id: 4, nama_kategori: 'Fresh & Minimal', slug: 'fresh-minimal', icon: 'fa-wind' },
            { id: 5, nama_kategori: 'Sweet & Modern', slug: 'sweet-modern', icon: 'fa-sparkles' }
        ];

        const products = [
            {
                id: 1,
                category_id: 1,
                nama_produk: 'Black Steel',
                tag: 'Woody · Earthy · Masculine',
                deskripsi: 'Black Steel adalah wangi maskulin yang memadukan aroma kayu pekat dan nuansa tanah yang dalam. Menghasilkan karakter kuat namun tetap elegan, cocok untuk pria yang ingin tampil percaya diri dan berkesan.',
                notes: {
                    top: 'Black Pepper, Cedarwood',
                    heart: 'Dry Wood, Smoked Resin',
                    base: 'Earthy Musk, Dark Amber'
                },
                harga_modal: 175000,
                harga_jual: 299000,
                stok: 0,
                foto: 'img/p1 polos.png',
                foto_hover: 'img/p1.png',
                page_url: 'blacksteel.html',
                rating: 0.0,
                created_at: daysAgoDateTime(30, 9, 0)
            },
            {
                id: 2,
                category_id: 5,
                nama_produk: 'Joopi',
                tag: 'Dark · Bold · Modern',
                deskripsi: 'Joopi adalah aroma modern yang kuat dan berani. Perpaduan nuansa gelap, segar, dan penuh karakter memberikan kesan misterius namun tetap elegan. Cocok untuk digunakan saat malam hari maupun acara khusus.',
                notes: {
                    top: 'Citrus Spice, Dark Fresh Notes',
                    heart: 'Amber Resin, Aromatic Woods',
                    base: 'Musk, Deep Balsamic Accord'
                },
                harga_modal: 205000,
                harga_jual: 349000,
                stok: 0,
                foto: 'img/p2 polos.png',
                foto_hover: 'img/p2.png',
                page_url: 'joopi.html',
                rating: 0.0,
                created_at: daysAgoDateTime(29, 9, 0)
            },
            {
                id: 3,
                category_id: 2,
                nama_produk: 'Fragrance',
                tag: 'Soft Floral · Clean Elegance',
                deskripsi: 'Fragrance adalah pilihan wangi lembut dengan nuansa floral bersih yang elegan. Diracik untuk memberikan kesan ringan, menenangkan, dan menyegarkan, cocok digunakan kapan saja untuk tampilan yang rapi dan modern.',
                notes: {
                    top: 'Lily, White Petals',
                    heart: 'Rose, Peony Blossom',
                    base: 'Clean Musk, Soft Woods'
                },
                harga_modal: 170000,
                harga_jual: 299000,
                stok: 0,
                foto: 'img/p3 polos.png',
                foto_hover: 'img/p3.png',
                page_url: 'fragrance.html',
                rating: 0.0,
                created_at: daysAgoDateTime(28, 9, 0)
            },
            {
                id: 4,
                category_id: 3,
                nama_produk: 'Caden',
                tag: 'Warm · Smooth · Elegant',
                deskripsi: 'Caden adalah aroma hangat yang halus dan elegan dengan perpaduan amber, vanilla lembut, dan sentuhan kayu yang creamy. Aromanya memberikan kesan mewah, dewasa, dan menenangkan—cocok dipakai siang maupun malam.',
                notes: {
                    top: 'Soft Citrus, Warm Spice',
                    heart: 'Creamy Vanilla, Smooth Amber',
                    base: 'Woody Musk, Deep Warm Notes'
                },
                harga_modal: 235000,
                harga_jual: 399000,
                stok: 0,
                foto: 'img/p4 polos.png',
                foto_hover: 'img/p4.png',
                page_url: 'caden.html',
                rating: 0.0,
                created_at: daysAgoDateTime(27, 9, 0)
            },
            {
                id: 5,
                category_id: 3,
                nama_produk: 'Tobak',
                tag: 'Warm · Creamy · Elegant',
                deskripsi: 'Tobak adalah aroma hangat yang creamy dengan sentuhan tembakau manis dan kayu lembut. Wangi yang halus dan elegan ini memberikan kesan mewah, lembut, dan sangat nyaman digunakan pada suasana santai maupun acara malam.',
                notes: {
                    top: 'Soft Tobacco Leaf, Sweet Spice',
                    heart: 'Creamy Vanilla, Mild Honey',
                    base: 'Warm Woods, Deep Musk'
                },
                harga_modal: 200000,
                harga_jual: 349000,
                stok: 0,
                foto: 'img/p5 polos.png',
                foto_hover: 'img/p5.png',
                page_url: 'Tobak.html',
                rating: 0.0,
                created_at: daysAgoDateTime(26, 9, 0)
            },
            {
                id: 6,
                category_id: 5,
                nama_produk: 'Vanilla Blooms',
                tag: 'Sweet · Floral · Smooth',
                deskripsi: 'Vanilla Blooms adalah kombinasi manis lembut dari vanilla premium yang dipadukan dengan kelopak bunga putih segar. Aromanya creamy, halus, dan feminin, memberikan kesan elegan yang tenang namun tetap memikat.',
                notes: {
                    top: 'White Flowers, Soft Citrus',
                    heart: 'Creamy Vanilla, Jasmine Petals',
                    base: 'Amber Sweetness, Warm Musk'
                },
                harga_modal: 165000,
                harga_jual: 289000,
                stok: 0,
                foto: 'img/p6 polos.png',
                foto_hover: 'img/p6.png',
                page_url: 'Vanilla blooms.html',
                rating: 0.0,
                created_at: daysAgoDateTime(25, 9, 0)
            },
            {
                id: 7,
                category_id: 2,
                nama_produk: 'La Tulipe',
                tag: 'Floral · Clean · Soft',
                deskripsi: 'La Tulipe menghadirkan aroma bunga tulip segar yang lembut, bersih, dan feminin. Sentuhan floral yang halus menciptakan suasana elegan dan menenangkan, cocok untuk digunakan setiap hari.',
                notes: {
                    top: 'Fresh Tulip, Green Notes',
                    heart: 'Soft White Floral, Light Rose',
                    base: 'Clean Musk, Light Powder'
                },
                harga_modal: 180000,
                harga_jual: 310000,
                stok: 0,
                foto: 'img/p7 polos.png',
                foto_hover: 'img/p7.png',
                page_url: 'La Tulipe.html',
                rating: 0.0,
                created_at: daysAgoDateTime(24, 9, 0)
            },
            {
                id: 8,
                category_id: 4,
                nama_produk: 'Blank Me',
                tag: 'Soft · Fresh · Minimal',
                deskripsi: 'Blank Me adalah aroma minimalis yang lembut, bersih, dan simple. Tidak terlalu manis dan tidak terlalu kuat — dibuat untuk kamu yang suka wangi subtle, fresh, dan effortless.',
                notes: {
                    top: 'Clean Citrus, Soft Green Notes',
                    heart: 'Light Floral, Airy Mist',
                    base: 'Soft Musk, Gentle Powder'
                },
                harga_modal: 170000,
                harga_jual: 299000,
                stok: 0,
                foto: 'img/p8 polos.png',
                foto_hover: 'img/p8.png',
                page_url: 'blank me.html',
                rating: 0.0,
                created_at: daysAgoDateTime(23, 9, 0)
            },
            {
                id: 9,
                category_id: 4,
                nama_produk: 'Bassalt',
                tag: 'Mineral · Fresh · Deep',
                deskripsi: 'Bassalt terinspirasi dari aroma batu mineral yang basah dan alami. Wangi segar, dingin, dan bersih menciptakan kesan maskulin elegan tanpa harus terlalu kuat. Ideal untuk kamu yang suka wangi modern dan berkarakter.',
                notes: {
                    top: 'Cold Citrus, Mineral Mist',
                    heart: 'Metallic Green, Wet Earth',
                    base: 'Soft Musk, Deep Woods'
                },
                harga_modal: 185000,
                harga_jual: 320000,
                stok: 0,
                foto: 'img/p9 polos.png',
                foto_hover: 'img/p9.png',
                page_url: 'bassalt.html',
                rating: 0.0,
                created_at: daysAgoDateTime(22, 9, 0)
            },
            {
                id: 10,
                category_id: 3,
                nama_produk: 'Vela',
                tag: 'Warm · Bright · Smooth',
                deskripsi: 'Vela menghadirkan aroma hangat yang cerah dan menenangkan. Kombinasi floral-amber yang halus menciptakan wangi lembut yang elegan tanpa terasa terlalu kuat. Cocok untuk penggunaan harian.',
                notes: {
                    top: 'Bright Citrus, Floral Mist',
                    heart: 'Smooth Amber, Soft Blossom',
                    base: 'Warm Musk, Gentle Woods'
                },
                harga_modal: 230000,
                harga_jual: 399000,
                stok: 0,
                foto: 'img/p10 polos.png',
                foto_hover: 'img/p10.png',
                page_url: 'Vela.html',
                rating: 0.0,
                created_at: daysAgoDateTime(21, 9, 0)
            },
            {
                id: 11,
                category_id: 2,
                nama_produk: 'Tarim Rose',
                tag: 'Floral · Soft · Clean',
                deskripsi: 'Tarim Rose menghadirkan aroma mawar lembut yang bersih dan segar. Tidak terlalu manis, tetapi tetap feminin dan halus. Wangi ini cocok untuk penggunaan harian, memberikan kesan bersih, rapi, dan natural.',
                notes: {
                    top: 'Fresh Rose, Light Citrus',
                    heart: 'Pink Petals, Soft Green Notes',
                    base: 'Clean Musk, Soft Powder'
                },
                harga_modal: 110000,
                harga_jual: 199000,
                stok: 0,
                foto: 'img/p11 polos.png',
                foto_hover: 'img/p11.png',
                page_url: 'tarim.html',
                rating: 0.0,
                created_at: daysAgoDateTime(20, 9, 0)
            },
            {
                id: 12,
                category_id: 4,
                nama_produk: 'Sadonaso',
                tag: 'Fresh · Clean · Modern',
                deskripsi: 'Sadonaso menghadirkan kesegaran modern yang lembut dan bersih. Aromanya tidak terlalu tajam, tidak terlalu manis—pas untuk kamu yang ingin tampil netral, minimalis, dan tetap wangi sepanjang hari.',
                notes: {
                    top: 'Fresh Citrus, Clean Air Notes',
                    heart: 'Light Floral, Dew Mist',
                    base: 'Soft Musk, Gentle Woods'
                },
                harga_modal: 140000,
                harga_jual: 249000,
                stok: 0,
                foto: 'img/p12 polos.png',
                foto_hover: 'img/p12.png',
                page_url: 'sadonaso.html',
                rating: 0.0,
                created_at: daysAgoDateTime(19, 9, 0)
            },
            {
                id: 13,
                category_id: 3,
                nama_produk: 'Dolke & Gabana',
                tag: 'Lux · Bold · Elegant',
                deskripsi: 'Dolke & Gabana menghadirkan aroma mewah yang tegas dan elegan. Perpaduan floral, amber, dan musk menghadirkan karakter premium yang intens namun tetap smooth. Wangi ini cocok untuk acara penting.',
                notes: {
                    top: 'Citrus Zest, Spicy Floral',
                    heart: 'Amber Warmth, Rich Blossoms',
                    base: 'Deep Musk, Soft Woods'
                },
                harga_modal: 295000,
                harga_jual: 499000,
                stok: 0,
                foto: 'img/p13 polos.png',
                foto_hover: 'img/p13.png',
                page_url: 'dolke.html',
                rating: 0.0,
                created_at: daysAgoDateTime(18, 9, 0)
            },
            {
                id: 14,
                category_id: 5,
                nama_produk: 'Dolce Travel Size',
                tag: 'Sweet · Soft · Modern',
                deskripsi: 'Dolce adalah aroma manis lembut yang modern dan nyaman digunakan sepanjang hari. Perpaduan fruity-floral yang halus membuatnya terasa ringan, segar, namun tetap memberikan karakter yang feminin dan charming.',
                notes: {
                    top: 'Sweet Berries, Soft Citrus',
                    heart: 'Light Floral, Fresh Petals',
                    base: 'Creamy Musk, Warm Powder'
                },
                harga_modal: 145000,
                harga_jual: 259000,
                stok: 0,
                foto: 'img/p14 polos.png',
                foto_hover: 'img/p14.png',
                page_url: 'dolce.html',
                rating: 0.0,
                created_at: daysAgoDateTime(17, 9, 0)
            },
            {
                id: 15,
                category_id: 1,
                nama_produk: 'Harmes',
                tag: 'Rich · Lux · Deep',
                deskripsi: 'Harmes adalah parfum mewah dengan karakter dalam dan elegan. Memadukan nuansa amber pekat, kayu hangat, dan musk halus. Aromanya intens, premium, dan tahan lama, cocok untuk acara formal.',
                notes: {
                    top: 'Dark Citrus, Spiced Amber',
                    heart: 'Rich Woods, Warm Resin',
                    base: 'Deep Musk, Smoky Sweetness'
                },
                harga_modal: 540000,
                harga_jual: 899000,
                stok: 0,
                foto: 'img/p15 polos.png',
                foto_hover: 'img/p15.png',
                page_url: 'harmes.html',
                rating: 0.0,
                created_at: daysAgoDateTime(16, 9, 0)
            }
        ];

        const admins = [
            {
                id: 1,
                username: 'admin',
                password: 'admin123',
                nama: 'Administrator IARH FUMÉ',
                created_at: daysAgoDateTime(30, 8, 0)
            }
        ];

        // Akun pembeli, transaksi pesanan, keranjang, dan ulasan dikosongkan sejak awal
        const users = [];
        const orders = [];
        const order_details = [];
        const reviews = [];

        const db = {
            categories,
            products,
            admins,
            users,
            carts: [], // { id, user_id, product_id, jumlah }
            orders,
            order_details,
            reviews,
            nextId: {
                categories: 6,
                products: 16,
                admins: 2,
                users: 1,
                carts: 1,
                orders: 1,
                order_details: 1,
                reviews: 1
            }
        };

        // Ensure product ratings accurately mirror seeded reviews
        syncAllProductRatingsInDb(db);
        return db;
    }

    function syncAllProductRatingsInDb(db) {
        db.products.forEach(p => {
            const revs = db.reviews.filter(r => r.product_id === p.id);
            if (revs.length === 0) {
                p.rating = 0.0;
            } else {
                const avg = revs.reduce((s, r) => s + Number(r.rating), 0) / revs.length;
                p.rating = Math.round(avg * 10) / 10;
            }
        });
    }

    function loadDB() {
        try {
            if (localStorage.getItem(LEGACY_DB_KEY)) {
                localStorage.removeItem(LEGACY_DB_KEY);
            }
            const raw = localStorage.getItem(DB_KEY);
            if (!raw) {
                const seed = createSeedData();
                saveDB(seed);
                return seed;
            }
            const parsed = JSON.parse(raw);
            if (!parsed || !Array.isArray(parsed.products)) {
                const seed = createSeedData();
                saveDB(seed);
                return seed;
            }
            // Clear stale user session if user no longer exists
            const s = getSession();
            if (s.user_id && !(parsed.users || []).some(u => u.id === Number(s.user_id))) {
                delete s.user_id;
                delete s.user_nama;
                delete s.user_email;
                delete s.buy_now_item;
                saveSession(s);
            }
            return parsed;
        } catch (e) {
            const seed = createSeedData();
            saveDB(seed);
            return seed;
        }
    }

    function saveDB(db) {
        localStorage.setItem(DB_KEY, JSON.stringify(db));
    }

    function getSession() {
        try {
            const raw = localStorage.getItem(SESSION_KEY);
            return raw ? JSON.parse(raw) : {};
        } catch (e) {
            return {};
        }
    }

    function saveSession(session) {
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }

    function nextId(db, table) {
        if (!db.nextId) db.nextId = {};
        const val = db.nextId[table] || 1;
        db.nextId[table] = val + 1;
        return val;
    }

    function formatRupiah(num) {
        return 'Rp ' + Math.round(Number(num) || 0).toLocaleString('id-ID');
    }

    function formatDateID(dateStr) {
        if (!dateStr) return '-';
        const d = new Date(dateStr.replace(' ', 'T'));
        if (isNaN(d.getTime())) return dateStr;
        return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    }

    function formatDateTimeID(dateStr) {
        if (!dateStr) return '-';
        const d = new Date(dateStr.replace(' ', 'T'));
        if (isNaN(d.getTime())) return dateStr;
        const datePart = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
        const timePart = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
        return `${datePart}, ${timePart} WIB`;
    }

    function escapeHtml(str) {
        return String(str ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function setFlash(type, message) {
        const s = getSession();
        s.flash = { type, message };
        saveSession(s);
    }

    function popFlash() {
        const s = getSession();
        const flash = s.flash || null;
        if (flash) {
            delete s.flash;
            saveSession(s);
        }
        return flash;
    }

    const Store = {
        formatRupiah,
        formatDateID,
        formatDateTimeID,
        escapeHtml,
        toLocalDateStr,
        toLocalDateTimeStr,
        setFlash,
        popFlash,

        // Auth State
        isUserLoggedIn() {
            return Boolean(this.getCurrentUser());
        },

        isAdminLoggedIn() {
            return Boolean(this.getCurrentAdmin());
        },

        getCurrentUser() {
            const s = getSession();
            if (!s.user_id || s.admin_id) return null;
            const db = loadDB();
            return db.users.find(u => u.id === Number(s.user_id)) || null;
        },

        getCurrentAdmin() {
            const s = getSession();
            if (!s.admin_id) return null;
            const db = loadDB();
            return db.admins.find(a => a.id === Number(s.admin_id)) || null;
        },

        loginUser(email, password) {
            const db = loadDB();
            const cleanEmail = String(email || '').trim().toLowerCase();
            const user = db.users.find(u => u.email.toLowerCase() === cleanEmail && u.password === password);
            if (!user) {
                return { ok: false, error: 'Email atau password yang Anda masukkan salah.' };
            }
            const s = getSession();
            delete s.admin_id;
            delete s.admin_username;
            delete s.admin_nama;
            s.user_id = user.id;
            s.user_nama = user.nama;
            s.user_email = user.email;
            saveSession(s);
            return { ok: true, user };
        },

        registerUser({ nama, email, no_hp, alamat, password, konfirmasi_password }) {
            const errors = [];
            const cleanNama = String(nama || '').trim();
            const cleanEmail = String(email || '').trim().toLowerCase();
            const cleanHp = String(no_hp || '').trim();
            const cleanAlamat = String(alamat || '').trim();

            if (!cleanNama) errors.push('Nama lengkap wajib diisi.');
            if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) errors.push('Email valid wajib diisi.');
            if (!cleanHp) errors.push('Nomor HP wajib diisi.');
            if (!cleanAlamat) errors.push('Alamat pengiriman wajib diisi.');
            if (!password || password.length < 6) errors.push('Password minimal 6 karakter.');
            if (password !== konfirmasi_password) errors.push('Konfirmasi password tidak cocok.');

            if (errors.length > 0) return { ok: false, errors };

            const db = loadDB();
            if (db.users.some(u => u.email.toLowerCase() === cleanEmail)) {
                return { ok: false, errors: ['Email sudah digunakan. Silakan gunakan email lain atau login.'] };
            }

            const newUser = {
                id: nextId(db, 'users'),
                nama: cleanNama,
                email: cleanEmail,
                password,
                no_hp: cleanHp,
                alamat: cleanAlamat,
                role: 'user',
                created_at: toLocalDateTimeStr(new Date())
            };
            db.users.push(newUser);
            saveDB(db);

            const s = getSession();
            delete s.admin_id;
            delete s.admin_username;
            delete s.admin_nama;
            s.user_id = newUser.id;
            s.user_nama = newUser.nama;
            s.user_email = newUser.email;
            saveSession(s);

            sbRequest('users', 'POST', {
                nama: newUser.nama,
                email: newUser.email,
                password: newUser.password,
                no_hp: newUser.no_hp,
                alamat: newUser.alamat,
                role: newUser.role
            }, '', { Prefer: 'return=representation' }, (rows) => {
                if (Array.isArray(rows) && rows[0] && rows[0].id) {
                    const remoteId = Number(rows[0].id);
                    const curDb = loadDB();
                    const localUser = curDb.users.find(u => u.email.toLowerCase() === newUser.email.toLowerCase());
                    if (localUser) {
                        localUser.id = remoteId;
                        curDb.nextId.users = Math.max(curDb.nextId.users || 1, remoteId + 1);
                        saveDB(curDb);
                    }
                    const curSess = getSession();
                    if (curSess.user_email === newUser.email) {
                        curSess.user_id = remoteId;
                        saveSession(curSess);
                    }
                }
            });

            return { ok: true, user: newUser };
        },

        updateUserProfile(userId, { nama, no_hp, alamat }) {
            const cleanNama = String(nama || '').trim();
            const cleanHp = String(no_hp || '').trim();
            const cleanAlamat = String(alamat || '').trim();
            if (!cleanNama || !cleanHp || !cleanAlamat) {
                return { ok: false, error: 'Nama, nomor HP, dan alamat tidak boleh kosong.' };
            }
            const db = loadDB();
            const user = db.users.find(u => u.id === Number(userId));
            if (!user) return { ok: false, error: 'User tidak ditemukan.' };
            user.nama = cleanNama;
            user.no_hp = cleanHp;
            user.alamat = cleanAlamat;
            saveDB(db);
            sbRequest('users', 'PATCH', { nama: cleanNama, no_hp: cleanHp, alamat: cleanAlamat }, `?id=eq.${user.id}`);

            const s = getSession();
            if (s.user_id === user.id) {
                s.user_nama = cleanNama;
                saveSession(s);
            }
            return { ok: true, user };
        },

        changeUserPassword(userId, oldPassword, newPassword, confirmPassword) {
            const db = loadDB();
            const user = db.users.find(u => u.id === Number(userId));
            if (!user) return { ok: false, error: 'User tidak ditemukan.' };
            if (user.password !== oldPassword) return { ok: false, error: 'Password lama Anda tidak cocok.' };
            if (!newPassword || newPassword.length < 6) return { ok: false, error: 'Password baru minimal 6 karakter.' };
            if (newPassword !== confirmPassword) return { ok: false, error: 'Konfirmasi password baru tidak cocok.' };
            user.password = newPassword;
            saveDB(db);
            sbRequest('users', 'PATCH', { password: newPassword }, `?id=eq.${user.id}`);
            return { ok: true };
        },

        logoutUser() {
            const s = getSession();
            delete s.user_id;
            delete s.user_nama;
            delete s.user_email;
            delete s.buy_now_item;
            saveSession(s);
        },

        loginAdmin(username, password) {
            const db = loadDB();
            const cleanUser = String(username || '').trim();
            const admin = db.admins.find(a => a.username === cleanUser && a.password === password);
            if (!admin) {
                return { ok: false, error: 'Username atau password admin salah.' };
            }
            const s = getSession();
            delete s.user_id;
            delete s.user_nama;
            delete s.user_email;
            delete s.buy_now_item;
            s.admin_id = admin.id;
            s.admin_username = admin.username;
            s.admin_nama = admin.nama;
            saveSession(s);
            return { ok: true, admin };
        },

        logoutAdmin() {
            const s = getSession();
            delete s.admin_id;
            delete s.admin_username;
            delete s.admin_nama;
            saveSession(s);
        },

        logoutAll() {
            saveSession({});
        },

        updateAdminProfile(adminId, { nama, username }) {
            const cleanNama = String(nama || '').trim();
            const cleanUsername = String(username || '').trim();
            if (!cleanNama || !cleanUsername) {
                return { ok: false, error: 'Nama dan username tidak boleh kosong.' };
            }
            const db = loadDB();
            if (db.admins.some(a => a.username === cleanUsername && a.id !== Number(adminId))) {
                return { ok: false, error: 'Username sudah dipakai oleh akun lain.' };
            }
            const admin = db.admins.find(a => a.id === Number(adminId));
            if (!admin) return { ok: false, error: 'Admin tidak ditemukan.' };
            admin.nama = cleanNama;
            admin.username = cleanUsername;
            saveDB(db);
            sbRequest('admins', 'PATCH', { nama: cleanNama, username: cleanUsername }, `?id=eq.${admin.id}`);

            const s = getSession();
            if (s.admin_id === admin.id) {
                s.admin_nama = cleanNama;
                s.admin_username = cleanUsername;
                saveSession(s);
            }
            return { ok: true, admin };
        },

        changeAdminPassword(adminId, oldPassword, newPassword, confirmPassword) {
            const db = loadDB();
            const admin = db.admins.find(a => a.id === Number(adminId));
            if (!admin) return { ok: false, error: 'Admin tidak ditemukan.' };
            if (admin.password !== oldPassword) return { ok: false, error: 'Password lama admin tidak cocok.' };
            if (!newPassword || newPassword.length < 6) return { ok: false, error: 'Password baru minimal 6 karakter.' };
            if (newPassword !== confirmPassword) return { ok: false, error: 'Konfirmasi password baru tidak cocok.' };
            admin.password = newPassword;
            saveDB(db);
            sbRequest('admins', 'PATCH', { password: newPassword }, `?id=eq.${admin.id}`);
            return { ok: true };
        },

        // Categories
        getCategories() {
            return loadDB().categories.slice();
        },

        // Products
        getProducts(filters = {}) {
            const db = loadDB();
            let list = db.products.map(p => {
                const cat = db.categories.find(c => c.id === p.category_id);
                return {
                    ...p,
                    nama_kategori: cat ? cat.nama_kategori : 'Signature',
                    cat_slug: cat ? cat.slug : 'signature'
                };
            });

            if (filters.q) {
                const q = filters.q.toLowerCase();
                list = list.filter(p =>
                    p.nama_produk.toLowerCase().includes(q) ||
                    p.deskripsi.toLowerCase().includes(q) ||
                    (p.tag || '').toLowerCase().includes(q)
                );
            }

            if (filters.category) {
                list = list.filter(p => p.cat_slug === filters.category);
            }

            if (filters.category_id && Number(filters.category_id) > 0) {
                list = list.filter(p => p.category_id === Number(filters.category_id));
            }

            switch (filters.sort) {
                case 'price_low':
                    list.sort((a, b) => a.harga_jual - b.harga_jual);
                    break;
                case 'price_high':
                    list.sort((a, b) => b.harga_jual - a.harga_jual);
                    break;
                case 'rating':
                    list.sort((a, b) => b.rating - a.rating || b.id - a.id);
                    break;
                case 'name':
                    list.sort((a, b) => a.nama_produk.localeCompare(b.nama_produk));
                    break;
                case 'id_asc':
                    list.sort((a, b) => a.id - b.id);
                    break;
                case 'latest':
                default:
                    list.sort((a, b) => b.id - a.id);
                    break;
            }
            return list;
        },

        getProductById(id) {
            const db = loadDB();
            const p = db.products.find(pr => pr.id === Number(id));
            if (!p) return null;
            const cat = db.categories.find(c => c.id === p.category_id);
            return {
                ...p,
                nama_kategori: cat ? cat.nama_kategori : 'Signature',
                cat_slug: cat ? cat.slug : 'signature'
            };
        },

        getProductByName(name) {
            const db = loadDB();
            const target = String(name || '').trim().toLowerCase();
            const p = db.products.find(pr => pr.nama_produk.toLowerCase() === target);
            if (!p) return null;
            const cat = db.categories.find(c => c.id === p.category_id);
            return {
                ...p,
                nama_kategori: cat ? cat.nama_kategori : 'Signature',
                cat_slug: cat ? cat.slug : 'signature'
            };
        },

        getProductByPage(filename) {
            const db = loadDB();
            const clean = decodeURIComponent(String(filename || '')).split('/').pop().toLowerCase();
            const p = db.products.find(pr => (pr.page_url || '').toLowerCase() === clean);
            if (!p) return null;
            const cat = db.categories.find(c => c.id === p.category_id);
            return {
                ...p,
                nama_kategori: cat ? cat.nama_kategori : 'Signature',
                cat_slug: cat ? cat.slug : 'signature'
            };
        },

        getProductDetailUrl(product) {
            if (product && product.page_url) {
                return product.page_url;
            }
            return `product-detail.html?id=${product.id}`;
        },

        addProduct(data) {
            const errors = [];
            const nama = String(data.nama_produk || '').trim();
            const categoryId = Number(data.category_id || 0);
            const hargaModal = Number(data.harga_modal || 0);
            const hargaJual = Number(data.harga_jual || 0);
            const stok = Number(data.stok ?? 0);

            if (!nama) errors.push('Nama produk wajib diisi.');
            if (categoryId <= 0) errors.push('Kategori produk wajib dipilih.');
            if (hargaModal <= 0) errors.push('Harga modal harus lebih dari 0.');
            if (hargaJual <= 0) errors.push('Harga jual harus lebih dari 0.');
            if (stok < 0) errors.push('Stok tidak boleh bernilai negatif.');
            if (errors.length > 0) return { ok: false, errors };

            const db = loadDB();
            const prod = {
                id: nextId(db, 'products'),
                category_id: categoryId,
                nama_produk: nama,
                tag: String(data.tag || 'Luxury · Modern · Signature').trim(),
                deskripsi: String(data.deskripsi || '').trim() || 'Parfum koleksi eksklusif IARH FUMÉ.',
                notes: {
                    top: String(data.note_top || 'Bergamot, Fresh Citrus').trim(),
                    heart: String(data.note_heart || 'White Floral, Amber').trim(),
                    base: String(data.note_base || 'Soft Musk, Warm Woods').trim()
                },
                harga_modal: hargaModal,
                harga_jual: hargaJual,
                stok,
                foto: data.foto || 'img/p1 polos.png',
                foto_hover: data.foto_hover || data.foto || 'img/p1.png',
                page_url: '',
                rating: 0.0,
                created_at: toLocalDateTimeStr(new Date())
            };
            db.products.push(prod);
            saveDB(db);
            sbRequest('products', 'POST', {
                category_id: prod.category_id,
                nama_produk: prod.nama_produk,
                tag: prod.tag,
                deskripsi: prod.deskripsi,
                note_top: prod.notes.top,
                note_heart: prod.notes.heart,
                note_base: prod.notes.base,
                harga_modal: prod.harga_modal,
                harga_jual: prod.harga_jual,
                stok: prod.stok,
                foto: prod.foto,
                foto_hover: prod.foto_hover,
                page_url: prod.page_url,
                rating: prod.rating
            }, '', { Prefer: 'return=representation' }, (rows) => {
                if (Array.isArray(rows) && rows[0] && rows[0].id) {
                    const remoteId = Number(rows[0].id);
                    const curDb = loadDB();
                    const localP = curDb.products.find(p => p.id === prod.id);
                    if (localP) {
                        localP.id = remoteId;
                        curDb.nextId.products = Math.max(curDb.nextId.products || 1, remoteId + 1);
                        saveDB(curDb);
                    }
                }
            });
            return { ok: true, product: prod };
        },

        updateProduct(id, data) {
            const errors = [];
            const nama = String(data.nama_produk || '').trim();
            const categoryId = Number(data.category_id || 0);
            const hargaModal = Number(data.harga_modal || 0);
            const hargaJual = Number(data.harga_jual || 0);
            const stok = Number(data.stok ?? 0);

            if (!nama) errors.push('Nama produk wajib diisi.');
            if (categoryId <= 0) errors.push('Kategori produk wajib dipilih.');
            if (hargaModal <= 0) errors.push('Harga modal harus lebih dari 0.');
            if (hargaJual <= 0) errors.push('Harga jual harus lebih dari 0.');
            if (stok < 0) errors.push('Stok tidak boleh bernilai negatif.');
            if (errors.length > 0) return { ok: false, errors };

            const db = loadDB();
            const prod = db.products.find(p => p.id === Number(id));
            if (!prod) return { ok: false, errors: ['Produk tidak ditemukan.'] };

            prod.nama_produk = nama;
            prod.category_id = categoryId;
            if (data.tag !== undefined) prod.tag = String(data.tag || '').trim() || prod.tag;
            prod.deskripsi = String(data.deskripsi || '').trim();
            if (data.note_top !== undefined || data.note_heart !== undefined || data.note_base !== undefined) {
                prod.notes = {
                    top: String(data.note_top || prod.notes?.top || '').trim(),
                    heart: String(data.note_heart || prod.notes?.heart || '').trim(),
                    base: String(data.note_base || prod.notes?.base || '').trim()
                };
            }
            prod.harga_modal = hargaModal;
            prod.harga_jual = hargaJual;
            prod.stok = stok;
            if (data.foto) {
                prod.foto = data.foto;
                if (!prod.foto_hover || prod.foto_hover === prod.foto) {
                    prod.foto_hover = data.foto;
                }
            }
            if (data.foto_hover) {
                prod.foto_hover = data.foto_hover;
            }
            saveDB(db);
            sbRequest('products', 'PATCH', {
                category_id: prod.category_id,
                nama_produk: prod.nama_produk,
                tag: prod.tag,
                deskripsi: prod.deskripsi,
                note_top: prod.notes?.top || '',
                note_heart: prod.notes?.heart || '',
                note_base: prod.notes?.base || '',
                harga_modal: prod.harga_modal,
                harga_jual: prod.harga_jual,
                stok: prod.stok,
                foto: prod.foto,
                foto_hover: prod.foto_hover
            }, `?id=eq.${prod.id}`);
            return { ok: true, product: prod };
        },

        deleteProduct(id) {
            const db = loadDB();
            const prodId = Number(id);
            const usedInOrders = db.order_details.some(od => od.product_id === prodId);
            if (usedInOrders) {
                return { ok: false, error: 'Produk tidak dapat dihapus karena sudah tercatat pada riwayat transaksi pesanan.' };
            }
            db.products = db.products.filter(p => p.id !== prodId);
            db.carts = db.carts.filter(c => c.product_id !== prodId);
            db.reviews = db.reviews.filter(r => r.product_id !== prodId);
            saveDB(db);
            sbRequest('products', 'DELETE', null, `?id=eq.${prodId}`);
            return { ok: true };
        },

        getProductSoldCount(productId) {
            const db = loadDB();
            const validOrders = new Set(
                db.orders
                    .filter(o => o.status_pembayaran === 'Pembayaran Berhasil' || ['Diproses', 'Dikemas', 'Dikirim', 'Selesai'].includes(o.status_pesanan))
                    .map(o => o.id)
            );
            return db.order_details
                .filter(od => od.product_id === Number(productId) && validOrders.has(od.order_id))
                .reduce((sum, od) => sum + Number(od.jumlah), 0);
        },

        // Cart
        getCartItems(userId) {
            if (!userId) return [];
            const db = loadDB();
            return db.carts
                .filter(c => c.user_id === Number(userId))
                .map(c => {
                    const p = db.products.find(pr => pr.id === c.product_id);
                    if (!p) return null;
                    const cat = db.categories.find(ct => ct.id === p.category_id);
                    return {
                        cart_id: c.id,
                        product_id: p.id,
                        nama_produk: p.nama_produk,
                        harga_jual: p.harga_jual,
                        harga_modal: p.harga_modal,
                        stok: p.stok,
                        foto: p.foto,
                        page_url: p.page_url,
                        nama_kategori: cat ? cat.nama_kategori : 'Signature',
                        jumlah: c.jumlah
                    };
                })
                .filter(Boolean)
                .reverse();
        },

        getCartCount() {
            if (this.isAdminLoggedIn() || !this.isUserLoggedIn()) return 0;
            const s = getSession();
            const db = loadDB();
            return db.carts
                .filter(c => c.user_id === Number(s.user_id))
                .reduce((sum, c) => sum + Number(c.jumlah), 0);
        },

        addToCart(productId, qty = 1) {
            if (this.isAdminLoggedIn()) {
                return { ok: false, error: 'Akun Admin tidak dapat melakukan pembelian.', code: 'admin_blocked' };
            }
            if (!this.isUserLoggedIn()) {
                return { ok: false, error: 'Silakan masuk terlebih dahulu.', code: 'auth_required' };
            }
            const s = getSession();
            const db = loadDB();
            const prod = db.products.find(p => p.id === Number(productId));
            if (!prod) return { ok: false, error: 'Produk tidak ditemukan.' };
            if (prod.stok <= 0) return { ok: false, error: `Stok ${prod.nama_produk} sedang habis.` };

            const addQty = Math.max(1, Number(qty) || 1);
            let item = db.carts.find(c => c.user_id === Number(s.user_id) && c.product_id === prod.id);
            if (item) {
                if (item.jumlah + addQty > prod.stok) {
                    return { ok: false, error: `Stok ${prod.nama_produk} hanya tersisa ${prod.stok} pcs.` };
                }
                item.jumlah += addQty;
            } else {
                const finalQty = Math.min(addQty, prod.stok);
                db.carts.push({
                    id: nextId(db, 'carts'),
                    user_id: Number(s.user_id),
                    product_id: prod.id,
                    jumlah: finalQty
                });
            }
            saveDB(db);
            sbRequest('products', 'PATCH', {
                category_id: prod.category_id,
                nama_produk: prod.nama_produk,
                tag: prod.tag,
                deskripsi: prod.deskripsi,
                note_top: prod.notes?.top || '',
                note_heart: prod.notes?.heart || '',
                note_base: prod.notes?.base || '',
                harga_modal: prod.harga_modal,
                harga_jual: prod.harga_jual,
                stok: prod.stok,
                foto: prod.foto,
                foto_hover: prod.foto_hover
            }, `?id=eq.${prod.id}`);
            return { ok: true, product: prod };
        },

        updateCartQty(cartId, delta) {
            const s = getSession();
            if (!s.user_id) return { ok: false };
            const db = loadDB();
            const idx = db.carts.findIndex(c => c.id === Number(cartId) && c.user_id === Number(s.user_id));
            if (idx === -1) return { ok: false };
            const item = db.carts[idx];
            const prod = db.products.find(p => p.id === item.product_id);
            const nextQty = item.jumlah + Number(delta);
            if (nextQty <= 0) {
                db.carts.splice(idx, 1);
            } else if (prod && nextQty > prod.stok) {
                return { ok: false, error: `Maksimal stok tersedia (${prod.stok} pcs).` };
            } else {
                item.jumlah = nextQty;
            }
            saveDB(db);
            return { ok: true };
        },

        removeCartItem(cartId) {
            const s = getSession();
            if (!s.user_id) return;
            const db = loadDB();
            db.carts = db.carts.filter(c => !(c.id === Number(cartId) && c.user_id === Number(s.user_id)));
            saveDB(db);
        },

        clearCart() {
            const s = getSession();
            if (!s.user_id) return;
            const db = loadDB();
            db.carts = db.carts.filter(c => c.user_id !== Number(s.user_id));
            saveDB(db);
        },

        setSelectedCartIds(ids) {
            const s = getSession();
            s.selected_cart_ids = Array.isArray(ids) ? ids.map(Number) : [];
            saveSession(s);
        },

        getSelectedCartIds() {
            const s = getSession();
            return Array.isArray(s.selected_cart_ids) ? s.selected_cart_ids.map(Number) : null;
        },

        getSelectedCartItems(userId) {
            const all = this.getCartItems(userId);
            const selected = this.getSelectedCartIds();
            if (!selected || selected.length === 0) return all;
            return all.filter(it => selected.includes(it.cart_id));
        },

        setBuyNowItem(productId, jumlah = 1) {
            if (this.isAdminLoggedIn()) {
                return { ok: false, error: 'Akun Admin tidak dapat melakukan checkout.', code: 'admin_blocked' };
            }
            if (!this.isUserLoggedIn()) {
                return { ok: false, code: 'auth_required' };
            }
            const prod = this.getProductById(productId);
            if (!prod) return { ok: false, error: 'Produk tidak ditemukan.' };
            if (prod.stok <= 0) return { ok: false, error: 'Stok produk sedang habis.' };
            const s = getSession();
            s.buy_now_item = {
                product_id: prod.id,
                jumlah: Math.min(Math.max(1, Number(jumlah) || 1), prod.stok)
            };
            saveSession(s);
            return { ok: true };
        },

        getBuyNowItem() {
            const s = getSession();
            if (!s.buy_now_item || !s.buy_now_item.product_id) return null;
            const prod = this.getProductById(s.buy_now_item.product_id);
            if (!prod || prod.stok <= 0) return null;
            return {
                product_id: prod.id,
                nama_produk: prod.nama_produk,
                harga_jual: prod.harga_jual,
                harga_modal: prod.harga_modal,
                stok: prod.stok,
                foto: prod.foto,
                page_url: prod.page_url,
                nama_kategori: prod.nama_kategori,
                jumlah: Math.min(Math.max(1, Number(s.buy_now_item.jumlah) || 1), prod.stok)
            };
        },

        // Orders & Checkout
        createOrder({ mode, alamat_pengiriman, catatan, ongkir, kurir, metode_pembayaran }) {
            const user = this.getCurrentUser();
            if (!user) return { ok: false, error: 'Silakan login terlebih dahulu.' };

            const cleanAddr = String(alamat_pengiriman || '').trim();
            if (!cleanAddr) return { ok: false, error: 'Alamat pengiriman wajib diisi.' };

            const db = loadDB();
            let items = [];
            let selectedCartIds = [];
            if (mode === 'buy_now') {
                const bn = this.getBuyNowItem();
                if (bn) items = [bn];
            } else {
                const selected = this.getSelectedCartIds();
                const allCart = this.getCartItems(user.id);
                if (selected && selected.length > 0) {
                    items = allCart.filter(it => selected.includes(it.cart_id));
                    selectedCartIds = items.map(it => it.cart_id);
                } else {
                    items = allCart;
                    selectedCartIds = items.map(it => it.cart_id);
                }
            }

            if (items.length === 0) {
                return { ok: false, error: 'Tidak ada produk terpilih untuk di-checkout.' };
            }

            // Validate stock
            for (const it of items) {
                const prod = db.products.find(p => p.id === it.product_id);
                if (!prod || prod.stok < it.jumlah) {
                    return { ok: false, error: `Stok untuk ${it.nama_produk} tidak mencukupi (tersisa ${prod ? prod.stok : 0}).` };
                }
            }

            const totalHarga = items.reduce((s, it) => s + it.harga_jual * it.jumlah, 0);
            const shipCost = Number(ongkir ?? 15000);
            const courierName = String(kurir || 'JNE REG').trim();
            const totalPembayaran = totalHarga + shipCost;
            const now = new Date();
            const dateCompact = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}`;
            const randCode = Math.random().toString(36).substring(2, 7).toUpperCase();
            const orderId = nextId(db, 'orders');
            const invoice = `INV-${dateCompact}-${randCode}`;
            const methodLabel = String(metode_pembayaran || 'Midtrans Sandbox').trim();
            const isCOD = methodLabel.toUpperCase().includes('COD');
            const rawNote = String(catatan || '').trim();
            const storedNote = `[Kurir: ${courierName}]${rawNote ? ' ' + rawNote : ''}`;

            const order = {
                id: orderId,
                user_id: user.id,
                invoice,
                total_harga: totalHarga,
                ongkir: shipCost,
                kurir: courierName,
                total_pembayaran: totalPembayaran,
                status_pembayaran: 'Menunggu Pembayaran',
                status_pesanan: isCOD ? 'Diproses' : 'Menunggu Pembayaran',
                alamat_pengiriman: cleanAddr,
                catatan: storedNote,
                alasan_pengembalian: '',
                metode_pembayaran: methodLabel,
                transaction_id: isCOD ? `COD-${dateCompact}-${orderId}` : '',
                paid_at: '',
                tanggal: toLocalDateTimeStr(now)
            };
            db.orders.push(order);

            items.forEach(it => {
                db.order_details.push({
                    id: nextId(db, 'order_details'),
                    order_id: orderId,
                    product_id: it.product_id,
                    jumlah: it.jumlah,
                    harga: it.harga_jual,
                    harga_modal: it.harga_modal,
                    subtotal: it.harga_jual * it.jumlah
                });

                // For COD orders, deduct stock immediately since it goes straight to Diproses
                if (isCOD) {
                    const prod = db.products.find(p => p.id === it.product_id);
                    if (prod) prod.stok = Math.max(0, prod.stok - it.jumlah);
                }
            });

            if (mode === 'buy_now') {
                const s = getSession();
                delete s.buy_now_item;
                saveSession(s);
            } else {
                const idSet = new Set(selectedCartIds);
                db.carts = db.carts.filter(c => !(c.user_id === user.id && idSet.has(c.id)));
                const s = getSession();
                delete s.selected_cart_ids;
                saveSession(s);
            }

            saveDB(db);
            if (isSupabaseEnabled()) {
                const detailSnapshot = db.order_details.filter(od => od.order_id === order.id).slice();
                sbRequest('orders', 'POST', {
                    user_id: order.user_id,
                    invoice: order.invoice,
                    total_harga: order.total_harga,
                    ongkir: order.ongkir,
                    total_pembayaran: order.total_pembayaran,
                    status_pembayaran: order.status_pembayaran,
                    status_pesanan: order.status_pesanan,
                    alamat_pengiriman: order.alamat_pengiriman,
                    catatan: order.catatan,
                    alasan_pengembalian: order.alasan_pengembalian,
                    metode_pembayaran: order.metode_pembayaran,
                    transaction_id: order.transaction_id,
                    paid_at: order.paid_at || null
                }, '', { Prefer: 'return=representation' }, (rows) => {
                    const remoteOrderId = (Array.isArray(rows) && rows[0] && rows[0].id) ? Number(rows[0].id) : order.id;
                    if (remoteOrderId !== order.id) {
                        const curDb = loadDB();
                        const localOrd = curDb.orders.find(o => o.id === order.id);
                        if (localOrd) localOrd.id = remoteOrderId;
                        curDb.order_details.forEach(od => {
                            if (od.order_id === order.id) od.order_id = remoteOrderId;
                        });
                        curDb.nextId.orders = Math.max(curDb.nextId.orders || 1, remoteOrderId + 1);
                        saveDB(curDb);
                        order.id = remoteOrderId;
                    }
                    const payloadDetails = detailSnapshot.map(d => ({
                        order_id: remoteOrderId,
                        product_id: d.product_id,
                        jumlah: d.jumlah,
                        harga: d.harga,
                        harga_modal: d.harga_modal,
                        subtotal: d.subtotal
                    }));
                    if (payloadDetails.length) sbRequest('order_details', 'POST', payloadDetails);
                    if (isCOD) {
                        detailSnapshot.forEach(d => {
                            const p = loadDB().products.find(pr => pr.id === d.product_id);
                            if (p) sbRequest('products', 'PATCH', { stok: p.stok }, `?id=eq.${p.id}`);
                        });
                    }
                });
            }
            return { ok: true, order, isCOD };
        },

        simulatePayment(orderId, channel, externalTrxId = '') {
            const db = loadDB();
            const order = db.orders.find(o => o.id === Number(orderId));
            if (!order) return { ok: false, error: 'Pesanan tidak ditemukan.' };
            if (order.status_pembayaran === 'Pembayaran Berhasil') {
                return { ok: true, order };
            }

            const now = new Date();
            const trxStamp = `${now.getFullYear()}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}${pad2(now.getHours())}${pad2(now.getMinutes())}${pad2(now.getSeconds())}`;
            order.status_pembayaran = 'Pembayaran Berhasil';
            order.status_pesanan = 'Diproses';
            order.metode_pembayaran = channel || order.metode_pembayaran || 'QRIS (Midtrans Sandbox)';
            order.transaction_id = externalTrxId || `MID-SB-${trxStamp}-${Math.floor(100 + Math.random() * 900)}`;
            order.paid_at = toLocalDateTimeStr(now);

            // Deduct stock if not already deducted (non-COD)
            const details = db.order_details.filter(od => od.order_id === order.id);
            details.forEach(d => {
                const prod = db.products.find(p => p.id === d.product_id);
                if (prod) {
                    prod.stok = Math.max(0, prod.stok - d.jumlah);
                }
            });

            saveDB(db);
            if (isSupabaseEnabled()) {
                sbRequest('orders', 'PATCH', {
                    status_pembayaran: order.status_pembayaran,
                    status_pesanan: order.status_pesanan,
                    metode_pembayaran: order.metode_pembayaran,
                    transaction_id: order.transaction_id,
                    paid_at: new Date().toISOString()
                }, `?id=eq.${order.id}`);
                details.forEach(d => {
                    const p = db.products.find(pr => pr.id === d.product_id);
                    if (p) sbRequest('products', 'PATCH', { stok: p.stok }, `?id=eq.${p.id}`);
                });
            }
            return { ok: true, order };
        },

        failPayment(orderId, reason = 'Gagal') {
            const db = loadDB();
            const order = db.orders.find(o => o.id === Number(orderId));
            if (!order) return { ok: false, error: 'Pesanan tidak ditemukan.' };
            if (order.status_pembayaran === 'Pembayaran Berhasil') return { ok: false, error: 'Pesanan sudah dibayar.' };
            order.status_pembayaran = reason === 'Kadaluarsa' ? 'Kadaluarsa' : 'Gagal';
            order.status_pesanan = 'Dibatalkan';
            saveDB(db);
            sbRequest('orders', 'PATCH', {
                status_pembayaran: order.status_pembayaran,
                status_pesanan: order.status_pesanan
            }, `?id=eq.${order.id}`);
            return { ok: true, order };
        },

        expireStaleOrders() {
            const db = loadDB();
            const nowMs = Date.now();
            const limitMs = 24 * 60 * 60 * 1000;
            let changed = false;
            db.orders.forEach(o => {
                const isCOD = (o.metode_pembayaran || '').toUpperCase().includes('COD');
                if (!isCOD && o.status_pembayaran === 'Menunggu Pembayaran' && o.status_pesanan === 'Menunggu Pembayaran') {
                    const t = new Date(String(o.tanggal || '').replace(' ', 'T')).getTime();
                    if (!isNaN(t) && (nowMs - t) > limitMs) {
                        o.status_pembayaran = 'Kadaluarsa';
                        o.status_pesanan = 'Dibatalkan';
                        changed = true;
                        sbRequest('orders', 'PATCH', {
                            status_pembayaran: 'Kadaluarsa',
                            status_pesanan: 'Dibatalkan'
                        }, `?id=eq.${o.id}`);
                    }
                }
            });
            if (changed) saveDB(db);
        },

        getOrderById(orderId) {
            this.expireStaleOrders();
            const db = loadDB();
            const order = db.orders.find(o => o.id === Number(orderId));
            if (!order) return null;
            const user = db.users.find(u => u.id === order.user_id) || {};
            const items = db.order_details
                .filter(od => od.order_id === order.id)
                .map(od => {
                    const p = db.products.find(pr => pr.id === od.product_id) || {};
                    const cat = db.categories.find(c => c.id === p.category_id) || {};
                    return {
                        ...od,
                        nama_produk: p.nama_produk || 'Produk',
                        foto: p.foto || 'img/p1 polos.png',
                        page_url: p.page_url || '',
                        nama_kategori: cat.nama_kategori || 'Signature'
                    };
                });
            let kurir = order.kurir || '';
            let cleanCatatan = String(order.catatan || '');
            const kurirMatch = cleanCatatan.match(/^\[Kurir:\s*([^\]]+)\]\s*(.*)$/s);
            if (kurirMatch) {
                kurir = kurir || kurirMatch[1].trim();
                cleanCatatan = kurirMatch[2].trim();
            }
            return {
                ...order,
                kurir: kurir || 'Reguler',
                catatan: cleanCatatan,
                user_nama: user.nama || 'Pembeli',
                user_email: user.email || '-',
                user_hp: user.no_hp || '-',
                items
            };
        },

        getUserOrders(userId) {
            const db = loadDB();
            return db.orders
                .filter(o => o.user_id === Number(userId))
                .sort((a, b) => b.id - a.id)
                .map(o => this.getOrderById(o.id));
        },

        getAllOrders(filters = {}) {
            const db = loadDB();
            let list = db.orders
                .slice()
                .sort((a, b) => b.id - a.id)
                .map(o => this.getOrderById(o.id));

            if (filters.q) {
                const q = filters.q.toLowerCase();
                list = list.filter(o =>
                    o.invoice.toLowerCase().includes(q) ||
                    o.user_nama.toLowerCase().includes(q) ||
                    o.user_email.toLowerCase().includes(q)
                );
            }
            if (filters.status) {
                list = list.filter(o => o.status_pesanan === filters.status);
            }
            return list;
        },

        updateOrderStatusByAdmin(orderId, statusPesanan) {
            const db = loadDB();
            const order = db.orders.find(o => o.id === Number(orderId));
            if (!order) return { ok: false, error: 'Pesanan tidak ditemukan.' };

            const wasCancelled = order.status_pesanan === 'Dibatalkan';
            order.status_pesanan = statusPesanan;

            // Restore stock once when cancelled if stock had been deducted (COD or paid)
            const stockWasDeducted = order.status_pembayaran === 'Pembayaran Berhasil' || (order.metode_pembayaran || '').toUpperCase().includes('COD');
            if (statusPesanan === 'Dibatalkan' && !wasCancelled && stockWasDeducted) {
                const details = db.order_details.filter(od => od.order_id === order.id);
                details.forEach(d => {
                    const prod = db.products.find(p => p.id === d.product_id);
                    if (prod) {
                        prod.stok += Number(d.jumlah);
                        sbRequest('products', 'PATCH', { stok: prod.stok }, `?id=eq.${prod.id}`);
                    }
                });
            }

            saveDB(db);
            sbRequest('orders', 'PATCH', {
                status_pesanan: order.status_pesanan
            }, `?id=eq.${order.id}`);
            return { ok: true, order };
        },

        cancelUnpaidOrderByUser(orderId, userId) {
            const db = loadDB();
            const order = db.orders.find(o => o.id === Number(orderId) && o.user_id === Number(userId));
            if (!order) return { ok: false, error: 'Pesanan tidak ditemukan.' };
            const isCOD = (order.metode_pembayaran || '').toUpperCase().includes('COD');
            if (isCOD || order.status_pembayaran !== 'Menunggu Pembayaran' || order.status_pesanan !== 'Menunggu Pembayaran') {
                return { ok: false, error: 'Pesanan yang sudah dibayar atau sedang diproses hanya bisa diajukan pembatalan ke Admin.' };
            }
            order.status_pesanan = 'Dibatalkan';
            order.status_pembayaran = 'Dibatalkan';
            saveDB(db);
            sbRequest('orders', 'PATCH', {
                status_pesanan: 'Dibatalkan',
                status_pembayaran: 'Dibatalkan'
            }, `?id=eq.${order.id}`);
            return { ok: true, order };
        },

        requestCancelByUser(orderId, userId, alasan) {
            const cleanReason = String(alasan || '').trim();
            if (!cleanReason) return { ok: false, error: 'Harap tuliskan alasan pembatalan pesanan.' };
            const db = loadDB();
            const order = db.orders.find(o => o.id === Number(orderId) && o.user_id === Number(userId));
            if (!order) return { ok: false, error: 'Pesanan tidak ditemukan.' };
            if (!['Diproses', 'Dikemas'].includes(order.status_pesanan)) {
                return { ok: false, error: 'Pengajuan pembatalan hanya berlaku untuk pesanan yang sedang diproses/dikemas sebelum dikirim.' };
            }
            order.status_pesanan = 'Pembatalan Diajukan';
            order.alasan_pengembalian = cleanReason;
            saveDB(db);
            sbRequest('orders', 'PATCH', {
                status_pesanan: 'Pembatalan Diajukan',
                alasan_pengembalian: cleanReason
            }, `?id=eq.${order.id}`);
            return { ok: true, order };
        },

        resolveCancelByAdmin(orderId, approve) {
            const db = loadDB();
            const order = db.orders.find(o => o.id === Number(orderId));
            if (!order) return { ok: false, error: 'Pesanan tidak ditemukan.' };
            if (approve) {
                return this.updateOrderStatusByAdmin(orderId, 'Dibatalkan');
            }
            const isPaidOrCOD = order.status_pembayaran === 'Pembayaran Berhasil' || (order.metode_pembayaran || '').toUpperCase().includes('COD');
            const nextStatus = isPaidOrCOD ? 'Diproses' : 'Menunggu Pembayaran';
            order.status_pesanan = nextStatus;
            saveDB(db);
            sbRequest('orders', 'PATCH', { status_pesanan: nextStatus }, `?id=eq.${order.id}`);
            return { ok: true, order };
        },

        completeOrderByUser(orderId, userId) {
            const db = loadDB();
            const order = db.orders.find(o => o.id === Number(orderId) && o.user_id === Number(userId));
            if (!order) return { ok: false, error: 'Pesanan tidak ditemukan.' };
            if (order.status_pesanan !== 'Dikirim') {
                return { ok: false, error: 'Aksi ini hanya dapat dilakukan pada pesanan yang telah dikirim oleh Admin.' };
            }
            order.status_pesanan = 'Selesai';
            saveDB(db);
            sbRequest('orders', 'PATCH', { status_pesanan: 'Selesai' }, `?id=eq.${order.id}`);
            return { ok: true, order };
        },

        requestReturnByUser(orderId, userId, alasan) {
            const cleanReason = String(alasan || '').trim();
            if (!cleanReason) return { ok: false, error: 'Harap tuliskan alasan pengembalian barang.' };
            const db = loadDB();
            const order = db.orders.find(o => o.id === Number(orderId) && o.user_id === Number(userId));
            if (!order) return { ok: false, error: 'Pesanan tidak ditemukan.' };
            if (order.status_pesanan !== 'Dikirim') {
                return { ok: false, error: 'Aksi ini hanya dapat dilakukan pada pesanan yang telah dikirim oleh Admin.' };
            }
            order.status_pesanan = 'Pengembalian Diajukan';
            order.alasan_pengembalian = cleanReason;
            saveDB(db);
            sbRequest('orders', 'PATCH', {
                status_pesanan: 'Pengembalian Diajukan',
                alasan_pengembalian: cleanReason
            }, `?id=eq.${order.id}`);
            return { ok: true, order };
        },

        // Reviews
        getProductReviews(productId) {
            const db = loadDB();
            return db.reviews
                .filter(r => r.product_id === Number(productId))
                .sort((a, b) => b.id - a.id)
                .map(r => {
                    const u = db.users.find(us => us.id === r.user_id) || {};
                    const o = db.orders.find(or => or.id === r.order_id) || {};
                    return {
                        ...r,
                        nama_pembeli: u.nama || 'Pembeli',
                        invoice: o.invoice || ''
                    };
                });
        },

        getUserReviewEligibility(userId, productId) {
            if (!userId) return { purchasedOrder: null, pendingOrder: null, myReview: null };
            const db = loadDB();
            const userOrders = db.orders.filter(o => o.user_id === Number(userId)).sort((a, b) => b.id - a.id);

            let purchasedOrder = null;
            let pendingOrder = null;

            for (const o of userOrders) {
                const hasProd = db.order_details.some(od => od.order_id === o.id && od.product_id === Number(productId));
                if (!hasProd) continue;
                if (o.status_pesanan === 'Selesai' && !purchasedOrder) {
                    purchasedOrder = o;
                } else if (
                    ['Menunggu Pembayaran', 'Pembayaran Berhasil', 'Diproses', 'Dikemas', 'Dikirim', 'Pengembalian Diajukan'].includes(o.status_pesanan) &&
                    !pendingOrder
                ) {
                    pendingOrder = o;
                }
            }

            const myReview = db.reviews.find(r => r.user_id === Number(userId) && r.product_id === Number(productId)) || null;
            return { purchasedOrder, pendingOrder, myReview };
        },

        saveReview(userId, productId, rating, komentar) {
            if (this.isAdminLoggedIn()) {
                return { ok: false, error: 'Admin tidak diperkenankan memberikan rating atau ulasan produk.' };
            }
            const cleanComment = String(komentar || '').trim();
            if (!cleanComment) return { ok: false, error: 'Komentar ulasan tidak boleh kosong.' };

            const eligibility = this.getUserReviewEligibility(userId, productId);
            if (!eligibility.purchasedOrder) {
                return { ok: false, error: 'Anda harus membeli produk ini dan mengonfirmasi Pesanan Selesai sebelum memberi ulasan.' };
            }

            const safeRating = Math.min(5, Math.max(1, Number(rating) || 5));
            const db = loadDB();
            const existing = db.reviews.find(r => r.user_id === Number(userId) && r.product_id === Number(productId));
            if (existing) {
                existing.rating = safeRating;
                existing.komentar = cleanComment;
                existing.order_id = eligibility.purchasedOrder.id;
                existing.created_at = toLocalDateTimeStr(new Date());
            } else {
                db.reviews.push({
                    id: nextId(db, 'reviews'),
                    product_id: Number(productId),
                    user_id: Number(userId),
                    order_id: eligibility.purchasedOrder.id,
                    rating: safeRating,
                    komentar: cleanComment,
                    created_at: toLocalDateTimeStr(new Date())
                });
            }
            syncAllProductRatingsInDb(db);
            saveDB(db);
            if (isSupabaseEnabled()) {
                const targetRev = db.reviews.find(r => r.user_id === Number(userId) && r.product_id === Number(productId));
                if (targetRev) {
                    sbRequest('product_reviews', 'POST', targetRev, '', { Prefer: 'resolution=merge-duplicates' });
                }
                const updatedProd = db.products.find(p => p.id === Number(productId));
                if (updatedProd) {
                    sbRequest('products', 'PATCH', { rating: updatedProd.rating }, `?id=eq.${updatedProd.id}`);
                }
            }
            return { ok: true };
        },

        // Admin Analytics & Users
        getUsersWithStats(search = '') {
            const db = loadDB();
            let users = db.users.map(u => {
                const uOrders = db.orders.filter(o => o.user_id === u.id);
                const totalBelanja = uOrders
                    .filter(o => o.status_pembayaran === 'Pembayaran Berhasil')
                    .reduce((s, o) => s + Number(o.total_pembayaran), 0);
                return {
                    ...u,
                    total_order: uOrders.length,
                    total_belanja: totalBelanja
                };
            }).sort((a, b) => b.id - a.id);

            if (search) {
                const q = search.toLowerCase();
                users = users.filter(u =>
                    u.nama.toLowerCase().includes(q) ||
                    u.email.toLowerCase().includes(q) ||
                    u.no_hp.toLowerCase().includes(q)
                );
            }
            return users;
        },

        getDashboardStats() {
            const db = loadDB();
            const paidOrders = db.orders.filter(o => o.status_pembayaran === 'Pembayaran Berhasil');
            const paidOrderIds = new Set(paidOrders.map(o => o.id));

            const totalPenjualan = paidOrders.reduce((s, o) => s + Number(o.total_harga), 0);
            const totalModal = db.order_details
                .filter(od => paidOrderIds.has(od.order_id))
                .reduce((s, od) => s + Number(od.harga_modal) * Number(od.jumlah), 0);
            const totalLaba = totalPenjualan - totalModal;

            // Best sellers
            const soldMap = {};
            db.order_details.forEach(od => {
                if (!paidOrderIds.has(od.order_id)) return;
                soldMap[od.product_id] = (soldMap[od.product_id] || 0) + Number(od.jumlah);
            });
            const bestSellers = Object.entries(soldMap)
                .map(([pid, qty]) => {
                    const p = db.products.find(pr => pr.id === Number(pid));
                    return p ? { ...p, total_terjual: qty } : null;
                })
                .filter(Boolean)
                .sort((a, b) => b.total_terjual - a.total_terjual)
                .slice(0, 5);

            // 7 days chart
            const chartLabels = [];
            const chartData = [];
            for (let i = 6; i >= 0; i--) {
                const d = new Date();
                d.setDate(d.getDate() - i);
                const ymd = toLocalDateStr(d);
                chartLabels.push(d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }));
                const dayRev = paidOrders
                    .filter(o => (o.tanggal || '').slice(0, 10) === ymd)
                    .reduce((s, o) => s + Number(o.total_harga), 0);
                chartData.push(dayRev);
            }

            const recentOrders = db.orders
                .slice()
                .sort((a, b) => b.id - a.id)
                .slice(0, 5)
                .map(o => {
                    const u = db.users.find(us => us.id === o.user_id) || {};
                    return { ...o, user_nama: u.nama || 'Pembeli' };
                });

            return {
                totalProduk: db.products.length,
                totalUser: db.users.length,
                totalPesanan: db.orders.length,
                totalPenjualan,
                totalModal,
                totalLaba,
                bestSellers,
                recentOrders,
                chartLabels,
                chartData
            };
        },

        getSalesReport(period = 'month', startDate = '', endDate = '') {
            const db = loadDB();
            let activePeriod = period;
            if (startDate && endDate) activePeriod = 'custom';

            const now = new Date();
            const todayStr = toLocalDateStr(now);
            let periodLabel = 'Bulan Ini';

            const paidOrders = db.orders.filter(o => {
                if (o.status_pembayaran !== 'Pembayaran Berhasil') return false;
                const dStr = (o.tanggal || '').slice(0, 10);
                if (activePeriod === 'custom') {
                    return dStr >= startDate && dStr <= endDate;
                }
                if (activePeriod === 'day') {
                    return dStr === todayStr;
                }
                if (activePeriod === 'week') {
                    const sevenDaysAgo = new Date();
                    sevenDaysAgo.setDate(now.getDate() - 7);
                    return dStr >= toLocalDateStr(sevenDaysAgo);
                }
                if (activePeriod === 'year') {
                    return dStr.startsWith(String(now.getFullYear()));
                }
                if (activePeriod === 'all') {
                    return true;
                }
                // month
                const ym = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
                return dStr.startsWith(ym);
            });

            if (activePeriod === 'custom') periodLabel = `Kustom (${startDate} s/d ${endDate})`;
            else if (activePeriod === 'day') periodLabel = `Hari Ini (${formatDateID(todayStr)})`;
            else if (activePeriod === 'week') periodLabel = '7 Hari Terakhir';
            else if (activePeriod === 'year') periodLabel = `Tahun ${now.getFullYear()}`;
            else if (activePeriod === 'all') periodLabel = 'Semua Waktu';
            else periodLabel = `Bulan Ini (${now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })})`;

            const paidOrderMap = {};
            paidOrders.forEach(o => { paidOrderMap[o.id] = o; });

            const reportRows = [];
            let totalProdukTerjual = 0;
            let totalPendapatan = 0;
            let totalModal = 0;
            const prodCounter = {};

            db.order_details
                .slice()
                .sort((a, b) => b.order_id - a.order_id || a.id - b.id)
                .forEach(od => {
                    const ord = paidOrderMap[od.order_id];
                    if (!ord) return;
                    const u = db.users.find(us => us.id === ord.user_id) || {};
                    const p = db.products.find(pr => pr.id === od.product_id) || {};
                    const labaItem = (Number(od.harga) - Number(od.harga_modal)) * Number(od.jumlah);
                    totalProdukTerjual += Number(od.jumlah);
                    totalPendapatan += Number(od.subtotal);
                    totalModal += Number(od.harga_modal) * Number(od.jumlah);
                    const pName = p.nama_produk || 'Produk';
                    prodCounter[pName] = (prodCounter[pName] || 0) + Number(od.jumlah);

                    reportRows.push({
                        invoice: ord.invoice,
                        tanggal: ord.tanggal,
                        status_pesanan: ord.status_pesanan,
                        pembeli: u.nama || 'Pembeli',
                        nama_produk: pName,
                        jumlah: Number(od.jumlah),
                        harga: Number(od.harga),
                        harga_modal: Number(od.harga_modal),
                        subtotal: Number(od.subtotal),
                        laba_item: labaItem
                    });
                });

            let bestSeller = null;
            Object.entries(prodCounter).forEach(([nama_produk, terjual]) => {
                if (!bestSeller || terjual > bestSeller.terjual) {
                    bestSeller = { nama_produk, terjual };
                }
            });

            return {
                period: activePeriod,
                periodLabel,
                totalTransaksi: paidOrders.length,
                totalProdukTerjual,
                totalPendapatan,
                totalModal,
                totalLaba: totalPendapatan - totalModal,
                bestSeller,
                reportRows
            };
        },

        resetStoreData() {
            const fresh = createSeedData();
            saveDB(fresh);
            const s = getSession();
            delete s.user_id;
            delete s.user_nama;
            delete s.user_email;
            delete s.buy_now_item;
            saveSession(s);
            return fresh;
        },

        isSupabaseEnabled,

        getLastSyncError() {
            return lastSyncError;
        },

        async waitForSync() {
            while (pendingSyncs.size > 0) {
                await Promise.allSettled(Array.from(pendingSyncs));
            }
        },

        async syncFromSupabase() {
            if (!isSupabaseEnabled()) return false;
            try {
                const [categories, productsRaw, admins, users, ordersRaw, orderDetailsRaw, reviewsRaw] = await Promise.all([
                    sbFetch('categories', '?select=*&order=id.asc'),
                    sbFetch('products', '?select=*&order=id.asc'),
                    sbFetch('admins', '?select=*&order=id.asc'),
                    sbFetch('users', '?select=*&order=id.asc'),
                    sbFetch('orders', '?select=*&order=id.asc'),
                    sbFetch('order_details', '?select=*&order=id.asc'),
                    sbFetch('product_reviews', '?select=*&order=id.asc')
                ]);

                const products = (productsRaw || []).map(p => ({
                    id: Number(p.id),
                    category_id: Number(p.category_id),
                    nama_produk: p.nama_produk,
                    tag: p.tag || '',
                    deskripsi: p.deskripsi || '',
                    notes: {
                        top: p.note_top || '',
                        heart: p.note_heart || '',
                        base: p.note_base || ''
                    },
                    harga_modal: Number(p.harga_modal || 0),
                    harga_jual: Number(p.harga_jual || 0),
                    stok: Number(p.stok || 0),
                    foto: p.foto || 'img/p1 polos.png',
                    foto_hover: p.foto_hover || p.foto || 'img/p1.png',
                    page_url: p.page_url || '',
                    rating: Number(p.rating || 0),
                    created_at: p.created_at || ''
                }));

                const orders = (ordersRaw || []).map(o => {
                    let kurir = o.kurir || '';
                    let cleanCat = String(o.catatan || '');
                    const m = cleanCat.match(/^\[Kurir:\s*([^\]]+)\]\s*(.*)$/s);
                    if (m) {
                        kurir = kurir || m[1].trim();
                    }
                    return {
                        ...o,
                        id: Number(o.id),
                        user_id: Number(o.user_id),
                        total_harga: Number(o.total_harga || 0),
                        ongkir: Number(o.ongkir || 0),
                        kurir: kurir || 'Reguler',
                        total_pembayaran: Number(o.total_pembayaran || 0)
                    };
                });
                const orderDetails = (orderDetailsRaw || []).map(od => ({
                    ...od,
                    id: Number(od.id),
                    order_id: Number(od.order_id),
                    product_id: Number(od.product_id),
                    jumlah: Number(od.jumlah || 0),
                    harga: Number(od.harga || 0),
                    harga_modal: Number(od.harga_modal || 0),
                    subtotal: Number(od.subtotal || 0)
                }));
                const reviews = (reviewsRaw || []).map(r => ({
                    ...r,
                    id: Number(r.id),
                    product_id: Number(r.product_id),
                    user_id: Number(r.user_id),
                    order_id: r.order_id ? Number(r.order_id) : null,
                    rating: Number(r.rating || 0)
                }));
                const normUsers = (users || []).map(u => ({ ...u, id: Number(u.id) }));
                const normAdmins = (admins || []).map(a => ({ ...a, id: Number(a.id) }));
                const normCats = (categories || []).map(c => ({ ...c, id: Number(c.id) }));

                const maxId = (arr) => arr && arr.length ? Math.max(...arr.map(x => Number(x.id) || 0)) + 1 : 1;
                const local = loadDB();
                const snapshot = (d) => JSON.stringify({
                    categories: d.categories,
                    products: d.products,
                    admins: d.admins,
                    users: d.users,
                    orders: d.orders,
                    order_details: d.order_details,
                    reviews: d.reviews
                });
                const merged = {
                    categories: normCats.length ? normCats : local.categories,
                    products: products.length ? products : local.products,
                    admins: normAdmins.length ? normAdmins : local.admins,
                    users: normUsers,
                    carts: local.carts || [],
                    orders,
                    order_details: orderDetails,
                    reviews,
                    nextId: {
                        categories: maxId(normCats),
                        products: maxId(products),
                        admins: maxId(normAdmins),
                        users: maxId(normUsers),
                        carts: maxId(local.carts),
                        orders: maxId(orders),
                        order_details: maxId(orderDetails),
                        reviews: maxId(reviews)
                    }
                };
                const changed = snapshot(local) !== snapshot(merged);
                saveDB(merged);
                if (typeof global.dispatchEvent === 'function' && typeof global.CustomEvent === 'function') {
                    global.dispatchEvent(new global.CustomEvent('iarh:synced', { detail: { changed } }));
                }
                return true;
            } catch (err) {
                console.warn('[IARH Supabase Init]', err.message);
                return false;
            }
        }
    };

    if (isSupabaseEnabled() && typeof global.addEventListener === 'function') {
        global.addEventListener('DOMContentLoaded', () => {
            Store.syncFromSupabase();
        });
    }

    global.IarhStore = Store;
})(window);
