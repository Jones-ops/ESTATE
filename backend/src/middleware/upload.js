const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

function relativePath(absolutePath) {
  const idx = absolutePath.indexOf('uploads');
  return idx !== -1 ? absolutePath.substring(idx).replace(/\\/g, '/') : absolutePath.replace(/\\/g, '/');
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const type = req.baseUrl.includes('documents') ? 'documents' : 'maintenance';
    cb(null, path.join(__dirname, '..', '..', 'uploads', type));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|pdf|doc|docx|xls|xlsx/;
  const extOk = allowed.test(path.extname(file.originalname).toLowerCase());
  const mimeOk = allowed.test(file.mimetype.split('/')[1]);
  if (extOk || mimeOk) return cb(null, true);
  cb(new Error('Only images, PDFs, and office documents are allowed'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 },
});

function toWebUrl(filePath) {
  return `/${relativePath(filePath)}`;
}

module.exports = upload;
module.exports.toWebUrl = toWebUrl;
