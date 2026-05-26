const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const db = require('../config/db');
const { logSecurityEvent } = require('../middleware/securityLog');

function generateAccessToken(payload) {
  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m',
  });
}

function generateRefreshToken() {
  return uuidv4();
}

exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    const admin = await db('admins').where({ email }).first();

    if (!admin) {
      await logSecurityEvent('login_failure', null, null, req.ip, `Failed admin login for ${email}`);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, admin.password_hash);
    if (!valid) {
      await logSecurityEvent('login_failure', admin.id, 'admin', req.ip, 'Wrong password');
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const accessToken = generateAccessToken({
      adminId: admin.id,
      role: 'admin',
      email: admin.email,
    });

    const refreshToken = generateRefreshToken();
    await db('refresh_tokens').insert({
      token: refreshToken,
      user_id: admin.id,
      role: 'admin',
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      accessToken,
      user: { id: admin.id, name: admin.name, email: admin.email, role: 'admin' },
    });
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.tenantLogin = async (req, res) => {
  try {
    const { houseLabel, pin } = req.body;

    const house = await db('houses').where({ label: houseLabel }).first();
    if (!house) {
      await logSecurityEvent('login_failure', null, null, req.ip, `Unknown house label: ${houseLabel}`);
      return res.status(401).json({ error: 'Invalid house number or PIN' });
    }

    const tenant = await db('tenants')
      .where({ house_id: house.id })
      .orderBy('created_at', 'desc')
      .first();

    if (!tenant) {
      await logSecurityEvent('login_failure', null, null, req.ip, `No tenant for house ${houseLabel}`);
      return res.status(401).json({ error: 'Invalid house number or PIN' });
    }

    if (!tenant.pin_set) {
      return res.status(401).json({
        error: 'Please complete your registration first by setting a PIN',
        code: 'REGISTRATION_INCOMPLETE',
        tenantId: tenant.id,
      });
    }

    if (!tenant.is_active) {
      await logSecurityEvent('login_failure', tenant.id, 'tenant', req.ip, 'Account deactivated');
      return res.status(401).json({ error: 'Account deactivated' });
    }

    const valid = await bcrypt.compare(pin, tenant.pin_hash);
    if (!valid) {
      await logSecurityEvent('login_failure', tenant.id, 'tenant', req.ip, 'Wrong PIN');
      return res.status(401).json({ error: 'Invalid house number or PIN' });
    }

    const accessToken = generateAccessToken({
      tenantId: tenant.id,
      houseId: tenant.house_id,
      role: 'tenant',
      isActive: tenant.is_active,
    });

    const refreshToken = generateRefreshToken();
    await db('refresh_tokens').insert({
      token: refreshToken,
      user_id: tenant.id,
      role: 'tenant',
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      accessToken,
      user: {
        id: tenant.id,
        name: tenant.name,
        phone: tenant.phone,
        email: tenant.email,
        houseLabel: house.label,
        role: 'tenant',
      },
    });
  } catch (err) {
    console.error('Tenant login error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.completeRegistration = async (req, res) => {
  try {
    const { houseId, phone, pin } = req.body;

    const house = await db('houses').where({ id: houseId, status: 'assigned' }).first();
    if (!house) {
      return res.status(404).json({ error: 'No pre-registered house found' });
    }

    const tenant = await db('tenants')
      .where({ house_id: houseId, pin_set: false, is_active: false })
      .first();

    if (!tenant) {
      return res.status(404).json({ error: 'No pending registration found for this house' });
    }

    const normalizedPhone = phone.replace(/[\s\-]/g, '');
    const tenantPhone = tenant.phone.replace(/[\s\-]/g, '');
    if (normalizedPhone !== tenantPhone) {
      return res.status(401).json({ error: 'Phone number does not match our records' });
    }

    const pinHash = await bcrypt.hash(pin, 12);

    await db('tenants').where({ id: tenant.id }).update({
      pin_hash: pinHash,
      pin_set: true,
      is_active: true,
      moved_in_at: new Date(),
    });

    await db('houses').where({ id: houseId }).update({ status: 'occupied' });

    const accessToken = generateAccessToken({
      tenantId: tenant.id,
      houseId: house.id,
      role: 'tenant',
      isActive: true,
    });

    const refreshToken = generateRefreshToken();
    await db('refresh_tokens').insert({
      token: refreshToken,
      user_id: tenant.id,
      role: 'tenant',
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      accessToken,
      user: {
        id: tenant.id,
        name: tenant.name,
        phone: tenant.phone,
        email: tenant.email,
        houseLabel: house.label,
        role: 'tenant',
      },
    });
  } catch (err) {
    console.error('Complete registration error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.refreshToken = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      return res.status(401).json({ error: 'Refresh token required' });
    }

    const stored = await db('refresh_tokens').where({ token }).first();
    if (!stored || new Date(stored.expires_at) < new Date()) {
      if (stored) {
        await db('refresh_tokens').where({ id: stored.id }).del();
      }
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    // Delete old token (rotation)
    await db('refresh_tokens').where({ id: stored.id }).del();

    let accessToken;
    if (stored.role === 'admin') {
      const admin = await db('admins').where({ id: stored.user_id }).first();
      if (!admin) return res.status(401).json({ error: 'Admin not found' });
      accessToken = generateAccessToken({
        adminId: admin.id,
        role: 'admin',
        email: admin.email,
      });
    } else {
      const tenant = await db('tenants').where({ id: stored.user_id }).first();
      if (!tenant || !tenant.is_active) {
        return res.status(401).json({ error: 'Tenant deactivated' });
      }
      accessToken = generateAccessToken({
        tenantId: tenant.id,
        houseId: tenant.house_id,
        role: 'tenant',
        isActive: tenant.is_active,
      });
    }

    const newRefreshToken = generateRefreshToken();
    await db('refresh_tokens').insert({
      token: newRefreshToken,
      user_id: stored.user_id,
      role: stored.role,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({ accessToken });
  } catch (err) {
    console.error('Refresh token error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.tenantRegister = async (req, res) => {
  try {
    let { name, phone, email, houseId, pin } = req.body;
    phone = phone.replace(/[\s\-]/g, '');
    if (phone.startsWith('+')) phone = phone.slice(1);
    if (phone.startsWith('254')) phone = '0' + phone.slice(3);

    const house = await db('houses').where({ id: houseId }).first();
    if (!house) return res.status(404).json({ error: 'House not found' });
    if (house.status === 'occupied' || house.status === 'assigned') {
      return res.status(409).json({ error: 'House is already occupied or reserved' });
    }

    const pinHash = await bcrypt.hash(pin, 12);

    const [tenant] = await db('tenants')
      .insert({
        name,
        phone,
        email: email || null,
        house_id: houseId,
        pin_hash: pinHash,
        is_active: true,
        moved_in_at: new Date(),
      })
      .returning('*');

    await db('houses').where({ id: houseId }).update({ status: 'occupied' });

    const accessToken = generateAccessToken({
      tenantId: tenant.id,
      houseId: tenant.house_id,
      role: 'tenant',
      isActive: tenant.is_active,
    });

    const refreshToken = generateRefreshToken();
    await db('refresh_tokens').insert({
      token: refreshToken,
      user_id: tenant.id,
      role: 'tenant',
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(201).json({
      accessToken,
      user: {
        id: tenant.id,
        name: tenant.name,
        phone: tenant.phone,
        email: tenant.email,
        houseLabel: house.label,
        role: 'tenant',
      },
    });
  } catch (err) {
    console.error('Tenant registration error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.logout = async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (token) {
      await db('refresh_tokens').where({ token }).del();
    }
    res.clearCookie('refreshToken');
    res.json({ message: 'Logged out' });
  } catch (err) {
    console.error('Logout error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
