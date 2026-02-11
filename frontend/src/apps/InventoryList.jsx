import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useSuspenseQuery } from '@tanstack/react-query';
import axios from 'axios';
import { 
  Search, 
  MapPin, 
  AlertTriangle, 
  Plus, 
  Edit3, 
  Inbox, 
  Filter,
  CheckCircle2
} from 'lucide-react';

const fetchInventory = async () => {
  const { data } = await axios.get('/inventory/api/items/');
  return data;
};

const InventoryList = () => {
  // 1. DATA FETCHING
  const { data: items } = useSuspenseQuery({
    queryKey: ['inventory', 'full-list'],
    queryFn: fetchInventory,
    staleTime: 10000,
  });

  // 2. FILTER STATE
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("All");

  // 3. DERIVED DATA
  const locations = ["All", ...new Set(items.map(item => item.location).filter(Boolean))];

  const displayedItems = items.filter(item => {
    const matchesName = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLocation = selectedLocation === "All" || item.location === selectedLocation;
    const matchesCritical = !showLowStockOnly || item.quantity <= item.threshold;
    return matchesName && matchesLocation && matchesCritical;
  });

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-500">
      {/* --- HEADER --- */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter">Lab Inventory</h1>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mt-1">
            Tracking {items.length} Assets across {locations.length - 1} Locations
          </p>
        </div>
        <Link 
          to="/inventory/add" 
          className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-600 transition-all shadow-xl active:scale-95 flex items-center gap-3"
        >
          <Plus size={18} />
          New Item
        </Link>
      </div>

      {/* --- FILTER TOOLBAR (BENTO STYLE) --- */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 bg-white p-2 rounded-[2.5rem] border border-slate-100 shadow-2xl shadow-slate-200/50">
        
        {/* Search */}
        <div className="lg:col-span-2 relative flex items-center bg-slate-50/50 rounded-3xl px-6 group">
          <input 
            placeholder="Search assets..." 
            className="w-full pl-14 pr-6 py-5 bg-slate-50/50 rounded-3xl outline-none font-bold text-slate-700 placeholder:text-slate-300 focus:bg-white transition-all"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)} 
          />
          <div className="absolute right-6 px-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors pointer-events-none">
                       <Search  size={16}  /> </div>
                    
        </div>

        {/* Location Select */}
        <div className="relative flex items-center bg-slate-50/50 rounded-3xl px-6 group">
          <MapPin size={18} className="text-slate-300 mr-3" />
          <select 
            value={selectedLocation}
            onChange={(e) => setSelectedLocation(e.target.value)}
            className="w-full py-5 bg-transparent outline-none text-sm font-black text-slate-700 cursor-pointer appearance-none uppercase tracking-tight"
          >
            {locations.map(loc => (
              <option key={loc} value={loc}>{loc === "All" ? "Everywhere" : loc}</option>
            ))}
          </select>
        </div>

        {/* Status Toggle */}
        <button 
          onClick={() => setShowLowStockOnly(!showLowStockOnly)}
          className={`py-5 px-6 rounded-3xl font-black text-[10px] uppercase tracking-widest transition-all flex items-center justify-center gap-3 border-2 ${
            showLowStockOnly 
            ? 'bg-rose-50 border-rose-100 text-rose-600'
            : 'bg-emerald-50 border-emerald-100 text-emerald-600' 
          }`}
        >
          {showLowStockOnly ? <AlertTriangle size={16} /> : <CheckCircle2 size={16} />}
          {showLowStockOnly ? "Low Stock Only" : "All Statuses"}
        </button>
      </div>

      {/* --- TABLE --- */}
      <div className="bg-white rounded-[3rem] border border-slate-100 overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-slate-50/50 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
              <th className="p-4">Asset / Location</th>
              <th className="p-4">Maintenance</th>
              <th className="p-4">Inventory Level</th>
              <th className="p-4 text-right">Edit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {displayedItems.map((item) => {
              const isLow = item.quantity <= item.threshold;
              const isOverdue = item.check_status?.is_overdue;
              
              return (
                <tr key={item.id} className="group hover:bg-slate-50/50 transition-all">
                  <td className="py-3 px-4">
                    <div className="font-black text-lg text-slate-900 tracking-tight group-hover:text-blue-600 transition-colors">
                      {item.name}
                    </div>
                    <div className="text-[10px] text-slate-400 font-black uppercase tracking-widest flex items-center gap-1.5 mt-1">
                      <MapPin size={10} className="text-blue-400" /> {item.location}
                    </div>
                  </td>
                  
                  <td className="py-3 px-4">
                    <div className={`text-sm font-bold flex flex-col ${isOverdue ? 'text-rose-500' : 'text-slate-600'}`}>
                      {isOverdue && <span className="text-[9px] font-black uppercase tracking-widest text-rose-400">Overdue</span>}
                      {item.next_check_date 
                        ? new Date(item.next_check_date).toLocaleDateString('de-DE') 
                        : 'No Check Set'}
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex items-center gap-4">
                      <div className={`px-4 py-2 rounded-2xl font-black text-sm flex items-center gap-2 ${
                        isLow ? 'bg-rose-100 text-rose-700' : 'bg-blue-100 text-blue-700'
                      }`}>
                        {item.quantity}
                        <span className="text-[10px] opacity-60 font-bold">{item.unit}</span>
                      </div>
                      {isLow && (
                        <div className="flex items-center gap-1.5 px-3 py-1 bg-rose-500 text-white rounded-full text-[9px] font-black animate-pulse">
                          REORDER
                        </div>
                      )}
                    </div>
                  </td>

                  <td className="py-3 px-4 text-right">
                    <Link 
                      to={`/inventory/edit/${item.id}`} 
                      className="inline-flex p-4 bg-slate-100 text-slate-400 rounded-2xl hover:bg-blue-600 hover:text-white transition-all shadow-inner group/btn"
                    >
                      <Edit3 size={18} />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {displayedItems.length === 0 && (
          <div className="p-20 text-center flex flex-col items-center justify-center space-y-4">
            <div className="p-6 bg-slate-50 rounded-full text-slate-200">
              <Inbox size={48} />
            </div>
            <p className="font-black text-slate-400 uppercase tracking-widest text-xs">No matching supplies found</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default InventoryList;