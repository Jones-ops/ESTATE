const db = require('../config/db');
const fs = require('fs');
const { toWebUrl } = require('../middleware/upload');

exports.list = async (req, res) => {
  try {
    const { status, priority } = req.query;
    let query = db('maintenance_requests')
      .select(
        'maintenance_requests.*',
        'tenants.name as tenant_name',
        'tenants.phone as tenant_phone',
        'houses.label as house_label',
        'assigned.name as assigned_to_name'
      )
      .leftJoin('tenants', 'maintenance_requests.tenant_id', 'tenants.id')
      .leftJoin('houses', 'maintenance_requests.house_id', 'houses.id')
      .leftJoin('admins as assigned', 'maintenance_requests.assigned_to', 'assigned.id');
    if (req.user.role === 'tenant') {
      query = query.where('maintenance_requests.tenant_id', req.user.id);
    }
    if (status) query = query.where('maintenance_requests.status', status);
    if (priority) query = query.where('maintenance_requests.priority', priority);
    const rows = await query.orderBy('maintenance_requests.created_at', 'desc');

    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const result = await Promise.all(rows.map(async (r) => {
      const images = await db('maintenance_images').where({ request_id: r.id });
      return { ...r, images: images.map((img) => ({ ...img, url: `${baseUrl}${toWebUrl(img.file_path)}` })) };
    }));
    res.json(result);
  } catch (err) {
    console.error('List maintenance error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.getById = async (req, res) => {
  try {
    const request = await db('maintenance_requests')
      .select(
        'maintenance_requests.*',
        'tenants.name as tenant_name',
        'tenants.phone as tenant_phone',
        'houses.label as house_label',
        'assigned.name as assigned_to_name'
      )
      .leftJoin('tenants', 'maintenance_requests.tenant_id', 'tenants.id')
      .leftJoin('houses', 'maintenance_requests.house_id', 'houses.id')
      .leftJoin('admins as assigned', 'maintenance_requests.assigned_to', 'assigned.id')
      .where('maintenance_requests.id', req.params.id)
      .first();
    if (!request) return res.status(404).json({ error: 'Maintenance request not found' });
    if (req.user.role === 'tenant' && request.tenant_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }
    const images = await db('maintenance_images').where({ request_id: request.id });
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    res.json({ ...request, images: images.map((img) => ({ ...img, url: `${baseUrl}${toWebUrl(img.file_path)}` })) });
  } catch (err) {
    console.error('Get maintenance error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.create = async (req, res) => {
  try {
    const { title, description, priority, category } = req.body;
    const tenantId = req.user.id;
    const tenant = await db('tenants').where({ id: tenantId }).first();
    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });
    const [request] = await db('maintenance_requests').insert({
      tenant_id: tenantId,
      house_id: tenant.house_id,
      title,
      description,
      priority: priority || 'medium',
      category: category || null,
    }).returning('*');
    res.status(201).json(request);
  } catch (err) {
    console.error('Create maintenance error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const fields = ['title', 'description', 'priority', 'category'];
    const updates = {};
    for (const f of fields) {
      if (req.body[f] !== undefined) updates[f] = req.body[f];
    }
    const [request] = await db('maintenance_requests').where({ id }).update(updates).returning('*');
    if (!request) return res.status(404).json({ error: 'Maintenance request not found' });
    res.json(request);
  } catch (err) {
    console.error('Update maintenance error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.assign = async (req, res) => {
  try {
    const { id } = req.params;
    const { adminId } = req.body;
    const [request] = await db('maintenance_requests').where({ id }).update({
      assigned_to: adminId || null,
      status: adminId ? 'in_progress' : 'pending',
    }).returning('*');
    if (!request) return res.status(404).json({ error: 'Maintenance request not found' });
    res.json(request);
  } catch (err) {
    console.error('Assign maintenance error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.setStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const valid = ['pending', 'in_progress', 'completed', 'cancelled'];
    if (!valid.includes(status)) return res.status(400).json({ error: 'Invalid status' });
    const updates = { status };
    if (status === 'completed') updates.completed_at = new Date();
    const [request] = await db('maintenance_requests').where({ id }).update(updates).returning('*');
    if (!request) return res.status(404).json({ error: 'Maintenance request not found' });
    res.json(request);
  } catch (err) {
    console.error('Set maintenance status error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.addNote = async (req, res) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;
    const existing = await db('maintenance_requests').where({ id }).first();
    if (!existing) return res.status(404).json({ error: 'Maintenance request not found' });
    const currentNotes = existing.notes || '';
    const newNotes = currentNotes ? `${currentNotes}\n---\n[${new Date().toLocaleString()}] ${req.user.name}: ${notes}` : `[${new Date().toLocaleString()}] ${req.user.name}: ${notes}`;
    const [request] = await db('maintenance_requests').where({ id }).update({ notes: newNotes }).returning('*');
    res.json(request);
  } catch (err) {
    console.error('Add maintenance note error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.uploadImage = async (req, res) => {
  try {
    const { id } = req.params;
    const request = await db('maintenance_requests').where({ id }).first();
    if (!request) return res.status(404).json({ error: 'Maintenance request not found' });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const image = await db('maintenance_images').insert({
      request_id: parseInt(id),
      file_path: req.file.path,
      caption: req.body.caption || null,
      uploaded_by: req.user.role,
    }).returning('*');
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    res.status(201).json({ ...image[0], url: `${baseUrl}${toWebUrl(req.file.path)}` });
  } catch (err) {
    console.error('Upload maintenance image error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
