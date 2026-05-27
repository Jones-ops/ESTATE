const db = require('../config/db');
const PDFDocument = require('pdfkit');

exports.list = async (req, res) => {
  try {
    let query = db('leases')
      .select('leases.*', 'tenants.name as tenant_name', 'tenants.phone as tenant_phone', 'houses.label as house_label')
      .leftJoin('tenants', 'leases.tenant_id', 'tenants.id')
      .leftJoin('houses', 'leases.house_id', 'houses.id');
    if (req.user.role === 'tenant') {
      query = query.where('leases.tenant_id', req.user.id);
    }
    const rows = await query.orderBy('leases.created_at', 'desc');
    res.json(rows);
  } catch (err) {
    console.error('List leases error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getById = async (req, res) => {
  try {
    const lease = await db('leases')
      .select('leases.*', 'tenants.name as tenant_name', 'tenants.phone as tenant_phone', 'tenants.email as tenant_email', 'houses.label as house_label')
      .leftJoin('tenants', 'leases.tenant_id', 'tenants.id')
      .leftJoin('houses', 'leases.house_id', 'houses.id')
      .where('leases.id', req.params.id)
      .first();
    if (!lease) return res.status(404).json({ error: 'Lease not found' });
    if (req.user.role === 'tenant' && lease.tenant_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json(lease);
  } catch (err) {
    console.error('Get lease error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.create = async (req, res) => {
  try {
    const { tenantId, houseId, startDate, endDate, monthlyRent, depositAmount, depositPaid, terms } = req.body;
    const tenant = await db('tenants').where({ id: tenantId }).first();
    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });
    const house = await db('houses').where({ id: houseId }).first();
    if (!house) return res.status(404).json({ error: 'House not found' });
    const [lease] = await db('leases').insert({
      tenant_id: tenantId,
      house_id: houseId || tenant.house_id,
      start_date: startDate,
      end_date: endDate || null,
      monthly_rent: monthlyRent || house.monthly_rent,
      deposit_amount: depositAmount || null,
      deposit_paid: depositPaid || false,
      terms: terms || null,
    }).returning('*');
    res.status(201).json(lease);
  } catch (err) {
    console.error('Create lease error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const fields = ['start_date', 'end_date', 'monthly_rent', 'deposit_amount', 'deposit_paid', 'terms'];
    const updates = {};
    for (const f of fields) {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    }
    const [lease] = await db('leases').where({ id }).update(updates).returning('*');
    if (!lease) return res.status(404).json({ error: 'Lease not found' });
    res.json(lease);
  } catch (err) {
    console.error('Update lease error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.sign = async (req, res) => {
  try {
    const { id } = req.params;
    const lease = await db('leases').where({ id }).first();
    if (!lease) return res.status(404).json({ error: 'Lease not found' });
    const updates = { signed_at: new Date() };
    if (req.user.role === 'tenant') {
      if (lease.tenant_id !== req.user.id) return res.status(403).json({ error: 'Access denied' });
      updates.signed_by_tenant = true;
    } else {
      updates.signed_by_landlord = true;
    }
    const [updated] = await db('leases').where({ id }).update(updates).returning('*');
    res.json(updated);
  } catch (err) {
    console.error('Sign lease error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.terminate = async (req, res) => {
  try {
    const { id } = req.params;
    const [lease] = await db('leases').where({ id }).update({
      is_active: false,
      end_date: new Date(),
    }).returning('*');
    if (!lease) return res.status(404).json({ error: 'Lease not found' });
    res.json(lease);
  } catch (err) {
    console.error('Terminate lease error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.generatePdf = async (req, res) => {
  try {
    const lease = await db('leases')
      .select('leases.*', 'tenants.name as tenant_name', 'tenants.phone as tenant_phone', 'tenants.email as tenant_email', 'houses.label as house_label', 'houses.description as house_description')
      .leftJoin('tenants', 'leases.tenant_id', 'tenants.id')
      .leftJoin('houses', 'leases.house_id', 'houses.id')
      .where('leases.id', req.params.id)
      .first();
    if (!lease) return res.status(404).json({ error: 'Lease not found' });
    if (req.user.role === 'tenant' && lease.tenant_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=lease-${lease.id}.pdf`);
    doc.pipe(res);
    doc.fontSize(22).text('LEASE AGREEMENT', { align: 'center' });
    doc.moveDown(2);
    doc.fontSize(12);
    doc.text(`Tenant: ${lease.tenant_name}`);
    doc.text(`Phone: ${lease.tenant_phone}`);
    doc.text(`Email: ${lease.tenant_email || 'N/A'}`);
    doc.moveDown();
    doc.text(`Property: ${lease.house_label}`);
    doc.text(`Description: ${lease.house_description || 'N/A'}`);
    doc.moveDown();
    doc.text(`Start Date: ${new Date(lease.start_date).toLocaleDateString()}`);
    doc.text(`End Date: ${lease.end_date ? new Date(lease.end_date).toLocaleDateString() : 'Ongoing'}`);
    doc.moveDown();
    doc.text(`Monthly Rent: KES ${parseFloat(lease.monthly_rent || 0).toLocaleString()}`);
    if (lease.deposit_amount) doc.text(`Deposit: KES ${parseFloat(lease.deposit_amount).toLocaleString()} ${lease.deposit_paid ? '(Paid)' : '(Unpaid)'}`);
    doc.moveDown();
    doc.text('Terms and Conditions:');
    doc.text(lease.terms || 'Standard terms apply.');
    doc.moveDown(2);
    doc.text(`Signed by Tenant: ${lease.signed_by_tenant ? 'Yes' : 'No'}`);
    doc.text(`Signed by Landlord: ${lease.signed_by_landlord ? 'Yes' : 'No'}`);
    doc.text(`Signed Date: ${lease.signed_at ? new Date(lease.signed_at).toLocaleDateString() : 'Not signed'}`);
    doc.end();
  } catch (err) {
    console.error('Generate lease PDF error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
