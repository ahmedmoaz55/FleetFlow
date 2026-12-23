import React from 'react';
import { Link } from 'react-router-dom';
import { Car, ShieldCheck, Zap, ArrowRight } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col justify-center items-center text-center px-4 py-16">
      <div className="inline-flex items-center gap-2 bg-indigo-500/10 border border-indigo-500/20 px-4 py-2 rounded-full text-indigo-400 text-sm font-medium mb-6">
        <Zap className="w-4 h-4" /> Next-Gen Fleet Management & Vehicle Rentals
      </div>
      <h1 className="text-5xl sm:text-6xl font-extrabold text-white max-w-4xl tracking-tight leading-tight mb-6">
        Drive Your Business Forward with <span className="text-indigo-500">DriveSync Fleet</span>
      </h1>
      <p className="text-lg sm:text-xl text-slate-400 max-w-2xl mb-10">
        Experience seamless vehicle reservations, real-time status monitoring, and comprehensive fleet analytics built with the PERN stack.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-4">
        <Link to="/fleet" className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold px-8 py-4 rounded-xl shadow-xl shadow-indigo-600/20 transition text-lg">
          Explore Fleet Catalog <ArrowRight className="w-5 h-5" />
        </Link>
        <Link to="/register" className="bg-slate-900 hover:bg-slate-800 text-slate-200 font-semibold px-8 py-4 rounded-xl border border-slate-800 transition text-lg">
          Create Account
        </Link>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mt-24 text-left">
        <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
          <Car className="w-10 h-10 text-indigo-400 mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">Diverse Fleet</h3>
          <p className="text-slate-400">Choose from sedans, SUVs, luxury vehicles, vans, and high-performance electric cars.</p>
        </div>
        <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
          <ShieldCheck className="w-10 h-10 text-indigo-400 mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">Secure Bookings</h3>
          <p className="text-slate-400">Robust JWT authentication, instant reservation approvals, and status tracking.</p>
        </div>
        <div className="bg-slate-900/50 border border-slate-800 p-6 rounded-2xl">
          <Zap className="w-10 h-10 text-indigo-400 mb-4" />
          <h3 className="text-xl font-bold text-white mb-2">Real-Time Admin</h3>
          <p className="text-slate-400">Comprehensive dashboard for managing vehicles, tracking maintenance logs, and viewing revenue metrics.</p>
        </div>
      </div>
    </div>
  );
}
