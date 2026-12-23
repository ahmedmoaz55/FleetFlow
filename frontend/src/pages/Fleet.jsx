import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchVehicles } from '../store/slices/vehicleSlice';
import { Truck, X, Shield, Calendar, DollarSign, Search, Filter } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Fleet() {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((state) => state.vehicles);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  useEffect(() => {
    dispatch(fetchVehicles({ page: 1 }));
  }, [dispatch]);

  const calculateTotalDays = () => {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = end - start;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  const rentalDays = calculateTotalDays();
  const grandTotal = rentalDays * (selectedVehicle?.daily_rate || 150);

  const handleBookingConfirm = (e) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      toast.error('Please select both start and end dates.');
      return;
    }
    if (rentalDays <= 0) {
      toast.error('End date must be after start date.');
      return;
    }

    const newBooking = {
      id: Date.now(),
      make: selectedVehicle.make,
      model: selectedVehicle.model,
      startDate,
      endDate,
      days: rentalDays,
      dailyRate: selectedVehicle.daily_rate || 150,
      grandTotal,
      status: 'Confirmed'
    };

    const existingBookings = JSON.parse(localStorage.getItem('fleet_bookings') || '[]');
    localStorage.setItem('fleet_bookings', JSON.stringify([newBooking, ...existingBookings]));
    
    toast.success(
      `Successfully booked ${selectedVehicle.make} ${selectedVehicle.model}! Grand Total: $${grandTotal}.00`,
      {
        duration: 5000,
        style: { background: '#0f172a', color: '#fff', border: '1px solid #334155' },
        icon: '🚗',
      }
    );

    setSelectedVehicle(null);
    setStartDate('');
    setEndDate('');
  };

  // Filter vehicles based on search term and selected category
  const filteredVehicles = items ? items.filter((vehicle) => {
    const matchesSearch = `${vehicle.make} ${vehicle.model}`.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || (vehicle.category && vehicle.category.toLowerCase() === selectedCategory.toLowerCase());
    return matchesSearch && matchesCategory;
  }) : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative">
      {/* Header & Filter Controls Top Right */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <Truck className="w-8 h-8 text-blue-500" />
            Fleet Management Catalog
          </h1>
          <p className="text-slate-400 mt-1">Manage, search, and monitor your active fleet vehicles in real-time.</p>
        </div>

        {/* Top Right Filter & Search Bar */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search vehicle..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="bg-slate-900 border border-slate-800 text-white text-sm rounded-xl pl-9 pr-4 py-2 focus:outline-none focus:border-blue-500 w-48 sm:w-60 shadow-lg"
            />
          </div>

          <div className="relative">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-slate-900 border border-slate-800 text-white text-sm rounded-xl px-4 py-2 focus:outline-none focus:border-blue-500 shadow-lg cursor-pointer appearance-none pr-10"
            >
              <option value="All">All Categories</option>
              <option value="Standard">Standard</option>
              <option value="SUV">SUV</option>
              <option value="Sedan">Sedan</option>
              <option value="Electric">Electric</option>
              <option value="Luxury">Luxury</option>
            </select>
            <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl mb-6">
          Error loading vehicles: {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center items-center py-20 text-blue-400 animate-pulse font-medium">
          Loading fleet inventory from backend...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredVehicles && filteredVehicles.length > 0 ? (
            filteredVehicles.map((vehicle) => (
              <div key={vehicle.id} className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl hover:border-blue-500/50 transition-all flex flex-col justify-between">
                <div className="h-48 w-full bg-slate-950 relative overflow-hidden">
                  <img 
                    src={vehicle.image_url || 'https://images.unsplash.com/photo-1553440569-bcc63803a83d?auto=format&fit=crop&w=800&q=80'} 
                    alt={`${vehicle.make} ${vehicle.model}`}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-3 right-3 px-3 py-1 bg-slate-900/80 backdrop-blur-md text-blue-400 text-xs font-semibold rounded-full border border-blue-500/20 shadow-lg">
                    {vehicle.category || 'Standard'}
                  </span>
                </div>

                <div className="p-6">
                  <h3 className="text-xl font-bold text-white mb-1">{vehicle.make} {vehicle.model}</h3>
                  <p className="text-slate-400 text-sm mb-4">Year: {vehicle.year} | Status: <span className="text-emerald-400 font-medium">Active</span></p>
                  
                  <div className="flex justify-between items-center pt-4 border-t border-slate-800">
                    <span className="text-lg font-bold text-slate-100">${vehicle.daily_rate || '150'}/day</span>
                    <button 
                      onClick={() => setSelectedVehicle(vehicle)}
                      className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer relative z-10"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="col-span-full text-center py-16 bg-slate-900/50 border border-slate-800 rounded-2xl">
              <p className="text-slate-400 text-lg font-medium">No vehicles found matching your filter criteria.</p>
            </div>
          )}
        </div>
      )}

      {selectedVehicle && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md flex justify-center items-center z-[999] p-4 pointer-events-auto">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <button 
              onClick={() => setSelectedVehicle(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1.5 rounded-lg bg-slate-800 transition-colors cursor-pointer z-20"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="bg-blue-600/10 p-3 rounded-xl border border-blue-500/20 text-blue-400">
                <Truck className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">{selectedVehicle.make} {selectedVehicle.model}</h2>
                <span className="text-xs px-2.5 py-1 bg-blue-500/10 text-blue-400 font-semibold rounded-full border border-blue-500/20">
                  {selectedVehicle.category || 'Standard'}
                </span>
              </div>
            </div>

            <div className="space-y-3 py-4 border-y border-slate-800 my-4 text-sm text-slate-300">
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-2 text-slate-400"><Calendar className="w-4 h-4 text-blue-400" /> Model Year:</span>
                <span className="font-semibold text-white">{selectedVehicle.year}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="flex items-center gap-2 text-slate-400"><DollarSign className="w-4 h-4 text-emerald-400" /> Daily Rate:</span>
                <span className="font-semibold text-emerald-400">${selectedVehicle.daily_rate || '150'}.00 / day</span>
              </div>

              <div className="pt-2 space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Start Date</label>
                  <input 
                    type="date" 
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">End Date</label>
                  <input 
                    type="date" 
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {rentalDays > 0 && (
                <div className="mt-4 p-4 bg-slate-950 border border-blue-500/30 rounded-xl flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-400">Total Duration: <span className="text-white font-semibold">{rentalDays} {rentalDays === 1 ? 'Day' : 'Days'}</span></p>
                    <p className="text-xs text-slate-400 mt-0.5">Rate: ${selectedVehicle.daily_rate || 150} × {rentalDays} days</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400 block">Grand Total</span>
                    <span className="text-xl font-extrabold text-emerald-400">${grandTotal}.00</span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button 
                type="button"
                onClick={() => setSelectedVehicle(null)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 px-4 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={handleBookingConfirm}
                className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2 rounded-xl text-sm font-medium transition-colors shadow-lg shadow-blue-600/20 cursor-pointer"
              >
                Confirm Booking
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}