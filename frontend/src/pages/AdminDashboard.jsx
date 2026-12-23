import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAllBookings, updateBookingStatus, fetchAnalytics } from '../store/slices/bookingSlice';
import { fetchVehicles, createVehicle, deleteVehicle, logVehicleMaintenance } from '../store/slices/vehicleSlice';
import toast from 'react-hot-toast';
import { Shield, DollarSign, Car, Calendar, Plus, Trash2, Wrench } from 'lucide-react';

export default function AdminDashboard() {
  const dispatch = useDispatch();
  const { allBookings, analytics } = useSelector((state) => state.bookings);
  const { items: vehicles } = useSelector((state) => state.vehicles);
  const [activeTab, setActiveTab] = useState('bookings');

  // New vehicle form state
  const [newVehicle, setNewVehicle] = useState({ make: '', model: '', year: 2025, plate_number: '', category: 'Sedan', daily_rate: 65, mileage: 1000, transmission: 'Automatic', fuel_type: 'Petrol', image_url: '' });

  useEffect(() => {
    dispatch(fetchAllBookings());
    dispatch(fetchVehicles());
    dispatch(fetchAnalytics());
  }, [dispatch]);

  const handleStatusUpdate = async (id, status) => {
    try {
      await dispatch(updateBookingStatus({ id, status })).unwrap();
      toast.success(`Booking status updated to ${status}`);
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const handleAddVehicle = async (e) => {
    e.preventDefault();
    try {
      await dispatch(createVehicle(newVehicle)).unwrap();
      toast.success('Vehicle added successfully');
      setNewVehicle({ make: '', model: '', year: 2025, plate_number: '', category: 'Sedan', daily_rate: 65, mileage: 1000, transmission: 'Automatic', fuel_type: 'Petrol', image_url: '' });
    } catch (err) {
      toast.error('Failed to add vehicle');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="flex items-center gap-3 mb-8">
        <Shield className="w-8 h-8 text-amber-400" />
        <div>
          <h1 className="text-3xl font-extrabold text-white">Admin Command Center</h1>
          <p className="text-slate-400">Manage fleet inventory, review customer bookings, and monitor analytics.</p>
        </div>
      </div>

      {analytics && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex items-center gap-4">
            <div className="p-4 bg-indigo-500/10 text-indigo-400 rounded-xl"><DollarSign className="w-6 h-6" /></div>
            <div>
              <p className="text-sm text-slate-400">Total Revenue</p>
              <p className="text-2xl font-bold text-white">${analytics.total_revenue || 0}</p>
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex items-center gap-4">
            <div className="p-4 bg-emerald-500/10 text-emerald-400 rounded-xl"><Calendar className="w-6 h-6" /></div>
            <div>
              <p className="text-sm text-slate-400">Total Bookings</p>
              <p className="text-2xl font-bold text-white">{analytics.total_bookings || 0}</p>
            </div>
          </div>
          <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex items-center gap-4">
            <div className="p-4 bg-amber-500/10 text-amber-400 rounded-xl"><Car className="w-6 h-6" /></div>
            <div>
              <p className="text-sm text-slate-400">Fleet Size</p>
              <p className="text-2xl font-bold text-white">{vehicles.length}</p>
            </div>
          </div>
        </div>
      )}

      <div className="flex gap-4 mb-6 border-b border-slate-800 pb-4">
        <button onClick={() => setActiveTab('bookings')} className={`px-5 py-2.5 rounded-xl font-semibold transition ${activeTab === 'bookings' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'}`}>Manage Bookings</button>
        <button onClick={() => setActiveTab('vehicles')} className={`px-5 py-2.5 rounded-xl font-semibold transition ${activeTab === 'vehicles' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-slate-400 hover:text-white'}`}>Manage Fleet</button>
      </div>

      {activeTab === 'bookings' ? (
        <div className="space-y-4">
          {allBookings.map((b) => (
            <div key={b.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
              <div>
                <p className="text-xs text-indigo-400 font-semibold mb-1">User: {b.user_name} ({b.user_email})</p>
                <h3 className="text-lg font-bold text-white">{b.make} {b.model}</h3>
                <p className="text-sm text-slate-400">{b.start_date?.split('T')[0]} to {b.end_date?.split('T')[0]} | Cost: <strong className="text-white">${b.total_cost}</strong></p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase ${b.status === 'approved' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'}`}>{b.status}</span>
                {b.status === 'pending' && (
                  <>
                    <button onClick={() => handleStatusUpdate(b.id, 'approved')} className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-sm font-semibold transition">Approve</button>
                    <button onClick={() => handleStatusUpdate(b.id, 'cancelled')} className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-xl text-sm font-semibold transition">Cancel</button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <form onSubmit={handleAddVehicle} className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4 h-fit">
            <h3 className="text-xl font-bold text-white mb-4">Add New Vehicle</h3>
            <input type="text" placeholder="Make (e.g. Toyota)" value={newVehicle.make} onChange={(e) => setNewVehicle({...newVehicle, make: e.target.value})} required className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white" />
            <input type="text" placeholder="Model (e.g. Corolla)" value={newVehicle.model} onChange={(e) => setNewVehicle({...newVehicle, model: e.target.value})} required className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white" />
            <input type="text" placeholder="Plate Number" value={newVehicle.plate_number} onChange={(e) => setNewVehicle({...newVehicle, plate_number: e.target.value})} required className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white" />
            <select value={newVehicle.category} onChange={(e) => setNewVehicle({...newVehicle, category: e.target.value})} className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white">
              <option value="Sedan">Sedan</option>
              <option value="SUV">SUV</option>
              <option value="Luxury">Luxury</option>
              <option value="Van">Van</option>
              <option value="Electric">Electric</option>
            </select>
            <input type="number" placeholder="Daily Rate ($)" value={newVehicle.daily_rate} onChange={(e) => setNewVehicle({...newVehicle, daily_rate: e.target.value})} required className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white" />
            <input type="text" placeholder="Image URL" value={newVehicle.image_url} onChange={(e) => setNewVehicle({...newVehicle, image_url: e.target.value})} required className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-white" />
            <button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 rounded-xl transition">Add Vehicle</button>
          </form>

          <div className="lg:col-span-2 space-y-4">
            {vehicles.map((v) => (
              <div key={v.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <img src={v.image_url} alt={v.model} className="w-20 h-14 object-cover rounded-xl" />
                  <div>
                    <h4 className="font-bold text-white">{v.make} {v.model} ({v.year})</h4>
                    <p className="text-xs text-slate-400">{v.category} | ${v.daily_rate}/day | <strong className="text-indigo-400">{v.status}</strong></p>
                  </div>
                </div>
                <button onClick={() => dispatch(deleteVehicle(v.id))} className="p-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl transition"><Trash2 className="w-5 h-5" /></button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
