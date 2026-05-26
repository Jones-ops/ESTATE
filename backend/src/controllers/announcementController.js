const db = require('../config/db');
const { JSDOM } = require('jsdom');
const DOMPurify = require('dompurify')(new JSDOM('').window);

exports.send = async (req, res) => {
  try {
    const { tenantId, title, message } = req.body;

    const sanitizedTitle = DOMPurify.sanitize(title);
    const sanitizedMessage = DOMPurify.sanitize(message);

    if (tenantId) {
      const tenant = await db('tenants').where({ id: tenantId, is_active: true }).first();
      if (!tenant) return res.status(404).json({ error: 'Active tenant not found' });

      const [announcement] = await db('announcements')
        .insert({
          admin_id: req.user.id,
          tenant_id: tenantId,
          title: sanitizedTitle,
          message: sanitizedMessage,
        })
        .returning('*');

      return res.status(201).json(announcement);
    }

    // Send to all active tenants
    const tenants = await db('tenants').where({ is_active: true });
    const announcements = tenants.map((t) => ({
      admin_id: req.user.id,
      tenant_id: t.id,
      title: sanitizedTitle,
      message: sanitizedMessage,
    }));

    const inserted = await db('announcements').insert(announcements).returning('*');
    res.status(201).json({ count: inserted.length, announcements: inserted });
  } catch (err) {
    console.error('Send announcement error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.listForTenant = async (req, res) => {
  try {
    const announcements = await db('announcements')
      .where({ tenant_id: req.user.id })
      .orderBy('sent_at', 'desc');
    res.json(announcements);
  } catch (err) {
    console.error('List tenant announcements error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.listAll = async (req, res) => {
  try {
    const announcements = await db('announcements')
      .select('announcements.*', 'tenants.name as tenant_name', 'houses.label as house_label')
      .leftJoin('tenants', 'announcements.tenant_id', 'tenants.id')
      .leftJoin('houses', 'tenants.house_id', 'houses.id')
      .orderBy('announcements.sent_at', 'desc');
    res.json(announcements);
  } catch (err) {
    console.error('List all announcements error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
