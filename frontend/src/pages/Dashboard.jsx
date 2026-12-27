import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Archive, CalendarDays, CarFront, CircleCheck, Clock3 } from 'lucide-react';
import toast from 'react-hot-toast';
import { vehicleImageSrc } from '../api/vehicleImage';
import { clearMyBookingHistory, fetchMyBookings, updateBookingStatus } from '../store/slices/bookingSlice';

function dateLabel(value) {
  const date = String(value ?? '').slice(0, 10);
  return date || '—';
}

function statusClass(status) {
  if (status === 'approved' || status === 'completed') return 'bg-emerald-950 text-emerald-200';
  if (status === 'cancelled') return 'bg-slate-800 text-slate-300';
  return 'bg-amber-950 text-amber-200';
}

export default function Dashboard() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { myBookings, loading, error } = useSelector((state) => state.bookings);

  useEffect(() => {
    dispatch(fetchMyBookings());
  }, [dispatch]);

  const handleCancel = async (booking) => {
    try {
      await dispatch(updateBookingStatus({ id: booking.id, status: 'cancelled' })).unwrap();
      toast.success('Booking cancelled.');
    } catch (message) {
      toast.error(message || 'Could not cancel this booking.');
    }
  };

  const closedBookingCount = myBookings.filter(
    (booking) => booking.status === 'cancelled' || booking.status === 'completed'
  ).length;

  const handleClearHistory = async () => {
    if (!window.confirm('Clear cancelled and completed bookings from your history? Admins will still be able to see these records.')) {
      return;
    }

    try {
      const clearedCount = await dispatch(clearMyBookingHistory()).unwrap();
      toast.success(
        clearedCount
          ? `${clearedCount} closed ${clearedCount === 1 ? 'booking' : 'bookings'} cleared from your history.`
          : 'There were no closed bookings to clear.'
      );
    } catch (message) {
      toast.error(message || 'Could not clear closed bookings.');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">My bookings</h1>
          <p className="mt-2 text-sm text-slate-400">Bookings for {user.name} · {user.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleClearHistory}
            title="Removes cancelled and completed bookings from your view only."
            className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg border border-slate-700 px-3 py-2.5 text-sm font-medium text-slate-300 transition hover:border-slate-500 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400"
          >
            <Archive className="h-4 w-4" aria-hidden="true" />
            Clear closed history
            {closedBookingCount > 0 && <span className="text-slate-400">({closedBookingCount})</span>}
          </button>
          <Link to="/fleet" className="inline-flex min-h-11 w-fit items-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500">
            Find a vehicle
          </Link>
        </div>
      </div>

      {error && <div role="alert" className="mt-6 rounded-lg border border-red-400/40 bg-red-950/40 p-4 text-sm text-red-200">{error}</div>}

      {loading ? (
        <div className="mt-7 space-y-3" aria-label="Loading bookings">
          {[0, 1].map((item) => <div key={item} className="h-32 animate-pulse rounded-xl border border-slate-800 bg-slate-900" />)}
        </div>
      ) : myBookings.length ? (
        <div className="mt-7 space-y-3">
          {myBookings.map((booking) => (
            <article key={booking.id} className="flex flex-col gap-5 rounded-xl border border-slate-800 bg-slate-900 p-5 sm:flex-row sm:items-center">
              {vehicleImageSrc(booking) ? (
                <img src={vehicleImageSrc(booking)} alt="" className="h-20 w-full rounded-lg object-cover sm:w-28" />
              ) : (
                <div className="flex h-20 w-full items-center justify-center rounded-lg bg-slate-950 text-slate-500 sm:w-28">
                  <CarFront className="h-7 w-7" />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-white">{booking.make} {booking.model}</h2>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClass(booking.status)}`}>
                    {booking.status}
                  </span>
                </div>
                <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-400">
                  <CalendarDays className="h-4 w-4 shrink-0" />
                  {dateLabel(booking.start_date)} – {dateLabel(booking.end_date)}
                  <span>·</span>
                  {booking.quantity} {booking.quantity === 1 ? 'vehicle' : 'vehicles'}
                </p>
                <p className="mt-1 text-sm text-slate-300">
                  ${Number(booking.total_cost).toFixed(2)} total
                  {booking.daily_rate && <span className="text-slate-400"> · ${Number(booking.daily_rate).toFixed(2)} / day</span>}
                </p>
              </div>
              {booking.status === 'pending' && (
                <button
                  type="button"
                  onClick={() => handleCancel(booking)}
                  className="min-h-11 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition hover:border-red-400/60 hover:text-red-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-400"
                >
                  Cancel request
                </button>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 px-6 py-16 text-center">
          <Clock3 className="mx-auto h-8 w-8 text-slate-400" />
          <h2 className="mt-4 text-lg font-semibold text-white">No bookings yet</h2>
          <p className="mt-1 text-sm text-slate-400">Place a booking from the fleet and it will appear here.</p>
          <Link to="/fleet" className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500">
            <CircleCheck className="h-4 w-4" /> Browse the fleet
          </Link>
        </div>
      )}
    </div>
  );
}
