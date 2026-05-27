const db = require('../config/db');

exports.list = async (req, res) => {
  try {
    const { status } = req.query;
    let query = db('tenant_screening')
      .select('tenant_screening.*', 'tenants.name as tenant_name', 'tenants.phone as tenant_phone', 'houses.label as house_label')
      .leftJoin('tenants', 'tenant_screening.tenant_id', 'tenants.id')
      .leftJoin('houses', 'tenants.house_id', 'houses.id');
    if (status) query = query.where('tenant_screening.screening_status', status);
    const rows = await query.orderBy('tenant_screening.created_at', 'desc');
    res.json(rows);
  } catch (err) {
    console.error('List screenings error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getById = async (req, res) => {
  try {
    const screening = await db('tenant_screening')
      .select('tenant_screening.*', 'tenants.name as tenant_name', 'tenants.phone as tenant_phone', 'tenants.email as tenant_email', 'houses.label as house_label')
      .leftJoin('tenants', 'tenant_screening.tenant_id', 'tenants.id')
      .leftJoin('houses', 'tenants.house_id', 'houses.id')
      .where('tenant_screening.id', req.params.id)
      .first();
    if (!screening) return res.status(404).json({ error: 'Screening not found' });
    res.json(screening);
  } catch (err) {
    console.error('Get screening error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.create = async (req, res) => {
  try {
    const { tenantId } = req.body;
    const tenant = await db('tenants').where({ id: tenantId }).first();
    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });
    const existing = await db('tenant_screening').where({ tenant_id: tenantId }).first();
    if (existing) return res.status(409).json({ error: 'Screening already exists for this tenant' });
    const [screening] = await db('tenant_screening').insert({ tenant_id: tenantId }).returning('*');
    res.status(201).json(screening);
  } catch (err) {
    console.error('Create screening error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const fields = ['id_number', 'id_type', 'referee_name', 'referee_phone', 'referee_relationship', 'employer_name', 'employer_phone', 'employment_status', 'notes'];
    const updates = {};
    for (const f of fields) {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    }
    const [screening] = await db('tenant_screening').where({ id }).update(updates).returning('*');
    if (!screening) return res.status(404).json({ error: 'Screening not found' });
    res.json(screening);
  } catch (err) {
    console.error('Update screening error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.verifyId = async (req, res) => {
  try {
    const { id } = req.params;
    const [screening] = await db('tenant_screening').where({ id }).update({
      id_verified: true,
      id_verified_at: new Date(),
      id_verified_by: req.user.id,
    }).returning('*');
    if (!screening) return res.status(404).json({ error: 'Screening not found' });
    res.json(screening);
  } catch (err) {
    console.error('Verify ID error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.addReferenceFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const { refereeFeedback } = req.body;
    const [screening] = await db('tenant_screening').where({ id }).update({
      referee_feedback: refereeFeedback,
      referee_contacted_at: new Date(),
    }).returning('*');
    if (!screening) return res.status(404).json({ error: 'Screening not found' });
    res.json(screening);
  } catch (err) {
    console.error('Reference feedback error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.calculateRiskScore = async (req, res) => {
  try {
    const { id } = req.params;
    const screening = await db('tenant_screening').where({ id }).first();
    if (!screening) return res.status(404).json({ error: 'Screening not found' });

    const tenantId = screening.tenant_id;
    const tenant = await db('tenants').where({ id: tenantId }).first();
    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });

    const [paymentStats] = await db('payments')
      .where({ tenant_id: tenantId, status: 'completed' })
      .select(
        db.raw('COUNT(*) as total_payments'),
        db.raw('COALESCE(SUM(amount), 0) as total_paid'),
        db.raw('COALESCE(AVG(amount), 0) as avg_payment')
      );

    const [overdueCount] = await db('invoices')
      .where({ tenant_id: tenantId, status: 'overdue' })
      .count('id as count')
      .first();

    const [lateCount] = await db('invoices')
      .where({ tenant_id: tenantId, status: 'paid' })
      .whereRaw("paid_at IS NULL OR paid_at > due_date")
      .count('id as count')
      .first();

    const overdue = parseInt(overdueCount.count);
    const latePayments = parseInt(lateCount.count);
    const hasPaymentHistory = parseInt(paymentStats.total_payments) > 0;

    let score = 50;
    if (hasPaymentHistory) {
      score += 20;
      if (overdue === 0) score += 15;
      else score -= overdue * 10;
      if (latePayments === 0) score += 15;
      else score -= latePayments * 5;
    } else {
      score -= 10;
    }
    score = Math.max(0, Math.min(100, score));

    let level = 'high';
    if (score >= 70) level = 'low';
    else if (score >= 40) level = 'medium';

    const [updated] = await db('tenant_screening').where({ id }).update({ risk_score: score, risk_level: level }).returning('*');
    res.json(updated);
  } catch (err) {
    console.error('Risk score error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.approve = async (req, res) => {
  try {
    const { id } = req.params;
    const [screening] = await db('tenant_screening').where({ id }).update({
      screening_status: 'cleared',
      screened_by: req.user.id,
      screened_at: new Date(),
    }).returning('*');
    if (!screening) return res.status(404).json({ error: 'Screening not found' });
    res.json(screening);
  } catch (err) {
    console.error('Approve screening error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.reject = async (req, res) => {
  try {
    const { id } = req.params;
    const [screening] = await db('tenant_screening').where({ id }).update({
      screening_status: 'rejected',
      screened_by: req.user.id,
      screened_at: new Date(),
    }).returning('*');
    if (!screening) return res.status(404).json({ error: 'Screening not found' });
    res.json(screening);
  } catch (err) {
    console.error('Reject screening error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
