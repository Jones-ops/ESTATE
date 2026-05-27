require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const cron = require('node-cron');
const db = require('./config/db');

const authRoutes = require('./routes/auth');
const houseRoutes = require('./routes/houses');
const tenantRoutes = require('./routes/tenants');
const invoiceRoutes = require('./routes/invoices');
const paymentRoutes = require('./routes/payments');
const announcementRoutes = require('./routes/announcements');
const dashboardRoutes = require('./routes/dashboard');
const screeningRoutes = require('./routes/screening');
const leaseRoutes = require('./routes/leases');
const documentRoutes = require('./routes/documents');
const maintenanceRoutes = require('./routes/maintenance');

const app = express();
const PORT = process.env.PORT || 5000;

// Security headers
app.use(helmet());

// CORS — only allow the two React apps
app.use(
  cors({
    origin: [
      process.env.ADMIN_APP_URL || 'http://localhost:5173',
      process.env.TENANT_APP_URL || 'http://localhost:5174',
    ],
    credentials: true,
  })
);

// Rate limiting
const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later' },
});
app.use(globalLimiter);

const authLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { error: 'Too many login attempts, please try again later' },
});

// Body parsing
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Routes
app.use('/api/auth/admin/login', authLimiter);
app.use('/api/auth/tenant/login', authLimiter);
app.use('/api/auth/tenant/register', authLimiter);
app.use('/api/auth/tenant/complete', authLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/houses', houseRoutes);
app.use('/api/tenants', tenantRoutes);
app.use('/api/invoices', invoiceRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/screening', screeningRoutes);
app.use('/api/leases', leaseRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/maintenance', maintenanceRoutes);

// Serve uploaded files
app.use('/uploads', express.static('uploads'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Cron: mark overdue invoices daily at midnight
cron.schedule('0 0 * * *', async () => {
  try {
    const updated = await db('invoices')
      .where('due_date', '<', db.fn.now())
      .where('status', 'pending')
      .update({ status: 'overdue' });
    if (updated > 0) {
      console.log(`[Cron] Marked ${updated} invoice(s) as overdue`);
    }
  } catch (err) {
    console.error('[Cron] Overdue check failed:', err.message);
  }
});

app.listen(PORT, () => {
  console.log(`Estate backend running on port ${PORT}`);
});
