const db = require('../config/db');

async function logSecurityEvent(eventType, userId, role, ipAddress, details) {
  try {
    await db('security_logs').insert({
      event_type: eventType,
      user_id: userId || null,
      role: role || null,
      ip_address: ipAddress || null,
      details: typeof details === 'string' ? details : JSON.stringify(details || {}),
    });
  } catch (err) {
    console.error('Security log insert failed:', err.message);
  }
}

function securityLogger(eventType) {
  return (req, res, next) => {
    const originalSend = res.send.bind(res);
    res.send = function (body) {
      if (res.statusCode >= 400) {
        logSecurityEvent(
          eventType,
          req.user?.id,
          req.user?.role,
          req.ip,
          { method: req.method, path: req.path, statusCode: res.statusCode }
        );
      }
      return originalSend(body);
    };
    next();
  };
}

module.exports = { logSecurityEvent, securityLogger };
