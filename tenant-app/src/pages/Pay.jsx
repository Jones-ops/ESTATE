import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function Pay() {
  const [invoices, setInvoices] = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState('');
  const [customAmount, setCustomAmount] = useState('');
  const [paymentNo, setPaymentNo] = useState('');
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    api
      .get('/invoices?status=pending')
      .then(({ data }) => setInvoices(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleInvoiceChange = (e) => {
    const id = e.target.value;
    setSelectedInvoice(id);
    if (id) {
      const inv = invoices.find((i) => i.id === id);
      if (inv) setCustomAmount(String(parseFloat(inv.amount)));
    }
  };

  const handlePay = async (e) => {
    e.preventDefault();
    setPaying(true);
    setStatus(null);
    try {
      const amount = parseFloat(customAmount);
      if (!amount || amount <= 0) {
        toast.error('Enter a valid amount');
        setPaying(false);
        return;
      }

      const payload = { amount };
      if (paymentNo.trim()) {
        payload.paymentNo = paymentNo.trim();
      }
      if (selectedInvoice) {
        payload.invoiceId = selectedInvoice;
      } else {
        payload.description = 'Custom Rent Payment';
      }

      const { data } = await api.post('/payments/initiate', payload);
      setStatus({ type: 'pending', message: 'STK Push sent! Check your phone and enter your M-Pesa PIN.' });
      toast.success('Payment prompt sent to your phone');

      const poll = setInterval(async () => {
        try {
          const { data: statusData } = await api.get(`/payments/status/${data.checkoutRequestID}`);
          if (statusData.status === 'completed') {
            setStatus({ type: 'success', message: `Payment complete! ${statusData.paymentNo ? `Payment #: ${statusData.paymentNo}` : `Receipt: ${statusData.mpesaReceipt}`}` });
            toast.success('Payment successful!');
            clearInterval(poll);
            setPaying(false);
          } else if (statusData.status === 'failed') {
            setStatus({ type: 'error', message: 'Payment failed. Please try again.' });
            toast.error('Payment failed');
            clearInterval(poll);
            setPaying(false);
          }
        } catch {
          clearInterval(poll);
          setPaying(false);
        }
      }, 3000);

      setTimeout(() => {
        clearInterval(poll);
        setPaying(false);
      }, 120000);
    } catch (err) {
      toast.error(err.response?.data?.error || 'Payment initiation failed');
      setPaying(false);
    }
  };

  if (loading) return <div className="text-center py-8">Loading...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Pay Rent</h1>

      <form onSubmit={handlePay} className="bg-white p-6 rounded-lg shadow max-w-md">
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Pending Invoice (optional — pre-fills amount)</label>
          <select
            value={selectedInvoice}
            onChange={handleInvoiceChange}
            className="w-full px-3 py-2 border rounded"
          >
            <option value="">No invoice — custom payment</option>
            {invoices.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.description || 'Rent'} - KES {parseFloat(inv.amount).toLocaleString()} (Due: {new Date(inv.due_date).toLocaleDateString()})
              </option>
            ))}
          </select>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Payment Number <span className="text-gray-400 font-normal">(optional — leave blank for auto-generated)</span></label>
          <input
            type="text"
            value={paymentNo}
            onChange={(e) => setPaymentNo(e.target.value)}
            placeholder="Enter payment number manually"
            maxLength={100}
            className="w-full px-3 py-2 border rounded"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Amount (KES)</label>
          <input
            type="number"
            value={customAmount}
            onChange={(e) => setCustomAmount(e.target.value)}
            required
            min={1}
            placeholder="Enter amount manually"
            className="w-full px-3 py-2 border rounded"
          />
        </div>

        <button
          type="submit"
          disabled={paying}
          className="w-full bg-green-600 text-white py-3 rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium"
        >
          {paying ? 'Processing... Check your phone' : 'Pay via M-Pesa'}
        </button>

        {status && (
          <div className={`mt-4 p-3 rounded text-sm ${
            status.type === 'success' ? 'bg-green-100 text-green-700' :
            status.type === 'error' ? 'bg-red-100 text-red-700' :
            'bg-blue-100 text-blue-700'
          }`}>
            {status.message}
          </div>
        )}
      </form>
    </div>
  );
}
