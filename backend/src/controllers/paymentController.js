const db = require('../config/db');
const { v4: uuidv4 } = require('uuid');
const PDFDocument = require('pdfkit');
const mpesa = require('../config/mpesa');
const { logSecurityEvent } = require('../middleware/securityLog');

exports.initiatePayment = async (req, res) => {
  try {
    const { invoiceId, paymentNo } = req.body;
    const tenantId = req.user.id;

    const tenant = await db('tenants').where({ id: tenantId }).first();
    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });

    let amount, description;
    let invoice = null;

    if (invoiceId) {
      invoice = await db('invoices')
        .where({ id: invoiceId, tenant_id: tenantId, status: 'pending' })
        .first();
      if (!invoice) return res.status(404).json({ error: 'Invoice not found or already paid' });
      description = invoice.description || 'Rent Payment';
    }
    // Use user-provided amount when given; fall back to invoice amount
    amount = req.body.amount ?? invoice?.amount;
    if (!amount) return res.status(400).json({ error: 'Amount is required' });
    description = req.body.description || description || 'Rent Payment';

    const accountRef = `RENT-${String(tenant.house_id || '').slice(0, 8) || 'TENANT'}`;

    const [payment] = await db('payments')
      .insert({
        tenant_id: tenantId,
        house_id: tenant.house_id,
        invoice_id: invoice?.id || null,
        amount,
        phone: tenant.phone,
        status: 'pending',
        payment_no: paymentNo || null,
      })
      .returning('*');

    const mpesaResponse = await mpesa.stkPush(
      tenant.phone,
      amount,
      accountRef,
      description
    );

    if (mpesaResponse.ResponseCode === '0') {
      await db('payments')
        .where({ id: payment.id })
        .update({
          mpesa_transaction_id: mpesaResponse.CheckoutRequestID,
        });

      res.json({
        paymentId: payment.id,
        paymentNo: payment.payment_no,
        checkoutRequestID: mpesaResponse.CheckoutRequestID,
        message: 'STK Push sent to your phone',
        status: 'pending',
      });
    } else {
      await db('payments').where({ id: payment.id }).update({ status: 'failed' });
      res.status(400).json({
        error: 'Payment initiation failed',
        details: mpesaResponse.ResponseDescription,
      });
    }
  } catch (err) {
    console.error('Initiate payment error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.mpesaCallback = async (req, res) => {
  try {
    const { Body } = req.body;
    if (!Body?.stkCallback) {
      return res.status(400).json({ error: 'Invalid callback' });
    }

    const { ResultCode, ResultDesc, CheckoutRequestID, CallbackMetadata } = Body.stkCallback;

    if (ResultCode !== 0) {
      await db('payments')
        .where({ mpesa_transaction_id: CheckoutRequestID })
        .update({ status: 'failed' });

      await logSecurityEvent(
        'payment_failure',
        null,
        null,
        req.ip,
        `M-Pesa payment failed: ${ResultDesc}`
      );

      return res.json({ ResultCode, ResultDesc });
    }

    const metadata = {};
    if (CallbackMetadata?.Item) {
      CallbackMetadata.Item.forEach((item) => {
        metadata[item.Name] = item.Value;
      });
    }

    const mpesaReceipt = metadata.MpesaReceiptNumber;
    const phoneNumber = metadata.PhoneNumber;
    const amount = metadata.Amount;

    await db('payments')
      .where({ mpesa_transaction_id: CheckoutRequestID })
      .update({
        status: 'completed',
        mpesa_receipt: mpesaReceipt,
        paid_at: new Date(),
      });

    // Update linked invoice
    const payment = await db('payments')
      .where({ mpesa_transaction_id: CheckoutRequestID })
      .first();
    // Use manual payment_no if set during initiate, otherwise fall back to mpesa_receipt
    if (payment && !payment.payment_no) {
      await db('payments').where({ id: payment.id }).update({ payment_no: mpesaReceipt });
    }

    if (payment?.invoice_id) {
      await db('invoices').where({ id: payment.invoice_id }).update({ status: 'paid' });
    }

    res.json({ ResultCode: 0, ResultDesc: 'Success' });
  } catch (err) {
    console.error('M-Pesa callback error:', err);
    res.status(500).json({ ResultCode: 1, ResultDesc: 'Internal error' });
  }
};

exports.checkStatus = async (req, res) => {
  try {
    const { checkoutRequestID } = req.params;
    const payment = await db('payments')
      .where({ mpesa_transaction_id: checkoutRequestID })
      .first();

    if (!payment) return res.status(404).json({ error: 'Payment not found' });

    res.json({
      id: payment.id,
      paymentNo: payment.payment_no,
      status: payment.status,
      mpesaReceipt: payment.mpesa_receipt,
      paidAt: payment.paid_at,
    });
  } catch (err) {
    console.error('Check status error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.listPayments = async (req, res) => {
  try {
    let query = db('payments')
      .select(
        'payments.*',
        'houses.label as house_label',
        'tenants.name as tenant_name',
        'tenants.phone as tenant_phone'
      )
      .leftJoin('houses', 'payments.house_id', 'houses.id')
      .leftJoin('tenants', 'payments.tenant_id', 'tenants.id')
      .where('payments.status', 'completed');

    if (req.user.role === 'tenant') {
      query = query.where('payments.tenant_id', req.user.id);
    }

    const payments = await query.orderBy('payments.created_at', 'desc');
    res.json(payments);
  } catch (err) {
    console.error('List payments error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.downloadReceipt = async (req, res) => {
  try {
    const { id } = req.params;
    const payment = await db('payments')
      .select('payments.*', 'houses.label as house_label', 'tenants.name as tenant_name')
      .leftJoin('houses', 'payments.house_id', 'houses.id')
      .leftJoin('tenants', 'payments.tenant_id', 'tenants.id')
      .where('payments.id', id)
      .first();

    if (!payment) return res.status(404).json({ error: 'Payment not found' });

    if (req.user.role === 'tenant' && payment.tenant_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=receipt-${payment.payment_no || payment.mpesa_receipt || payment.id}.pdf`
    );
    doc.pipe(res);

    doc.fontSize(24).text('RENT RECEIPT', { align: 'center' });
    doc.moveDown(2);

    doc.fontSize(12);
    doc.text(`Receipt No: ${payment.payment_no || payment.mpesa_receipt || payment.id}`);
    doc.text(`Date: ${payment.paid_at ? new Date(payment.paid_at).toLocaleDateString() : 'N/A'}`);
    doc.moveDown();
    doc.text(`Tenant: ${payment.tenant_name}`);
    doc.text(`House: ${payment.house_label}`);
        doc.text(`Phone: ${payment.phone}`);
    doc.moveDown();
    doc.text(`Amount Paid: KES ${parseFloat(payment.amount).toLocaleString()}`);
    doc.text(`M-Pesa Transaction: ${payment.mpesa_receipt || 'N/A'}`);
    doc.text(`Status: ${payment.status.toUpperCase()}`);
    doc.moveDown(2);
    doc.text('Thank you for your payment!', { align: 'center' });

    doc.end();
  } catch (err) {
    console.error('Download receipt error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
