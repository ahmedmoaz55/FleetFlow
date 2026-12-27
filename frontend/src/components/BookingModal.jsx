
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { createBooking } from '../store/slices/bookingSlice';
import toast from 'react-hot-toast';
import { X, CarFront, ShieldCheck } from 'lucide-react';
import { vehicleImageSrc } from '../api/vehicleImage';

export default function BookingModal({ vehicle, onClose }) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [includeInsurance, setIncludeInsurance] = useState(true);
  const dispatch = useDispatch();

  const days = startDate && endDate ? Math.max(1, Math.ceil((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24))) : 0;
  const baseCost = days * Number(vehicle.daily_rate);
  const insuranceCost = includeInsurance ? days * 15 : 0;
  const tax = (baseCost + insuranceCost) * 0.05; // 5% tax
  const totalCost = baseCost + insuranceCost + tax;

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await dispatch(createBooking({ vehicle_id: vehicle.id, start_date: startDate, end_date: endDate })).unwrap();
      toast.success('Vehicle booked successfully!');
      onClose();
    } catch (err) {
      toast.error(err || 'Failed to book vehicle');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/80 p-3 backdrop-blur-md sm:items-center sm:p-4">
      <div className="my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl sm:max-h-[calc(100dvh-2rem)]">
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 p-4 sm:p-6">
          <div className="min-w-0">
            <h3 className="text-xl font-bold text-white">Book {vehicle.make} {vehicle.model}</h3>
            <p className="text-xs text-indigo-400 font-medium">Plate: {vehicle.plate_number} • {vehicle.year}</p>
          </div>
          <button type="button" aria-label="Close booking dialog" onClick={onClose} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-400"><X className="h-5 w-5" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-5 p-4 sm:p-6">
          <div className="flex items-center gap-4 bg-slate-950 p-3.5 rounded-xl border border-slate-800">
            {vehicleImageSrc(vehicle) ? (
              <img src={vehicleImageSrc(vehicle)} alt={vehicle.model} className="w-24 h-16 object-cover rounded-lg" />
            ) : (
              <div className="flex h-16 w-24 items-center justify-center rounded-lg bg-slate-900 text-slate-500">
                <CarFront className="h-6 w-6" aria-hidden="true" />
              </div>
            )}
            <div>
              <span className="bg-indigo-500/10 text-indigo-400 text-xs px-2.5 py-0.5 rounded-full font-semibold">{vehicle.category}</span>
              <p className="text-xl font-extrabold text-white mt-1">${vehicle.daily_rate} <span className="text-xs text-slate-400 font-normal">/ day</span></p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Start Date</label>
              <input type="date" required value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">End Date</label>
              <input type="date" required value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-indigo-500 text-sm" />
            </div>
          </div>

          <div className="flex items-center justify-between bg-slate-950 p-3.5 rounded-xl border border-slate-800">
            <div className="flex items-center gap-3">
              <ShieldCheck className="w-6 h-6 text-emerald-400" />
              <div>
                <p className="text-sm font-medium text-white">Full Protection Insurance</p>
                <p className="text-xs text-slate-400">+$15 / day covers collision & theft</p>
              </div>
            </div>
            <input type="checkbox" checked={includeInsurance} onChange={(e) => setIncludeInsurance(e.target.checked)} className="w-5 h-5 accent-indigo-600 rounded cursor-pointer" />
          </div>

          {days > 0 && (
            <div className="bg-indigo-950/30 border border-indigo-900/40 p-4 rounded-xl space-y-2 text-sm">
              <div className="flex justify-between text-slate-300">
                <span>Rental fee ({days} {days === 1 ? 'day' : 'days'})</span>
                <span>${baseCost.toFixed(2)}</span>
              </div>
              {includeInsurance && (
                <div className="flex justify-between text-slate-300">
                  <span>Insurance coverage</span>
                  <span>${insuranceCost.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-300 border-b border-indigo-900/50 pb-2">
                <span>Estimated Tax (5%)</span>
                <span>${tax.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-white font-extrabold text-base pt-1">
                <span>Total Due</span>
                <span className="text-indigo-400">${totalCost.toFixed(2)}</span>
              </div>
            </div>
          )}

          <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3.5 rounded-xl shadow-lg shadow-indigo-600/20 transition">
            Confirm & Book Vehicle
          </button>
        </form>
      </div>
    </div>
  );
}
