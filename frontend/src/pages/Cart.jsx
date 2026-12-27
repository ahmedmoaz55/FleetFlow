import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowLeft, CarFront, Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { createBooking } from '../store/slices/bookingSlice';
import { clearCart, removeFromCart, setCartQuantity } from '../store/slices/cartSlice';

function localToday() {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
}

function daysBetween(start, end) {
  if (!start || !end || end < start) return 0;
  return Math.floor((Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86400000) + 1;
}

export default function Cart() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const items = useSelector((state) => state.cart.items);
  const user = useSelector((state) => state.auth.user);
  const [startDate, setStartDate] = useState(localToday());
  const [endDate, setEndDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const today = localToday();
  const days = daysBetween(startDate, endDate);
  const total = useMemo(
    () => items.reduce((sum, item) => sum + Number(item.daily_rate) * item.quantity * days, 0),
    [items, days]
  );

  const handleStartDate = (value) => {
    setStartDate(value);
    if (endDate && endDate < value) setEndDate('');
  };

  const handleCheckout = async (event) => {
    event.preventDefault();
    if (!user) {
      toast.error('Sign in before placing your booking.');
      navigate('/login', { state: { from: '/cart' } });
      return;
    }
    if (!items.length || !days) {
      toast.error('Add a car and choose a valid rental date range.');
      return;
    }

    setSubmitting(true);
    try {
      await dispatch(createBooking({
        start_date: startDate,
        end_date: endDate,
        items: items.map((item) => ({ vehicle_id: item.id, quantity: item.quantity })),
      })).unwrap();
      dispatch(clearCart());
      toast.success('Booking request placed. You can track it in your account.');
      navigate('/dashboard');
    } catch (error) {
      toast.error(error || 'Unable to place this booking. Check the dates and available stock.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link to="/fleet" className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm font-medium text-slate-400 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400">
        <ArrowLeft className="h-4 w-4" /> Back to fleet
      </Link>
      <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Your rental cart</h1>
      <p className="mt-2 text-sm text-slate-400">Choose one date range for the vehicles in this booking.</p>

      {!items.length ? (
        <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900 px-6 py-16 text-center">
          <ShoppingCart className="mx-auto h-8 w-8 text-slate-400" />
          <h2 className="mt-4 text-lg font-semibold text-white">Your cart is empty</h2>
          <p className="mt-1 text-sm text-slate-400">Add a vehicle from the fleet to start a booking.</p>
          <Link to="/fleet" className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500">
            Browse vehicles
          </Link>
        </div>
      ) : (
        <form onSubmit={handleCheckout} className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section aria-label="Cart items" className="space-y-3">
            {items.map((item) => (
              <article key={item.id} className="grid min-w-0 grid-cols-[5rem_minmax(0,1fr)] items-center gap-3 rounded-xl border border-slate-800 bg-slate-900 p-3 sm:flex sm:gap-4 sm:p-4">
                {item.image_src ? (
                  <img
                    src={item.image_src}
                    alt={`${item.make} ${item.model}`}
                    className="h-20 w-20 rounded-lg object-cover sm:w-32"
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-slate-950 text-slate-500 sm:w-32">
                    <CarFront className="h-8 w-8" aria-hidden="true" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold text-white">{item.make} {item.model}</h2>
                  <p className="mt-1 text-sm text-slate-400">{item.year} · ${Number(item.daily_rate).toFixed(2)} / day</p>
                  <p className="mt-1 text-xs text-slate-500">{item.stock} available in fleet</p>
                </div>
                <div className="col-span-2 flex items-center justify-between gap-4 sm:col-span-1 sm:justify-end">
                  <div className="flex items-center rounded-lg border border-slate-700">
                    <button
                      type="button"
                      aria-label={`Remove one ${item.make} ${item.model}`}
                      onClick={() => dispatch(setCartQuantity({ id: item.id, quantity: item.quantity - 1 }))}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-l-lg text-slate-300 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="min-w-9 text-center text-sm font-semibold text-white" aria-live="polite">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label={`Add one ${item.make} ${item.model}`}
                      disabled={item.quantity >= item.stock}
                      onClick={() => dispatch(setCartQuantity({ id: item.id, quantity: item.quantity + 1 }))}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-r-lg text-slate-300 hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:text-slate-600"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${item.make} ${item.model} from cart`}
                    onClick={() => dispatch(removeFromCart(item.id))}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-red-200 hover:bg-red-950/60 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </section>

          <aside className="h-fit rounded-xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="text-base font-semibold text-white">Rental dates</h2>
            <div className="mt-4 space-y-4">
              <label className="block text-sm font-medium text-slate-300">
                Pick-up date
                <input
                  type="date"
                  required
                  min={today}
                  value={startDate}
                  onChange={(event) => handleStartDate(event.target.value)}
                  className="mt-1.5 w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-base text-white focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-400/30 sm:text-sm"
                />
              </label>
              <label className="block text-sm font-medium text-slate-300">
                Return date
                <input
                  type="date"
                  required
                  min={startDate || today}
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                  className="mt-1.5 w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-base text-white focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-400/30 sm:text-sm"
                />
              </label>
            </div>
            {days > 0 && <p className="mt-3 text-sm text-slate-400">{days} rental {days === 1 ? 'day' : 'days'} (pick-up and return dates included)</p>}

            <div className="mt-5 border-t border-slate-800 pt-4">
              <div className="flex justify-between text-sm text-slate-400">
                <span>{items.reduce((sum, item) => sum + item.quantity, 0)} vehicle units</span>
                <span>{days ? `$${total.toFixed(2)}` : 'Choose dates'}</span>
              </div>
              <div className="mt-3 flex justify-between text-base font-semibold text-white">
                <span>Estimated total</span>
                <span>{days ? `$${total.toFixed(2)}` : '—'}</span>
              </div>
            </div>
            <p className="mt-4 text-xs leading-5 text-slate-400">No payment is collected. This places a booking request on your account.</p>
            {user ? (
              <button
                type="submit"
                disabled={!days || submitting || items.some((item) => item.quantity > item.stock || item.stock < 1)}
                className="mt-5 w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-white"
              >
                {submitting ? 'Placing booking…' : 'Place booking'}
              </button>
            ) : (
              <Link
                to="/login"
                state={{ from: '/cart' }}
                className="mt-5 block w-full rounded-lg bg-blue-600 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300"
              >
                Sign in to place booking
              </Link>
            )}
          </aside>
        </form>
      )}
    </div>
  );
}
