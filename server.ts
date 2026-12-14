import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '1mb' }));

function hasRazorpayCredentials(): boolean {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  return Boolean(keyId && keySecret && !keyId.startsWith('MY_'));
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'creature-comforts-store' });
});

app.get('/api/payments/config', (_req, res) => {
  const configured = hasRazorpayCredentials();
  res.json({
    mode: configured ? 'razorpay' : isProduction ? 'unconfigured' : 'test_mode',
    keyId: configured ? process.env.RAZORPAY_KEY_ID : null,
    currency: 'INR',
  });
});

app.post('/api/payments/create-order', async (req, res) => {
  try {
    const amountInRupees = Number(req.body?.amountInRupees);
    const currency = typeof req.body?.currency === 'string' ? req.body.currency : 'INR';
    const receipt =
      typeof req.body?.receipt === 'string'
        ? req.body.receipt.slice(0, 40)
        : `cc_${Date.now()}`;

    if (!Number.isFinite(amountInRupees) || amountInRupees <= 0 || amountInRupees > 50000000) {
      res.status(400).json({ error: 'Invalid order amount in INR.' });
      return;
    }
    if (currency !== 'INR') {
      res.status(400).json({ error: 'Only INR currency is supported.' });
      return;
    }

    const amountPaise = Math.round(amountInRupees * 100);

    if (hasRazorpayCredentials()) {
      const keyId = process.env.RAZORPAY_KEY_ID!;
      const keySecret = process.env.RAZORPAY_KEY_SECRET!;
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: 'INR',
          receipt,
        }),
      });

      const rzpData = (await rzpRes.json()) as {
        id?: string;
        amount?: number;
        currency?: string;
        error?: { description?: string };
      };

      if (!rzpRes.ok || !rzpData.id) {
        res.status(502).json({
          error: rzpData.error?.description || 'Failed to create Razorpay order.',
        });
        return;
      }

      res.json({
        mode: 'razorpay',
        keyId,
        orderId: rzpData.id,
        amountPaise: rzpData.amount || amountPaise,
        currency: 'INR',
      });
      return;
    }

    if (isProduction) {
      res.status(503).json({
        error:
          'Online payment gateway is not configured in production. Please use COD or submit a Bulk Quotation (RFQ).',
      });
      return;
    }

    // Explicitly labeled Razorpay Test Mode ONLY in non-production development
    const testOrderId = `order_test_${crypto.randomBytes(8).toString('hex')}`;
    res.json({
      mode: 'test_mode',
      keyId: null,
      orderId: testOrderId,
      amountPaise,
      currency: 'INR',
    });
  } catch (err) {
    console.error('Payment create-order error:', err);
    res.status(500).json({ error: 'Unable to initialize payment order.' });
  }
});

app.post('/api/payments/verify', (req, res) => {
  try {
    const mode = req.body?.mode;
    const orderId =
      typeof req.body?.razorpay_order_id === 'string'
        ? req.body.razorpay_order_id.trim()
        : '';
    const paymentId =
      typeof req.body?.razorpay_payment_id === 'string'
        ? req.body.razorpay_payment_id.trim()
        : '';
    const signature =
      typeof req.body?.razorpay_signature === 'string'
        ? req.body.razorpay_signature.trim()
        : '';

    if (hasRazorpayCredentials() && mode === 'razorpay') {
      if (!orderId || !paymentId || !signature) {
        res
          .status(400)
          .json({ verified: false, error: 'Missing Razorpay verification parameters.' });
        return;
      }
      const keySecret = process.env.RAZORPAY_KEY_SECRET!;
      const expectedHex = crypto
        .createHmac('sha256', keySecret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      const expectedBuf = Buffer.from(expectedHex, 'utf8');
      const actualBuf = Buffer.from(signature, 'utf8');
      const isMatch =
        expectedBuf.length === actualBuf.length &&
        crypto.timingSafeEqual(expectedBuf, actualBuf);

      if (!isMatch) {
        res.status(400).json({ verified: false, error: 'Payment signature mismatch.' });
        return;
      }

      res.json({
        verified: true,
        mode: 'razorpay',
        paymentStatus: 'Paid',
        gatewayOrderId: orderId,
        gatewayPaymentId: paymentId,
      });
      return;
    }

    if (isProduction) {
      res.status(503).json({
        verified: false,
        error: 'Payment verification requires live Razorpay credentials in production.',
      });
      return;
    }

    if (hasRazorpayCredentials() && mode !== 'razorpay') {
      res.status(400).json({
        verified: false,
        error: 'Live Razorpay keys are configured; test mode bypass is disabled.',
      });
      return;
    }

    if (!orderId.startsWith('order_test_')) {
      res.status(400).json({ verified: false, error: 'Invalid test order reference.' });
      return;
    }

    const testPaymentId = paymentId || `pay_test_${crypto.randomBytes(8).toString('hex')}`;
    res.json({
      verified: true,
      mode: 'test_mode',
      paymentStatus: 'TestPaid',
      gatewayOrderId: orderId,
      gatewayPaymentId: testPaymentId,
    });
  } catch (err) {
    console.error('Payment verification error:', err);
    res.status(500).json({ verified: false, error: 'Payment verification failed.' });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Creature Comforts server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
