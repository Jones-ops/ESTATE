const db = require('../config/db');

exports.adminStats = async (req, res) => {
  try {
    const [
      { count: totalHouses },
      { count: occupiedHouses },
      { count: totalTenants },
      { count: activeTenants },
      { sum: totalCollected },
      { count: pendingInvoices },
      { count: overdueInvoices },
      recentPayments,
      { count: pendingMaintenance },
      { count: pendingScreenings },
    ] = await Promise.all([
      db('houses').count('id as count').first(),
      db('houses').where({ status: 'occupied' }).count('id as count').first(),
      db('tenants').count('id as count').first(),
      db('tenants').where({ is_active: true }).count('id as count').first(),
      db('payments')
        .where('payments.status', 'completed')
        .whereRaw("paid_at >= strftime('%Y-%m-01', 'now')")
        .sum('amount as sum')
        .first(),
      db('invoices').where({ status: 'pending' }).count('id as count').first(),
      db('invoices').where({ status: 'overdue' }).count('id as count').first(),
      db('payments')
        .where('payments.status', 'completed')
        .orderBy('paid_at', 'desc')
        .limit(5)
        .select('payments.*', 'tenants.name as tenant_name', 'houses.label as house_label')
        .leftJoin('tenants', 'payments.tenant_id', 'tenants.id')
        .leftJoin('houses', 'payments.house_id', 'houses.id'),
      db('maintenance_requests').where({ status: 'pending' }).count('id as count').first(),
      db('tenant_screening').where({ screening_status: 'pending' }).count('id as count').first(),
    ]);

    res.json({
      totalHouses: parseInt(totalHouses),
      occupiedHouses: parseInt(occupiedHouses),
      vacantHouses: parseInt(totalHouses) - parseInt(occupiedHouses),
      totalTenants: parseInt(totalTenants),
      activeTenants: parseInt(activeTenants),
      totalCollectedThisMonth: parseFloat(totalCollected || 0),
      pendingInvoices: parseInt(pendingInvoices),
      overdueInvoices: parseInt(overdueInvoices),
      pendingMaintenance: parseInt(pendingMaintenance),
      pendingScreenings: parseInt(pendingScreenings),
      recentPayments,
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

exports.tenantDashboard = async (req, res) => {
  try {
    const tenantId = req.user.id;
    const houseId = req.user.houseId;

    const [pendingInvoices, overdueInvoices, paymentHistory, house, activeRequests, lease] = await Promise.all([
      db('invoices').where({ tenant_id: tenantId, status: 'pending' }).orderBy('due_date'),
      db('invoices').where({ tenant_id: tenantId, status: 'overdue' }).orderBy('due_date'),
      db('payments')
        .where({ tenant_id: tenantId, status: 'completed' })
        .orderBy('created_at', 'desc')
        .limit(10),
      db('houses').where({ id: houseId }).first(),
      db('maintenance_requests')
        .where({ tenant_id: tenantId })
        .whereNot({ status: 'completed' })
        .whereNot({ status: 'cancelled' })
        .orderBy('created_at', 'desc'),
      db('leases').where({ tenant_id: tenantId, is_active: true }).first(),
    ]);

    const totalDue = pendingInvoices.reduce((sum, inv) => sum + parseFloat(inv.amount), 0);
    const totalOverdue = overdueInvoices.reduce((sum, inv) => sum + parseFloat(inv.amount), 0);

    const nearestDue = [...pendingInvoices, ...overdueInvoices].sort(
      (a, b) => new Date(a.due_date) - new Date(b.due_date)
    )[0] || null;

    res.json({
      house: house ? { label: house.label, monthlyRent: house.monthly_rent } : null,
      totalDue,
      totalOverdue,
      nearestDue,
      pendingInvoices,
      paymentHistory,
      activeRequests,
      activeLease: lease,
    });
  } catch (err) {
    console.error('Tenant dashboard error:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
