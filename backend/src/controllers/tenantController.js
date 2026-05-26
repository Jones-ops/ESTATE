const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { logSecurityEvent } = require('../middleware/securityLog');

exports.register = async (req, res) => {
  try {
    let { name, phone, email, houseId, pin } = req.body;
    phone = phone.replace(/[\s\-]/g, '');
    if (phone.startsWith('+')) phone = phone.slice(1);
    if (phone.startsWith('254')) phone = '0' + phone.slice(3);

    const house = await db('houses').where({ id: houseId }).first();
    if (!house) return res.status(404).json({ error: 'House not found' });
    if (house.status === 'occupied' || house.status === 'assigned') {
      return res.status(409).json({ error: 'House is already occupied or has a pending registration' });
    }

    const hasPin = !!(pin && pin.length >= 4);
    const pinHash = hasPin ? await bcrypt.hash(pin, 12) : '';
    const isActive = hasPin;
    const houseStatus = hasPin ? 'occupied' : 'assigned';

    const [tenant] = await db('tenants')
      .insert({
        name,
        phone,
        email: email || null,
        house_id: houseId,
        pin_hash: pinHash,
        pin_set: hasPin,
        is_active: isActive,
        moved_in_at: hasPin ? new Date() : null,
      })
      .returning('*');

    await db('houses').where({ id: houseId }).update({ status: houseStatus });

    res.status(201).json({
      id: tenant.id,
      name: tenant.name,
      phone: tenant.phone,
      email: tenant.email,
      house_id: tenant.house_id,
      is_active: tenant.is_active,
      pin_set: tenant.pin_set,
      moved_in_at: tenant.moved_in_at,
    });
  } catch (err) {
    console.error('Register tenant error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.list = async (req, res) => {
  try {
    const { active } = req.query;
    let query = db('tenants')
      .select('tenants.*', 'houses.label as house_label')
      .leftJoin('houses', 'tenants.house_id', 'houses.id');

    if (active === 'true') {
      query = query.where(function () {
        this.where('tenants.is_active', true).orWhere('tenants.pin_set', false);
      });
    } else if (active === 'false') {
      query = query.where('tenants.is_active', false).where('tenants.pin_set', true);
    }

    const tenants = await query.orderBy('tenants.created_at', 'desc');
    res.json(tenants);
  } catch (err) {
    console.error('List tenants error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getById = async (req, res) => {
  try {
    const tenant = await db('tenants')
      .select('tenants.*', 'houses.label as house_label')
      .leftJoin('houses', 'tenants.house_id', 'houses.id')
      .where('tenants.id', req.params.id)
      .first();
    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });
    res.json(tenant);
  } catch (err) {
    console.error('Get tenant error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.moveOut = async (req, res) => {
  try {
    const { id } = req.params;
    const tenant = await db('tenants').where({ id, is_active: true }).first();
    if (!tenant) return res.status(404).json({ error: 'Active tenant not found' });

    await db('tenants').where({ id }).update({
      is_active: false,
      moved_out_at: new Date(),
      house_id: null,
    });

    await db('houses').where({ id: tenant.house_id }).update({ status: 'vacant' });

    // Revoke all refresh tokens for this tenant
    await db('refresh_tokens').where({ user_id: id, role: 'tenant' }).del();

    await logSecurityEvent(
      'move_out',
      id,
      'tenant',
      req.ip,
      `Tenant moved out of house ${tenant.house_id}`
    );

    res.json({ message: 'Tenant moved out successfully' });
  } catch (err) {
    console.error('Move out error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.cancelPreRegistration = async (req, res) => {
  try {
    const { id } = req.params;
    const tenant = await db('tenants').where({ id, pin_set: false, is_active: false }).first();
    if (!tenant) return res.status(404).json({ error: 'Pre-registered tenant not found' });

    const houseId = tenant.house_id;
    await db('tenants').where({ id }).del();
    await db('houses').where({ id: houseId }).update({ status: 'vacant' });

    await logSecurityEvent('cancel_preregistration', id, 'tenant', req.ip, 'Pre-registration cancelled');
    res.json({ message: 'Pre-registration cancelled, house freed' });
  } catch (err) {
    console.error('Cancel pre-registration error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.resetPin = async (req, res) => {
  try {
    const { id } = req.params;
    const { newPin } = req.body;

    const tenant = await db('tenants').where({ id }).first();
    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });

    const pinHash = await bcrypt.hash(newPin, 12);
    await db('tenants').where({ id }).update({ pin_hash: pinHash });

    // Force re-auth by revoking refresh tokens
    await db('refresh_tokens').where({ user_id: id, role: 'tenant' }).del();

    res.json({ message: 'PIN reset successfully. Tenant will need to log in again.' });
  } catch (err) {
    console.error('Reset pin error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
