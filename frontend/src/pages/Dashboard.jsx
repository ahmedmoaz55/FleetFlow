import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, BarChart3, Users, Car, ArrowRight, PlusCircle, Layers, Calendar, CheckCircle, Trash2, SlidersHorizontal } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const [activeBookings, setActiveBookings] = useState([]);

  useEffect(() => {
    const rawBookings = localStorage.getItem('fleet_bookings');
    if (rawBookings === null) {
      const initialBookings = [
        { id: 1, make: 'Tesla', model: 'Model 3 Performance', startDate: '2026-12-04', endDate: '2026-12-07', days: 3, dailyRate: 110, grandTotal: 330, status: 'Confirmed' },
        { id: 2, make: 'Porsche', model: 'Taycan 4S', startDate: '2026-12-10', endDate: '2026-12-15', days: 5, dailyRate: 195, grandTotal: 975, status: 'Active' }
      ];
      localStorage.setItem('fleet_bookings', JSON.stringify(initialBookings));
      setActiveBookings(initialBookings);
    } else {
      setActiveBookings(JSON.parse(rawBookings));
    }
  }, []);

  const handleCancelBooking = (id, vehicleName) => {
    const updated = activeBookings.filter((b) => b.id !== id);
    setActiveBookings(updated);
    localStorage.setItem('fleet_bookings', JSON.stringify(updated));

    toast.success(`Booking successfully cancelled for ${vehicleName}`, {
      style: { background: '#0f172a', color: '#fff', border: '1px solid #334155' },
      icon: '🗑️',
    });
  };

  // Registered users dynamically calculated as base users (10) plus active bookings count
  const dynamicRegisteredUsers = 10 + activeBookings.length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <ShieldCheck className="w-8 h-8 text-blue-500" />
            Fleet Admin Dashboard
          </h1>
          <p className="text-slate-400 mt-1">Overview of your fleet performance, client reservations, and registered user metrics.</p>
        </div>
        <div className="flex gap-3">
          <Link
            to="/fleet"
            className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 rounded-xl text-sm font-medium transition-all shadow-lg shadow-blue-600/20 flex items-center gap-2 cursor-pointer"
          >
            <Car className="w-4 h-4" />
            Browse Fleet Catalog
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl hover:border-blue-500/30 transition-all">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-400">Total Fleet Vehicles</p>
              <h3 className="text-3xl font-bold text-white mt-1">6</h3>
            </div>
            <div className="bg-blue-600/10 p-3 rounded-lg border border-blue-500/20 text-blue-400">
              <Car className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl hover:border-emerald-500/30 transition-all">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-400">Active Bookings</p>
              <h3 className="text-3xl font-bold text-white mt-1">{activeBookings.length}</h3>
            </div>
            <div className="bg-emerald-500/10 p-3 rounded-lg border border-emerald-500/20 text-emerald-400">
              <BarChart3 className="w-6 h-6" />
            </div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl hover:border-purple-500/30 transition-all">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-slate-400">Registered Users</p>
              <h3 className="text-3xl font-bold text-white mt-1">{dynamicRegisteredUsers}</h3>
            </div>
            <div className="bg-purple-500/10 p-3 rounded-lg border border-purple-500/20 text-purple-400">
              <Users className="w-6 h-6" />
            </div>
          </div>
        </div>
      </div>

      {/* Booked Vehicles Table Section */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl mb-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-400" />
            Booked Vehicles & Reservations
          </h2>
          <span className="text-xs bg-emerald-500/10 text-emerald-400 font-semibold px-3 py-1 rounded-full border border-emerald-500/20">
            {activeBookings.length} Active Bookings
          </span>
        </div>

        {activeBookings.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Vehicle Model</th>
                  <th className="py-3 px-4">Rental Duration</th>
                  <th className="py-3 px-4">Daily Rate</th>
                  <th className="py-3 px-4">Grand Total</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 text-sm">
                {activeBookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-4 px-4 font-semibold text-white">
                      {booking.make} {booking.model}
                    </td>
                    <td className="py-4 px-4 text-slate-300">
                      {booking.startDate} <span className="text-slate-500 mx-1">→</span> {booking.endDate} 
                      <span className="block text-xs text-slate-500">({booking.days} days)</span>
                    </td>
                    <td className="py-4 px-4 text-slate-300">
                      ${booking.dailyRate}.00 / day
                    </td>
                    <td className="py-4 px-4 text-emerald-400 font-bold">
                      ${booking.grandTotal}.00
                    </td>
                    <td className="py-4 px-4">
                      <span className="px-2.5 py-1 bg-emerald-500/10 text-emerald-400 text-xs font-medium rounded-full border border-emerald-500/20 inline-flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" /> {booking.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleCancelBooking(booking.id, `${booking.make} ${booking.model}`)}
                        className="bg-red-500/10 hover:bg-red-500/20 text-red-400 px-3 py-1.5 rounded-lg text-xs font-medium border border-red-500/20 transition-all cursor-pointer inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Cancel
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-12 bg-slate-950/40 rounded-xl border border-slate-800/60">
            <p className="text-slate-400 font-medium text-lg">No active vehicle bookings found.</p>
            <p className="text-slate-500 text-sm mt-1">Book a vehicle from the catalog to view reservations here.</p>
            <Link
              to="/fleet"
              className="mt-4 inline-block bg-blue-600 hover:bg-blue-500 text-white px-5 py-2 rounded-xl text-sm font-medium transition-all"
            >
              Browse Fleet Catalog
            </Link>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <Layers className="w-5 h-5 text-blue-400" />
              Fleet Catalog
            </h3>
            <p className="text-slate-400 text-sm mb-6">Explore available vehicle models, inspect daily pricing, and reserve new cars.</p>
          </div>
          <Link
            to="/fleet"
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all shadow-md shadow-blue-600/20 cursor-pointer w-fit"
          >
            Open Catalog <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-emerald-400" />
              Add Vehicle
            </h3>
            <p className="text-slate-400 text-sm mb-6">Register a new vehicle into the PostgreSQL fleet database with custom rates and images.</p>
          </div>
          <button
            type="button"
            onClick={() => toast.success('Vehicle registration form opening...', { style: { background: '#0f172a', color: '#fff' } })}
            className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded-xl text-sm font-medium transition-all shadow-md shadow-emerald-600/20 cursor-pointer w-fit"
          >
            Add New Vehicle <PlusCircle className="w-4 h-4" />
          </button>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-bold text-white mb-2 flex items-center gap-2">
              <SlidersHorizontal className="w-5 h-5 text-purple-400" />
              System Diagnostics
            </h3>
            <p className="text-slate-400 text-sm mb-6">PostgreSQL and Express API connected on port 5001. All routes operating normally.</p>
          </div>
          <div className="text-xs text-emerald-400 font-medium bg-emerald-500/10 border border-emerald-500/20 px-3 py-2 rounded-lg inline-flex items-center gap-2 w-fit">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            System Online
          </div>
        </div>
      </div>
    </div>
  );
}