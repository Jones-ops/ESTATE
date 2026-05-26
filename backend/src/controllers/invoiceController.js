const db = require('../config/db');

exports.list = async (req, res) => {
  try {
    const query = db('invoices')
      .select('invoices.*', 'houses.label as house_label', 'tenants.name as tenant_name')
      .leftJoin('houses', 'invoices.house_id', 'houses.id')
      .leftJoin('tenants', 'invoices.tenant_id', 'tenants.id');

    if (req.user.role === 'tenant') {
      query.where('invoices.tenant_id', req.user.id);
    }

    if (req.query.status) {
      query.where('invoices.status', req.query.status);
    }

    const invoices = await query.orderBy('invoices.created_at', 'desc');
    res.json(invoices);
  } catch (err) {
    console.error('List invoices error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.create = async (req, res) => {
  try {
    const { tenantId, amount, dueDate, description } = req.body;

    const tenant = await db('tenants').where({ id: tenantId, is_active: true }).first();
    if (!tenant) return res.status(404).json({ error: 'Active tenant not found' });

    const [invoice] = await db('invoices')
      .insert({
        tenant_id: tenantId,
        house_id: tenant.house_id,
        amount,
        due_date: dueDate,
        description: description || null,
        status: 'pending',
      })
      .returning('*');

    res.status(201).json(invoice);
  } catch (err) {
    console.error('Create invoice error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, amount, dueDate, description } = req.body;
    const updates = {};
    if (status !== undefined) updates.status = status;
    if (amount !== undefined) updates.amount = amount;
    if (dueDate !== undefined) updates.due_date = dueDate;
    if (description !== undefined) updates.description = description;

    const [invoice] = await db('invoices').where({ id }).update(updates).returning('*');
    if (!invoice) return res.status(404).json({ error: 'Invoice not found' });
    res.json(invoice);
  } catch (err) {
    console.error('Update invoice error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.markOverdue = async (req, res) => {
  try {
    const updated = await db('invoices')
      .where('due_date', '<', db.fn.now())
      .where('status', 'pending')
      .update({ status: 'overdue' });

    res.json({ message: `${updated} invoice(s) marked as overdue` });
  } catch (err) {
    console.error('Mark overdue error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

function lastDayOfMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

exports.generateMonthlyInvoices = async (req, res) => {
  try {
    const activeTenants = await db('tenants')
      .select('tenants.*', 'houses.monthly_rent', 'houses.rent_due_day', 'houses.label as house_label')
      .join('houses', 'tenants.house_id', 'houses.id')
      .where('tenants.is_active', true);

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const startOfMonth = `${year}-${String(month).padStart(2, '0')}-01`;

    const existingInvoices = await db('invoices')
      .where('due_date', '>=', startOfMonth)
      .whereRaw("CAST(strftime('%m', due_date) AS INTEGER) = ?", [month])
      .whereRaw("CAST(strftime('%Y', due_date) AS INTEGER) = ?", [year]);

    const existingTenantIds = new Set(existingInvoices.map((i) => i.tenant_id));

    const created = [];
    const skipped = [];

    for (const tenant of activeTenants) {
      if (existingTenantIds.has(tenant.id)) {
        skipped.push(tenant.house_label);
        continue;
      }

      const dueDay = Math.min(tenant.rent_due_day || 5, lastDayOfMonth(year, month));
      const dueDate = `${year}-${String(month).padStart(2, '0')}-${String(dueDay).padStart(2, '0')}`;

      const [invoice] = await db('invoices')
        .insert({
          tenant_id: tenant.id,
          house_id: tenant.house_id,
          amount: tenant.monthly_rent,
          due_date: dueDate,
          description: `Rent for ${new Date(year, month - 1).toLocaleString('default', { month: 'long', year: 'numeric' })}`,
          status: 'pending',
        })
        .returning('*');

      created.push(invoice);
    }

    res.status(201).json({
      message: `Generated ${created.length} invoice(s) for the current month`,
      created: created.length,
      skipped: skipped.length,
      details: skipped.length > 0
        ? `${skipped.length} tenant(s) already have invoices this month`
        : undefined,
    });
  } catch (err) {
    console.error('Generate monthly invoices error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getCalendar = async (req, res) => {
  try {
    const { year, month } = req.query;
    let query = db('invoices')
      .select(
        'invoices.id',
        'invoices.amount',
        'invoices.due_date',
        'invoices.status',
        'houses.label as house_label',
        'tenants.name as tenant_name'
      )
      .leftJoin('houses', 'invoices.house_id', 'houses.id')
      .leftJoin('tenants', 'invoices.tenant_id', 'tenants.id');

    if (year) {
      query = query.whereRaw("CAST(strftime('%Y', due_date) AS INTEGER) = ?", [parseInt(year)]);
    }
    if (month) {
      query = query.whereRaw("CAST(strftime('%m', due_date) AS INTEGER) = ?", [parseInt(month)]);
    }

    const invoices = await query.orderBy('due_date');
    res.json(invoices);
  } catch (err) {
    console.error('Calendar error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
