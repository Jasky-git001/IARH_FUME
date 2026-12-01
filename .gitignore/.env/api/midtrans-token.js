/**
 * Vercel Serverless Function: Midtrans Snap Sandbox Token Generator
 * Environment Variables di Vercel:
 * - MIDTRANS_SERVER_KEY (SB-Mid-server-...)
 * - MIDTRANS_CLIENT_KEY (SB-Mid-client-...)
 */
module.exports = async function handler(req, res) {
    res.setHeader('Content-Type', 'application/json');

    const serverKey = process.env.MIDTRANS_SERVER_KEY || 'API Key: SB-Mid-server-p2EgOS8vYtNUZ4opwt9GO_CY';
    const clientKey = process.env.MIDTRANS_CLIENT_KEY || 'Mid-client-bMPoeqk78yM1dzWh';

    if (req.method === 'GET') {
        return res.status(200).json({
            configured: Boolean(serverKey && clientKey),
            clientKey: clientKey || ''
        });
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    if (!serverKey || !clientKey) {
        return res.status(503).json({
            error: 'MIDTRANS_NOT_CONFIGURED',
            message: 'MIDTRANS_SERVER_KEY / MIDTRANS_CLIENT_KEY belum diatur di Environment Variables Vercel.'
        });
    }

    try {
        const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
        const grossAmount = Math.round(Number(body.grossAmount || 0));
        if (!grossAmount || grossAmount <= 0) {
            return res.status(400).json({ error: 'Nominal transaksi tidak valid.' });
        }

        const baseInvoice = String(body.invoice || `INV-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '');
        const midtransOrderId = `${baseInvoice}-${Date.now().toString().slice(-4)}`.slice(0, 50);

        const payload = {
            transaction_details: {
                order_id: midtransOrderId,
                gross_amount: grossAmount
            },
            customer_details: {
                first_name: String(body.customer?.nama || 'Pelanggan').slice(0, 50),
                email: String(body.customer?.email || 'customer@iarhfume.com'),
                phone: String(body.customer?.phone || '081234567890')
            },
            credit_card: {
                secure: true
            }
        };

        if (Array.isArray(body.items) && body.items.length > 0) {
            const itemDetails = body.items.map(it => ({
                id: String(it.id || 'ITEM').slice(0, 40),
                price: Math.round(Number(it.price || 0)),
                quantity: Math.max(1, Math.round(Number(it.quantity || 1))),
                name: String(it.name || 'Parfum').slice(0, 50)
            }));
            const itemsSum = itemDetails.reduce((s, it) => s + it.price * it.quantity, 0);
            if (itemsSum === grossAmount) {
                payload.item_details = itemDetails;
            }
        }

        const auth = Buffer.from(`${serverKey}:`).toString('base64');
        const mtRes = await fetch('https://app.sandbox.midtrans.com/snap/v1/transactions', {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
                Authorization: `Basic ${auth}`
            },
            body: JSON.stringify(payload)
        });

        const mtData = await mtRes.json();
        if (!mtRes.ok || !mtData.token) {
            return res.status(mtRes.status || 500).json({
                error: 'MIDTRANS_API_ERROR',
                message: (mtData.error_messages && mtData.error_messages.join(', ')) || 'Gagal membuat transaksi Midtrans Snap.',
                details: mtData
            });
        }

        return res.status(200).json({
            token: mtData.token,
            redirect_url: mtData.redirect_url,
            clientKey,
            midtransOrderId
        });
    } catch (err) {
        return res.status(500).json({
            error: 'INTERNAL_ERROR',
            message: err.message
        });
    }
};
