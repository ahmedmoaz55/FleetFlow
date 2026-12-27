import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { ArrowRight, CarFront, Search, ShoppingCart } from 'lucide-react';
import toast from 'react-hot-toast';
import { vehicleImageSrc } from '../api/vehicleImage';
import { fetchVehicles } from '../store/slices/vehicleSlice';
import { addToCart } from '../store/slices/cartSlice';

export default function Fleet() {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((state) => state.vehicles);
  const cartItems = useSelector((state) => state.cart.items);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    dispatch(fetchVehicles({ page: 1, limit: 100 }));
  }, [dispatch]);

  const categories = useMemo(
    () => ['All', ...new Set(items.map((vehicle) => vehicle.category).filter(Boolean))],
    [items]
  );

  const filteredVehicles = items.filter((vehicle) => {
    const matchesSearch = `${vehicle.make} ${vehicle.model}`.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || vehicle.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const handleAdd = (vehicle) => {
    const inCart = cartItems.find((item) => item.id === vehicle.id)?.quantity ?? 0;
    if (Number(vehicle.quantity) < 1 || vehicle.status === 'maintenance') return;
    if (inCart >= Number(vehicle.quantity)) {
      toast.error('The cart already contains all available units for this vehicle.');
      return;
    }
    dispatch(addToCart({ ...vehicle, image_src: vehicleImageSrc(vehicle) }));
    toast.success(`${vehicle.make} ${vehicle.model} added to your cart.`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-6 border-b border-slate-800 pb-7 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-white sm:gap-3 sm:text-3xl">
            <CarFront className="h-7 w-7 shrink-0 text-blue-400 sm:h-8 sm:w-8" />
            Find your next drive
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-400">
            Choose a vehicle for your dates. Your booking is confirmed after the fleet availability check.
          </p>
        </div>
        <Link
          to="/cart"
          className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-semibold text-slate-100 transition hover:border-blue-400 hover:text-blue-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400"
        >
          <ShoppingCart className="h-4 w-4" />
          Review cart
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mb-7 flex flex-col gap-3 sm:flex-row">
        <label className="relative block flex-1">
          <span className="sr-only">Search cars</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            placeholder="Search make or model"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-900 py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-slate-400 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-400/30"
          />
        </label>
        <label>
          <span className="sr-only">Filter by category</span>
          <select
            value={selectedCategory}
            onChange={(event) => setSelectedCategory(event.target.value)}
            className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm text-white focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-400/30 sm:w-52"
          >
            {categories.map((category) => <option key={category} value={category}>{category === 'All' ? 'All categories' : category}</option>)}
          </select>
        </label>
      </div>

      {error && (
        <div role="alert" className="mb-6 rounded-lg border border-red-400/40 bg-red-950/40 p-4 text-sm text-red-200">
          Could not load the fleet: {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3" aria-label="Loading cars">
          {[0, 1, 2].map((item) => (
            <div key={item} className="h-80 animate-pulse rounded-xl border border-slate-800 bg-slate-900" />
          ))}
        </div>
      ) : filteredVehicles.length ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredVehicles.map((vehicle) => {
            const stock = Number(vehicle.quantity) || 0;
            const inCart = cartItems.find((item) => item.id === vehicle.id)?.quantity ?? 0;
            const unavailable = stock === 0 || vehicle.status === 'maintenance';
            const atCartLimit = inCart >= stock;
            return (
              <article key={vehicle.id} className="min-w-0 overflow-hidden rounded-xl border border-slate-800 bg-slate-900 transition-colors hover:border-slate-600">
                <div className="relative h-52 bg-slate-950">
                  {vehicleImageSrc(vehicle) ? (
                    <img
                      src={vehicleImageSrc(vehicle)}
                      alt={`${vehicle.year} ${vehicle.make} ${vehicle.model}`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-600">
                      <CarFront className="h-14 w-14" aria-hidden="true" />
                    </div>
                  )}
                  <span className="absolute left-3 top-3 rounded-md bg-slate-950/90 px-2.5 py-1 text-xs font-medium text-slate-200">
                    {vehicle.category}
                  </span>
                  {unavailable && (
                    <span className="absolute right-3 top-3 rounded-md bg-red-950 px-2.5 py-1 text-xs font-bold text-red-200">
                      {vehicle.status === 'maintenance' ? 'Unavailable' : 'Out of stock'}
                    </span>
                  )}
                </div>
                <div className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="text-lg font-semibold text-white">{vehicle.make} {vehicle.model}</h2>
                      <p className="mt-1 text-sm text-slate-400">{vehicle.year} · {stock} {stock === 1 ? 'unit' : 'units'} in fleet</p>
                    </div>
                    <p className="shrink-0 text-right text-base font-bold text-white sm:text-lg">
                      ${Number(vehicle.daily_rate).toFixed(2)}
                      <span className="block text-xs font-normal text-slate-400">per day</span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAdd(vehicle)}
                    disabled={unavailable || atCartLimit}
                    className="mt-5 min-h-11 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-300 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-white"
                  >
                    {unavailable ? 'Unavailable' : atCartLimit ? `In cart · ${inCart}` : inCart ? `Add another · ${inCart} in cart` : 'Add to cart'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800 bg-slate-900 px-6 py-16 text-center">
          <p className="font-medium text-slate-200">No cars match those filters.</p>
          <p className="mt-1 text-sm text-slate-400">Try another search or choose a different category.</p>
        </div>
      )}
    </div>
  );
}
