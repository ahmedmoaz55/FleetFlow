import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CalendarDays, CarFront, CircleDollarSign, ImagePlus, RotateCcw, ShieldCheck, Trash2, Users, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { vehicleImageSrc } from '../api/vehicleImage';
import { fetchAllBookings, fetchAnalytics, updateBookingStatus } from '../store/slices/bookingSlice';
import {
  createVehicle,
  deleteVehicle,
  fetchAdminVehicles,
  restoreVehicle,
  uploadVehicleImage,
  updateVehicle,
} from '../store/slices/vehicleSlice';
import { fetchUsers } from '../store/slices/usersSlice';

const emptyVehicle = () => ({
  make: '',
  model: '',
  year: new Date().getFullYear(),
  plate_number: '',
  category: 'Sedan',
  daily_rate: 65,
  mileage: 0,
  transmission: 'Automatic',
  fuel_type: 'Petrol',
  quantity: 1,
});

function dateLabel(value) {
  return String(value ?? '').slice(0, 10) || '—';
}

function statusClass(status) {
  if (status === 'approved' || status === 'completed') return 'bg-emerald-950 text-emerald-200';
  if (status === 'cancelled') return 'bg-slate-800 text-slate-300';
  return 'bg-amber-950 text-amber-200';
}

export default function AdminDashboard() {
  const dispatch = useDispatch();
  const { allBookings, analytics, adminError: bookingsError } = useSelector((state) => state.bookings);
  const { adminItems: vehicles, adminError: fleetError } = useSelector((state) => state.vehicles);
  const { items: users, error: usersError } = useSelector((state) => state.users);
  const [activeTab, setActiveTab] = useState('bookings');
  const [newVehicle, setNewVehicle] = useState(emptyVehicle);
  const [vehicleDrafts, setVehicleDrafts] = useState({});
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [imageError, setImageError] = useState('');
  const [isImageDragging, setIsImageDragging] = useState(false);
  const [savingVehicle, setSavingVehicle] = useState(false);
  const [uploadingImageId, setUploadingImageId] = useState(null);
  const imagePreviewRef = useRef('');

  useEffect(() => {
    dispatch(fetchAllBookings());
    dispatch(fetchAdminVehicles());
    dispatch(fetchAnalytics());
    dispatch(fetchUsers());
  }, [dispatch]);

  useEffect(() => () => {
    if (imagePreviewRef.current) URL.revokeObjectURL(imagePreviewRef.current);
  }, []);

  const clearSelectedImage = () => {
    if (imagePreviewRef.current) URL.revokeObjectURL(imagePreviewRef.current);
    imagePreviewRef.current = '';
    setImagePreview('');
    setImageFile(null);
  };

  const handleImageSelect = (file) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setImageError('Choose a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setImageError('Image must be 5 MB or smaller.');
      return;
    }
    if (imagePreviewRef.current) URL.revokeObjectURL(imagePreviewRef.current);
    imagePreviewRef.current = URL.createObjectURL(file);
    setImagePreview(imagePreviewRef.current);
    setImageError('');
    setImageFile(file);
  };

  const handleStatusUpdate = async (id, status) => {
    try {
      await dispatch(updateBookingStatus({ id, status })).unwrap();
      dispatch(fetchAnalytics());
      toast.success(`Booking ${status}.`);
    } catch (error) {
      toast.error(error || 'Could not update this booking.');
    }
  };

  const handleAddVehicle = async (event) => {
    event.preventDefault();
    setSavingVehicle(true);
    try {
      const formData = new FormData();
      Object.entries({
        ...newVehicle,
        year: Number(newVehicle.year),
        daily_rate: Number(newVehicle.daily_rate),
        mileage: Number(newVehicle.mileage),
        quantity: Number(newVehicle.quantity),
      }).forEach(([key, value]) => formData.append(key, String(value)));
      if (imageFile) formData.append('image', imageFile);
      await dispatch(createVehicle(formData)).unwrap();
      setNewVehicle(emptyVehicle());
      clearSelectedImage();
      setImageError('');
      dispatch(fetchAnalytics());
      toast.success('Vehicle added to the fleet.');
    } catch (error) {
      toast.error(error || 'Could not add this vehicle.');
    } finally {
      setSavingVehicle(false);
    }
  };

  const handleVehicleSave = async (vehicle) => {
    const draft = vehicleDrafts[vehicle.id] ?? {};
    const quantity = Number(draft.quantity ?? vehicle.quantity);
    const daily_rate = Number(draft.daily_rate ?? vehicle.daily_rate);
    const status = draft.status ?? vehicle.status;
    if (!Number.isInteger(quantity) || quantity < 0 || !Number.isFinite(daily_rate) || daily_rate < 0) {
      toast.error('Enter a valid stock quantity and daily rate.');
      return;
    }
    try {
      await dispatch(updateVehicle({ id: vehicle.id, quantity, daily_rate, status })).unwrap();
      setVehicleDrafts((current) => {
        const next = { ...current };
        delete next[vehicle.id];
        return next;
      });
      dispatch(fetchAnalytics());
      toast.success('Vehicle settings saved.');
    } catch (error) {
      toast.error(error || 'Could not update fleet quantity.');
    }
  };

  const handleVehicleImageUpload = async (vehicleId, file) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Choose a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be 5 MB or smaller.');
      return;
    }

    const formData = new FormData();
    formData.append('image', file);
    setUploadingImageId(vehicleId);
    try {
      await dispatch(uploadVehicleImage({ id: vehicleId, image: formData })).unwrap();
      toast.success('Vehicle photo updated.');
    } catch (error) {
      toast.error(error || 'Could not update this vehicle photo.');
    } finally {
      setUploadingImageId(null);
    }
  };

  const handleArchive = async (vehicle) => {
    if (!window.confirm(`Remove ${vehicle.make} ${vehicle.model} from the public fleet? Existing booking history will be kept.`)) return;
    try {
      await dispatch(deleteVehicle(vehicle.id)).unwrap();
      dispatch(fetchAnalytics());
      toast.success('Vehicle removed from the public fleet.');
    } catch (error) {
      toast.error(error || 'Could not remove this vehicle.');
    }
  };

  const handleRestore = async (vehicle) => {
    try {
      await dispatch(restoreVehicle(vehicle.id)).unwrap();
      dispatch(fetchAnalytics());
      toast.success('Vehicle restored to the public fleet.');
    } catch (error) {
      toast.error(error || 'Could not restore this vehicle.');
    }
  };

  const tabs = [
    { id: 'bookings', label: 'Bookings', count: allBookings.length },
    { id: 'fleet', label: 'Fleet', count: vehicles.filter((vehicle) => vehicle.is_active).length },
    { id: 'users', label: 'Users', count: users.length },
  ];
  const bookingStats = analytics?.bookings ?? {};
  const fleetStats = analytics?.fleet ?? {};

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3 border-b border-slate-800 pb-6">
        <ShieldCheck className="h-8 w-8 text-blue-400" />
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">Fleet administration</h1>
          <p className="mt-1 text-sm text-slate-400">Manage vehicle stock, review customer bookings, and view registered accounts.</p>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
          <p className="flex items-center gap-2 text-sm text-slate-400"><CarFront className="h-4 w-4" /> Vehicles in fleet</p>
          <p className="mt-2 text-2xl font-semibold text-white">{fleetStats.total_vehicles ?? '—'}</p>
          <p className="mt-1 text-xs text-slate-400">{fleetStats.fleet_units ?? 0} total units</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
          <p className="flex items-center gap-2 text-sm text-slate-400"><CalendarDays className="h-4 w-4" /> Bookings</p>
          <p className="mt-2 text-2xl font-semibold text-white">{bookingStats.total_bookings ?? '—'}</p>
          <p className="mt-1 text-xs text-slate-400">{bookingStats.pending_bookings ?? 0} pending</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
          <p className="flex items-center gap-2 text-sm text-slate-400"><Users className="h-4 w-4" /> Registered users</p>
          <p className="mt-2 text-2xl font-semibold text-white">{users.length}</p>
          <p className="mt-1 text-xs text-slate-400">Customer and admin accounts</p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-900 p-4">
          <p className="flex items-center gap-2 text-sm text-slate-400"><CircleDollarSign className="h-4 w-4" /> Booking value</p>
          <p className="mt-2 text-2xl font-semibold text-white">${Number(bookingStats.total_revenue ?? 0).toFixed(2)}</p>
          <p className="mt-1 text-xs text-slate-400">Approved and completed · not paid</p>
        </div>
      </div>

      {(bookingsError || fleetError || usersError) && (
        <div role="alert" className="mt-5 rounded-lg border border-red-400/40 bg-red-950/40 p-4 text-sm text-red-200">
          {bookingsError || fleetError || usersError}
        </div>
      )}

      <div role="tablist" aria-label="Admin sections" className="mt-8 flex gap-2 overflow-x-auto border-b border-slate-800">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400 ${
              activeTab === tab.id
                ? 'border-blue-400 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label} <span className="ml-1 text-xs text-slate-400">{tab.count}</span>
          </button>
        ))}
      </div>

      {activeTab === 'bookings' && (
        <section role="tabpanel" aria-label="Bookings" className="mt-5 space-y-3">
          {allBookings.length ? allBookings.map((booking) => (
            <article key={booking.id} className="flex flex-col gap-4 rounded-xl border border-slate-800 bg-slate-900 p-5 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-white">{booking.make} {booking.model}</h2>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusClass(booking.status)}`}>{booking.status}</span>
                </div>
                <p className="mt-2 text-sm text-slate-300">{booking.customer_name} · {booking.customer_email}</p>
                <p className="mt-1 text-sm text-slate-400">
                  {dateLabel(booking.start_date)} – {dateLabel(booking.end_date)}
                  {' · '}{booking.quantity} {booking.quantity === 1 ? 'unit' : 'units'}
                  {' · '}${Number(booking.total_cost).toFixed(2)}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {booking.status === 'pending' && (
                  <button type="button" onClick={() => handleStatusUpdate(booking.id, 'approved')} className="min-h-11 rounded-lg bg-emerald-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300">
                    Approve
                  </button>
                )}
                {(booking.status === 'pending' || booking.status === 'approved') && (
                  <button type="button" onClick={() => handleStatusUpdate(booking.id, 'cancelled')} className="min-h-11 rounded-lg border border-slate-700 px-3 py-2.5 text-sm font-medium text-slate-300 hover:border-red-400/60 hover:text-red-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-400">
                    Cancel
                  </button>
                )}
                {booking.status === 'approved' && (
                  <button type="button" onClick={() => handleStatusUpdate(booking.id, 'completed')} className="min-h-11 rounded-lg border border-slate-700 px-3 py-2.5 text-sm font-medium text-slate-300 hover:border-blue-400/60 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400">
                    Mark completed
                  </button>
                )}
              </div>
            </article>
          )) : (
            <p className="rounded-lg border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">No bookings have been placed yet.</p>
          )}
        </section>
      )}

      {activeTab === 'fleet' && (
        <section role="tabpanel" aria-label="Fleet inventory" className="mt-5 grid gap-6 lg:grid-cols-[minmax(280px,360px)_minmax(0,1fr)]">
          <form onSubmit={handleAddVehicle} className="h-fit space-y-3 rounded-xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="text-lg font-semibold text-white">Add a vehicle</h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="col-span-2 text-xs font-medium text-slate-300">Make
                <input required value={newVehicle.make} onChange={(event) => setNewVehicle({ ...newVehicle, make: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
              </label>
              <label className="col-span-2 text-xs font-medium text-slate-300">Model
                <input required value={newVehicle.model} onChange={(event) => setNewVehicle({ ...newVehicle, model: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
              </label>
              <label className="text-xs font-medium text-slate-300">Year
                <input type="number" min="1886" max="2200" required value={newVehicle.year} onChange={(event) => setNewVehicle({ ...newVehicle, year: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
              </label>
              <label className="text-xs font-medium text-slate-300">Category
                <select value={newVehicle.category} onChange={(event) => setNewVehicle({ ...newVehicle, category: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white">
                  <option>Sedan</option><option>SUV</option><option>Luxury</option><option>Van</option><option>Electric</option>
                </select>
              </label>
              <label className="text-xs font-medium text-slate-300">Daily rate ($)
                <input type="number" min="0" step="0.01" required value={newVehicle.daily_rate} onChange={(event) => setNewVehicle({ ...newVehicle, daily_rate: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
              </label>
              <label className="text-xs font-medium text-slate-300">Stock quantity
                <input type="number" min="0" step="1" required value={newVehicle.quantity} onChange={(event) => setNewVehicle({ ...newVehicle, quantity: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
              </label>
              <label className="col-span-2 text-xs font-medium text-slate-300">Plate number (optional)
                <input value={newVehicle.plate_number} onChange={(event) => setNewVehicle({ ...newVehicle, plate_number: event.target.value })} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white" />
              </label>
              <div className="col-span-2">
                <span className="text-xs font-medium text-slate-300">Vehicle photo <span className="font-normal text-slate-400">· optional</span></span>
                <div
                  onDragOver={(event) => { event.preventDefault(); setIsImageDragging(true); }}
                  onDragLeave={() => setIsImageDragging(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setIsImageDragging(false);
                    handleImageSelect(event.dataTransfer.files[0]);
                  }}
                  className={`mt-1 flex min-h-36 flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-3 text-center transition-colors ${
                    isImageDragging ? 'border-blue-400 bg-blue-950/40' : 'border-slate-700 bg-slate-950'
                  }`}
                >
                  {imagePreview ? (
                    <img src={imagePreview} alt="Selected vehicle preview" className="h-36 w-full rounded-md object-cover" />
                  ) : (
                    <ImagePlus className="h-7 w-7 text-slate-400" aria-hidden="true" />
                  )}
                  <div className="text-sm text-slate-300">
                    <p>{imageFile ? imageFile.name : 'Drop a vehicle photo here'}</p>
                    <p className="mt-1 text-xs text-slate-400">JPG, PNG, or WebP · up to 5 MB</p>
                  </div>
                  <input
                    id="vehicle-image"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    aria-label="Choose vehicle photo"
                    className="peer sr-only"
                    onChange={(event) => {
                      handleImageSelect(event.target.files[0]);
                      event.target.value = '';
                    }}
                  />
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="vehicle-image"
                      className="inline-flex min-h-11 cursor-pointer items-center rounded-md border border-slate-700 px-3 text-xs font-semibold text-slate-200 hover:border-blue-400 hover:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-blue-400"
                    >
                      Browse files
                    </label>
                    {imageFile && (
                      <button type="button" onClick={clearSelectedImage} className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-slate-300 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400">
                        <X className="h-3.5 w-3.5" /> Remove
                      </button>
                    )}
                  </div>
                </div>
                {imageError && <p role="alert" className="mt-1 text-xs text-red-300">{imageError}</p>}
              </div>
            </div>
            <button type="submit" disabled={savingVehicle} className="min-h-11 w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-300 disabled:cursor-wait disabled:bg-slate-700">
              {savingVehicle ? 'Adding vehicle…' : 'Add to fleet'}
            </button>
          </form>

          <div className="space-y-3">
            {vehicles.map((vehicle) => (
              <article key={vehicle.id} className={`rounded-xl border border-slate-800 bg-slate-900 p-4 ${vehicle.is_active ? '' : 'opacity-70'}`}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  {vehicleImageSrc(vehicle) ? (
                    <img src={vehicleImageSrc(vehicle)} alt="" className="h-16 w-full rounded-lg object-cover sm:w-24" />
                  ) : (
                    <div className="flex h-16 w-full items-center justify-center rounded-lg bg-slate-950 text-slate-500 sm:w-24">
                      <CarFront className="h-6 w-6" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-white">{vehicle.make} {vehicle.model} <span className="font-normal text-slate-400">({vehicle.year})</span></h3>
                          {vehicle.is_active ? (
                            <span className="rounded-full bg-emerald-950 px-2 py-0.5 text-xs text-emerald-200">{vehicle.status}</span>
                          ) : (
                            <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs text-slate-300">removed</span>
                          )}
                    </div>
                    <p className="mt-1 text-sm text-slate-400">{vehicle.category} · ${Number(vehicle.daily_rate).toFixed(2)} / day</p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <label className="text-xs font-medium text-slate-300">
                      Stock
                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={vehicleDrafts[vehicle.id]?.quantity ?? vehicle.quantity}
                        onChange={(event) => setVehicleDrafts({
                          ...vehicleDrafts,
                          [vehicle.id]: { ...vehicleDrafts[vehicle.id], quantity: event.target.value },
                        })}
                        disabled={!vehicle.is_active}
                        className="mt-1 block w-20 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white disabled:text-slate-300"
                      />
                    </label>
                    <label className="text-xs font-medium text-slate-300">
                      Daily rate
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={vehicleDrafts[vehicle.id]?.daily_rate ?? vehicle.daily_rate}
                        onChange={(event) => setVehicleDrafts({
                          ...vehicleDrafts,
                          [vehicle.id]: { ...vehicleDrafts[vehicle.id], daily_rate: event.target.value },
                        })}
                        disabled={!vehicle.is_active}
                        className="mt-1 block w-24 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white disabled:text-slate-300"
                      />
                    </label>
                    <label className="text-xs font-medium text-slate-300">
                      Status
                      <select
                        value={vehicleDrafts[vehicle.id]?.status ?? vehicle.status}
                        onChange={(event) => setVehicleDrafts({
                          ...vehicleDrafts,
                          [vehicle.id]: { ...vehicleDrafts[vehicle.id], status: event.target.value },
                        })}
                        disabled={!vehicle.is_active}
                        className="mt-1 block w-32 rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-sm text-white disabled:text-slate-300"
                      >
                        <option value="available">Available</option>
                        <option value="maintenance">Maintenance</option>
                      </select>
                    </label>
                  </div>
                  {vehicle.is_active && (
                    <div className="flex gap-2">
                      <input
                        id={`vehicle-image-${vehicle.id}`}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="sr-only"
                        disabled={uploadingImageId === vehicle.id}
                        onChange={(event) => {
                          handleVehicleImageUpload(vehicle.id, event.target.files[0]);
                          event.target.value = '';
                        }}
                      />
                      <label
                        htmlFor={`vehicle-image-${vehicle.id}`}
                        className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-200 hover:border-blue-400/60 hover:text-white focus-within:outline focus-within:outline-2 focus-within:outline-blue-400"
                      >
                        <ImagePlus className="h-4 w-4" aria-hidden="true" />
                        {uploadingImageId === vehicle.id ? 'Uploading…' : 'Photo'}
                      </label>
                      <button type="button" onClick={() => handleVehicleSave(vehicle)} className="min-h-11 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-200 hover:border-blue-400/60 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400">
                        Save
                      </button>
                      <button type="button" aria-label={`Remove ${vehicle.make} ${vehicle.model}`} onClick={() => handleArchive(vehicle)} className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-red-200 hover:bg-red-950/60 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-400">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                  {!vehicle.is_active && (
                    <button type="button" onClick={() => handleRestore(vehicle)} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400">
                      <RotateCcw className="h-4 w-4" /> Restore
                    </button>
                  )}
                </div>
              </article>
            ))}
            {!vehicles.length && <p className="rounded-lg border border-slate-800 bg-slate-900 p-8 text-center text-sm text-slate-400">The fleet is empty. Add your first vehicle.</p>}
          </div>
        </section>
      )}

      {activeTab === 'users' && (
        <section role="tabpanel" aria-label="Registered users" className="mt-5">
          <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
            <div className="hidden grid-cols-[1fr_1fr_auto] gap-3 border-b border-slate-800 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-400 sm:grid sm:grid-cols-[1fr_1.3fr_1fr_auto]">
              <span>Name</span><span>Email</span><span className="hidden sm:block">License</span><span>Role</span>
            </div>
            {users.map((account) => (
              <div key={account.id} className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b border-slate-800/70 px-4 py-3 text-sm last:border-0 sm:grid-cols-[1fr_1.3fr_1fr_auto] sm:gap-3">
                <span className="min-w-0 font-medium text-white">{account.name}</span>
                <span className="col-span-2 break-all text-xs text-slate-300 sm:col-span-1 sm:text-sm">{account.email}</span>
                <span className="hidden text-slate-400 sm:block">{account.license_number || '—'}</span>
                <span className="capitalize text-slate-300">{account.role}</span>
              </div>
            ))}
            {!users.length && <p className="p-8 text-center text-sm text-slate-400">No registered users found.</p>}
          </div>
        </section>
      )}
    </div>
  );
}
