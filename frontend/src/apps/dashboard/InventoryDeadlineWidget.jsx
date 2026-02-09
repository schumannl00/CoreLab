import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Clock, AlertCircle, ChevronRight, Calendar } from 'lucide-react';

const InventoryDeadlineWidget = () => {
  const [urgentItems, setUrgentItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    
    fetch('/inventory/api/items/')
      .then(res => res.json())
      .then(data => {
        
        const urgent = data.filter(item => item.check_status.days_left <= 2)
          .sort((a, b) => a.check_status.days_left - b.check_status.days_left);
        setUrgentItems(urgent.slice(0, 10)); // Limit to top 10 for the bento look, expand to higher number if needed, but if 5 pile up one should switch anyway 
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="h-full bg-white rounded-3xl animate-pulse" />;
  
  return (
    <div className="h-full bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-5 bg-slate-200 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div className="flex items-center gap-2 font-black text-slate-800 uppercase text-xs tracking-wider">
          <Clock size={16} className="text-blue-600" />
          Inventory - Upcoming Checks 
        </div>
        {urgentItems.length > 0 && (
          <span className="bg-rose-100 text-rose-400 text-[9px] px-2 py-0.5 rounded-full font-bold">
            {urgentItems.length} Need checking in the next 2 days
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-2 scrollbar-hide">
        {urgentItems.length > 0 ? (
          urgentItems.map(item => (
            <Link 
              key={item.id} 
              to={`/inventory/edit/${item.id}`}
              className="group flex items-center justify-between p-3 hover:bg-slate-50 rounded-2xl transition-all"
            >
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${item.check_status.days_left < 0 ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-blue-600'}`}>
                  <AlertCircle size={18} />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-slate-700 group-hover:text-blue-600 transition-colors">
                    {item.name}
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">
                    {item.location}
                  </span>
                </div>
              </div>
              <div className="text-right flex items-center gap-2">
                <div className="flex flex-col items-end">
                   <span className={`text-[10px] font-black lowecase ${item.check_status.days_left < 0 ? 'text-red-600' : 'text-slate-500'}`}>
                    {item.check_status.days_left < 0 
                          ? 'Overdue' 
                          : item.check_status.days_left === 0 
                            ? 'Today' 
                            : `In ${item.check_status.days_left} d`}
                   </span>
                </div>
                <ChevronRight size={14} className="text-slate-300 group-hover:text-blue-400 transition-all" />
              </div>
            </Link>
          ))
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 p-8">
            <Calendar size={32} className="mb-2 opacity-20" />
            <p className="text-xs font-medium">Everything up to date for the next 3 days</p>
          </div>
        )}
      </div>

      {/* Footer link to full inventory */}
      <Link to="/inventory" className="p-4 text-center text-[11px] font-bold text-blue-600 hover:bg-blue-50 transition-colors border-t border-slate-50">
        Open Inventary 
      </Link>
    </div>
  );
};
export default InventoryDeadlineWidget