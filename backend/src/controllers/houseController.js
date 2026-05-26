const db = require('../config/db');

exports.list = async (req, res) => {
  try {
    const rows = await db('houses')
      .select(
        'houses.*',
        'tenants.id as tenant_id',
        'tenants.name as tenant_name',
        'tenants.phone as tenant_phone',
        'tenants.email as tenant_email',
        'tenants.is_active as tenant_is_active',
        'tenants.moved_in_at as tenant_moved_in_at'
      )
      .leftJoin('tenants', function () {
        this.on('houses.id', 'tenants.house_id').andOn('tenants.is_active', db.raw('?', [true]));
      })
      .orderBy('houses.label');

    const houses = rows.map((h) => ({
      ...h,
      current_tenant: h.tenant_id
        ? {
            id: h.tenant_id,
            name: h.tenant_name,
            phone: h.tenant_phone,
            email: h.tenant_email,
            is_active: h.tenant_is_active,
            moved_in_at: h.tenant_moved_in_at,
          }
        : null,
    }));

    // Clean up flat tenant columns
    houses.forEach((h) => {
      delete h.tenant_id;
      delete h.tenant_name;
      delete h.tenant_phone;
      delete h.tenant_email;
      delete h.tenant_is_active;
      delete h.tenant_moved_in_at;
    });

    res.json(houses);
  } catch (err) {
    console.error('List houses error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getAll = async (req, res) => {
  try {
    const houses = await db('houses').orderBy('label');
    res.json(houses);
  } catch (err) {
    console.error('Get all houses error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getAvailable = async (req, res) => {
  try {
    const houses = await db('houses').where({ status: 'vacant' }).orderBy('label');
    res.json(houses);
  } catch (err) {
    console.error('Get available houses error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getAssigned = async (req, res) => {
  try {
    const houses = await db('houses').where({ status: 'assigned' }).orderBy('label');
    res.json(houses);
  } catch (err) {
    console.error('Get assigned houses error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.create = async (req, res) => {
  try {
    const { label, description, monthlyRent, rentDueDay } = req.body;
    const existing = await db('houses').where({ label }).first();
    if (existing) {
      return res.status(409).json({ error: 'A house with this label already exists' });
    }
    const [house] = await db('houses')
      .insert({
        label,
        description: description || null,
        monthly_rent: monthlyRent || 0,
        rent_due_day: rentDueDay ?? 5,
        status: 'vacant',
      })
      .returning('*');
    res.status(201).json(house);
  } catch (err) {
    console.error('Create house error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { label, description, monthlyRent, status, rentDueDay } = req.body;
    const updates = {};
    if (label !== undefined) updates.label = label;
    if (description !== undefined) updates.description = description;
    if (monthlyRent !== undefined) updates.monthly_rent = monthlyRent;
    if (status !== undefined) updates.status = status;
    if (rentDueDay !== undefined) updates.rent_due_day = rentDueDay;

    const [house] = await db('houses').where({ id }).update(updates).returning('*');
    if (!house) return res.status(404).json({ error: 'House not found' });
    res.json(house);
  } catch (err) {
    console.error('Update house error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.remove = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await db('houses').where({ id }).del();
    if (!deleted) return res.status(404).json({ error: 'House not found' });
    res.json({ message: 'House deleted' });
  } catch (err) {
    console.error('Delete house error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
