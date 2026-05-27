const db = require('../config/db');
const { toWebUrl } = require('../middleware/upload');

exports.list = async (req, res) => {
  try {
    const { type, typeId } = req.query;
    let query = db('documents')
      .select('documents.*', 'admins.name as uploaded_by_name')
      .leftJoin('admins', 'documents.uploaded_by', 'admins.id');
    if (type) query = query.where('documentable_type', type);
    if (typeId) query = query.where('documentable_id', typeId);
    if (req.user.role === 'tenant') {
      query = query.where(function () {
        this.where('documentable_type', 'tenant').where('documentable_id', req.user.id)
          .orWhere('documentable_type', 'house').where('documentable_id', req.user.houseId)
          .orWhere('documentable_type', 'general');
      });
    }
    const rows = await query.orderBy('documents.created_at', 'desc');
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const result = rows.map((d) => ({ ...d, url: `${baseUrl}${toWebUrl(d.file_path)}` }));
    res.json(result);
  } catch (err) {
    console.error('List documents error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.upload = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const { documentableType, documentableId, name, description } = req.body;
    const [doc] = await db('documents').insert({
      documentable_type: documentableType || 'general',
      documentable_id: documentableId || null,
      name: name || req.file.originalname,
      file_type: req.file.mimetype,
      file_path: req.file.path,
      file_size: req.file.size,
      description: description || null,
      uploaded_by: req.user.id,
    }).returning('*');
    res.status(201).json(doc);
  } catch (err) {
    console.error('Upload document error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.download = async (req, res) => {
  try {
    const doc = await db('documents').where({ id: req.params.id }).first();
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    if (req.user.role === 'tenant') {
      const allowed = doc.documentable_type === 'general' ||
        (doc.documentable_type === 'tenant' && doc.documentable_id === req.user.id) ||
        (doc.documentable_type === 'house' && doc.documentable_id === req.user.houseId);
      if (!allowed) return res.status(403).json({ error: 'Access denied' });
    }
    res.download(doc.file_path, doc.name);
  } catch (err) {
    console.error('Download document error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.remove = async (req, res) => {
  try {
    const doc = await db('documents').where({ id: req.params.id }).first();
    if (!doc) return res.status(404).json({ error: 'Document not found' });
    const fs = require('fs');
    try { fs.unlinkSync(doc.file_path); } catch {}
    await db('documents').where({ id: req.params.id }).del();
    res.json({ message: 'Document deleted' });
  } catch (err) {
    console.error('Delete document error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
