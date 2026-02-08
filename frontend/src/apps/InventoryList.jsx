import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  Search, 
  MapPin, 
  AlertTriangle, 
  ClipboardList, 
  Plus, 
  Edit3, 
  Inbox 
} from 'lucide-react';

const InventoryList = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showLowStockOnly, setShowLowStockOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("All");

  const locations = ["All", ...new Set(items.map(item => item.location).filter(Boolean))];

  const displayedItems = items.filter(item => {
    const matchesName = item.name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesLocation = selectedLocation === "All" || item.location === selectedLocation;
    const matchesCritical = !showLowStockOnly || item.quantity <= item.threshold;
    
    return matchesName && matchesLocation && matchesCritical;
});
  useEffect(() => {
    // Fetch from the router-generated URL: /api/items/
    fetch('/inventory/api/items/')
      .then(res => res.json())
      .then(data => {
        setItems(data);
        setLoading(false);
      })
      .catch(err => console.error("Error fetching inventory:", err));
  }, []);

  if (loading) return <div className="p-10 text-center">Loading Inventory...</div>;

  return (
  <div className="min-h-screen bg-slate-50 p-6 space-y-6">
    {/* --- HEADER SECTION --- */}
    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Lab Inventory</h1>
        <p className="text-slate-500 text-sm font-medium">
          {displayedItems.length} of {items.length} Items displayed
        </p>
      </div>
      <Link 
        to="/inventory/add" 
        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold transition-all shadow-md shadow-blue-100 flex items-center gap-2 text-sm"
      >
        <Plus size={18} strokeWidth={3} />
        <span>Add new Item</span>
      </Link>
    </div>

    {/* --- FILTER TOOLBAR --- */}
    <div className="flex flex-col lg:flex-row gap-4 bg-white p-5 rounded-2xl border border-slate-400 shadow-sm">
      
      {/* Search Input */}
      <div className="flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 focus-within:ring-2 focus-within:ring-blue-500 focus-within:bg-white transition-all">
        <Search size={18} className="text-slate-400 mr-2" />
        <input 
          placeholder="Name suchen..." 
          className="w-full py-2 bg-transparent outline-none text-slate-700 placeholder:text-slate-400"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)} 
        />
      </div>

      {/* Location Dropdown */}
      <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 min-w-[220px]">
        <MapPin size={18} className="text-slate-400 mr-2" />
        <select 
          value={selectedLocation}
          onChange={(e) => setSelectedLocation(e.target.value)}
          className="w-full py-2 bg-transparent outline-none text-slate-700 cursor-pointer appearance-none"
        >
          {locations.map(loc => (
            <option key={loc} value={loc}>
              {loc === "All" ? "All Locations" : loc}
            </option>
          ))}
        </select>
      </div>

      {/* Low Stock Toggle */}
      <button 
        onClick={() => setShowLowStockOnly(!showLowStockOnly)}
        className={`py-2 px-6 rounded-xl font-bold transition-all flex items-center justify-center gap-2 border ${
          showLowStockOnly 
          ? 'bg-blue-50 border-blue-100 text-blue-700 hover:bg-blue-100'
          : 'bg-red-50 border-red-100 text-red-500 shadow-inner' 
        }`}
      >
        {showLowStockOnly ? (
          <ClipboardList size={18} strokeWidth={2.5} />
        ) : ( <AlertTriangle size={18} strokeWidth={2.5} />
          )}
        {showLowStockOnly ? "All" : " Show only Low stock" }
      </button>
    </div>

    {/* --- DATA TABLE --- */}
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Item / Location</th>
              <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Next check</th>
              <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider">Stock</th>
              <th className="p-4 text-xs font-bold text-slate-400 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {displayedItems.map((item, index) => {
              const isLow = item.quantity <= item.threshold;
              return (
                <tr 
                  key={item.id} 
                  className={`group transition-colors ${
                    isLow ? 'bg-red-50/40 hover:bg-red-50/60' : 'hover:bg-blue-50/40'
                  } ${index % 2 === 0 ? '' : 'bg-slate-50/30'}`}
                >
                  <td className="p-4">
                    <div className="font-bold text-slate-800 group-hover:text-blue-900 transition-colors">
                      {item.name}
                    </div>
                    <div className="text-xs text-slate-400 font-medium flex items-center gap-1">
                      <MapPin size={10} /> {item.location}
                    </div>
                  </td>
                  <td className="p-4">
                    <span className={`text-sm font-semibold ${item.check_status?.is_overdue ? 'text-red-600' : 'text-slate-600'}`}>
                      {item.check_status?.deadline 
                        ? new Date(item.check_status.deadline).toLocaleDateString('de-DE') 
                        : 'N/A'}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className={`flex items-center gap-2 font-black ${isLow ? 'text-red-600' : 'text-blue-700'}`}>
                      {item.quantity} 
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                        {item.unit}
                      </span>
                      {isLow && (
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-red-600"></span>
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="p-4 text-right">
                    <Link 
                      to={`/inventory/edit/${item.id}`} 
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 bg-white border border-slate-200 text-blue-600 rounded-lg text-sm font-bold shadow-sm hover:border-blue-300 hover:bg-blue-50 transition-all"
                    >
                      <Edit3 size={14} />
                      Edit
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      
      {/* Empty State */}
      {displayedItems.length === 0 && (
        <div className="p-12 text-center text-slate-400 flex flex-col items-center">
          <Inbox size={48} className="mb-4 text-slate-200" />
          <p className="font-medium text-slate-500">Keine Ergebnisse gefunden.</p>
          <p className="text-xs">Versuchen Sie, die Filter oder den Suchbegriff zu ändern.</p>
        </div>
      )}
    </div>
  </div>
);}

export default InventoryList;