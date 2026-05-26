import { useState, useEffect } from 'react';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function CalendarPage() {
  const [date, setDate] = useState(new Date());
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    api
      .get(`/invoices/calendar?year=${year}&month=${month}`)
      .then(({ data }) => setEvents(data))
      .catch((err) => toast.error(err.response?.data?.error || 'Failed to load calendar'))
      .finally(() => setLoading(false));
  }, [date]);

  const tileClassName = ({ date: tileDate }) => {
    const dateStr = tileDate.toISOString().split('T')[0];
    const event = events.find((e) => {
      const eDate = new Date(e.due_date).toISOString().split('T')[0];
      return eDate === dateStr;
    });
    if (!event) return null;
    if (event.status === 'overdue') return 'bg-red-200 text-red-800 rounded';
    if (event.status === 'paid') return 'bg-green-200 text-green-800 rounded';
    return 'bg-yellow-200 text-yellow-800 rounded';
  };

  const selectedDateEvents = events.filter((e) => {
    const eDate = new Date(e.due_date).toISOString().split('T')[0];
    const sDate = date.toISOString().split('T')[0];
    return eDate === sDate;
  });

  if (loading) return <div>Loading calendar...</div>;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Payment Calendar</h1>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-4 rounded-lg shadow">
          <Calendar
            onChange={setDate}
            value={date}
            tileClassName={tileClassName}
            className="w-full border-0"
          />
          <div className="mt-4 flex space-x-4 text-sm">
            <span className="flex items-center"><span className="w-3 h-3 bg-yellow-200 rounded mr-1"></span> Pending</span>
            <span className="flex items-center"><span className="w-3 h-3 bg-green-200 rounded mr-1"></span> Paid</span>
            <span className="flex items-center"><span className="w-3 h-3 bg-red-200 rounded mr-1"></span> Overdue</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-lg shadow">
          <h2 className="text-lg font-semibold mb-3">
            Due on {date.toLocaleDateString()}
          </h2>
          {selectedDateEvents.length === 0 && (
            <p className="text-gray-500">No invoices due on this date.</p>
          )}
          {selectedDateEvents.map((e) => (
            <div key={e.id} className="border-b py-3 last:border-0">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{e.tenant_name}</p>
                  <p className="text-sm text-gray-500">House {e.house_label}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold">KES {parseFloat(e.amount).toLocaleString()}</p>
                  <span className={`text-xs font-medium ${
                    e.status === 'overdue' ? 'text-red-600' :
                    e.status === 'paid' ? 'text-green-600' : 'text-yellow-600'
                  }`}>
                    {e.status.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
