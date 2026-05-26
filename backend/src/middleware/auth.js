const jwt = require('jsonwebtoken');
const db = require('../config/db');

function authenticate(requiredRole) {
  return async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Access token required' });
      }

      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

      if (requiredRole && decoded.role !== requiredRole) {
        return res.status(403).json({ error: 'Insufficient permissions' });
      }

      // For tenants, verify they are still active
      if (decoded.role === 'tenant') {
        const tenant = await db('tenants').where({ id: decoded.tenantId }).first();
        if (!tenant || !tenant.is_active) {
          return res.status(401).json({ error: 'Account deactivated' });
        }
        req.user = {
          id: tenant.id,
          role: 'tenant',
          houseId: tenant.house_id,
          name: tenant.name,
          phone: tenant.phone,
        };
      } else if (decoded.role === 'admin') {
        const admin = await db('admins').where({ id: decoded.adminId }).first();
        if (!admin) {
          return res.status(401).json({ error: 'Admin not found' });
        }
        req.user = {
          id: admin.id,
          role: 'admin',
          name: admin.name,
          email: admin.email,
        };
      }

      next();
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Access token expired', code: 'TOKEN_EXPIRED' });
      }
      return res.status(401).json({ error: 'Invalid access token' });
    }
  };
}

const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      req.user = decoded;
    }
  } catch {
    // No auth needed, continue
  }
  next();
};

module.exports = { authenticate, optionalAuth };
