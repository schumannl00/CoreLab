import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, AlertCircle, ChevronRight, Calendar } from 'lucide-react';
import { useSuspenseQuery } from '@tanstack/react-query';
import axios from 'axios';

// --- API FETCHING ---
const fetchUrgentInventory = async () => {
  // We tell Django to only send items due within 2 days
  const { data } = await axios.get('/inventory/api/items/', {
    params: { urgent_days: 2 }
  });
  
  // We still sort locally to ensure the "most overdue" is at the top
  return data
    .sort((a, b) => a.check_status.days_left - b.check_status.days_left)
    .slice(0, 10);
};

const InventoryDeadlineWidget = () => {
  // 1. DATA FETCHING
  const { data: urgentItems } = useSuspenseQuery({
    queryKey: ['inventory', 'urgent'],
    queryFn: fetchUrgentInventory,
    refetchInterval: 60000 * 5, // Refresh every 5 minutes
  });

  return (
    <div className="h-full bg-white rounded-[2rem] border border-slate-200 shadow-sm flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-5 border-b border-slate-100 bg-slate-200/100 flex items-center justify-between">
        <div className="flex items-center gap-2 font-black text-slate-800 uppercase text-xs tracking-wider">
          <Clock size={16} className="text-blue-600" />
          Inventory - Upcoming Checks 
        </div>
        {urgentItems.length > 0 && (
          <div className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3 space-y-1">
        {urgentItems.length > 0 ? (
          urgentItems.map(item => {
            const isOverdue = item.check_status.days_left < 0;
            const isToday = item.check_status.days_left === 0;

            return (
              <Link 
                key={item.id} 
                to={`/inventory/edit/${item.id}`}
                className="group flex items-center justify-between p-3 hover:bg-slate-50 rounded-2xl transition-all duration-200"
              >
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-xl transition-colors ${
                    isOverdue ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-blue-600'
                  }`}>
                    <AlertCircle size={18} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-black text-slate-700 group-hover:text-blue-600 transition-colors">
                      {item.name}
                    </span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">
                      {item.location}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <span className={`text-[10px] font-black uppercase px-2 py-1 rounded-md ${
                    isOverdue 
                      ? 'bg-rose-100 text-rose-700' 
                      : isToday 
                        ? 'bg-amber-100 text-amber-700' 
                        : 'bg-slate-100 text-slate-500'
                  }`}>
                    {isOverdue ? 'Overdue' : isToday ? 'Today' : `${item.check_status.days_left}d`}
                  </span>
                  <ChevronRight size={14} className="text-slate-300 group-hover:text-blue-400 group-hover:translate-x-1 transition-all" />
                </div>
              </Link>
            );
          })
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 p-8 text-center">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center mb-3">
              <Calendar size={24} />
            </div>
            <p className="text-[11px] font-black uppercase tracking-tighter">Lab Up to date</p>
            <p className="text-[10px] font-medium opacity-60">No checks due in the next 48h</p>
          </div>
        )}
      </div>

      {/* Footer link to full inventory */}
      <Link to="/inventory" className="p-4 text-center text-[11px] font-black uppercase tracking-widest text-blue-600 hover:bg-blue-600 hover:text-white transition-all border-t border-slate-50">
        Full Inventory
      </Link>
    </div>
  );
};

export default InventoryDeadlineWidget;