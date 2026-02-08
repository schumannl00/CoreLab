import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar as CalendarIcon, Clock, Inbox, Hash } from 'lucide-react';

const DayViewWidget = () => {
  const [todayEvents, setTodayEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/worktime/api/events/')
      .then(res => res.json())
      .then(data => {
        const todayStr = new Date().toISOString().split('T')[0];
        
        // Filter for events starting today
        const filtered = data
          .filter(evt => evt.start_date === todayStr)
          .sort((a, b) => (a.start_time || '00:00').localeCompare(b.start_time || '00:00'));

        setTodayEvents(filtered);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <div className="h-full bg-white rounded-3xl animate-pulse border border-slate-200" />;

  return (
    <div className="h-full bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-5 border-b border-slate-100 bg-slate-200/100 flex justify-between items-center">
        <div className="flex items-center gap-2 font-black text-slate-800 uppercase text-xs tracking-wider">
          <CalendarIcon size={16} className="text-blue-600" />
          Plans for today
        </div>
        <span className="text-[10px] font-bold text-slate-400">
          {new Date().toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' })}
        </span>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 scrollbar-hide">
        {todayEvents.length > 0 ? (
          <div className="space-y-4">
            {todayEvents.map((evt) => (
              <div key={evt.id} className="flex gap-4 group">
                {/* Timeline visual */}
                <div className="flex flex-col items-center min-w-[50px]">
                  <div className="text-[11px] font-bold text-blue-600 tabular-nums">
                    {evt.start_time || 'all day'}
                  </div>
                  <div className="w-px h-full bg-slate-100 mt-2 group-last:hidden" />
                </div>

                {/* Event Card */}
                <div className="flex-1 pb-2">
                  <div className="p-3 rounded-2xl border border-slate-100 transition-all hover:border-blue-200 hover:bg-blue-50/30">
                    <h4 className="text-sm font-bold text-slate-800 leading-tight">{evt.title}</h4>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-[9px] font-black px-2 py-0.5 rounded bg-slate-100 text-slate-500 uppercase tracking-wider">
                        {evt.event_type}
                      </span>
                      {evt.end_time && (
                        <span className="text-[10px] text-slate-400 font-medium flex items-center gap-1">
                          <Clock size={10} /> bis {evt.end_time}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 opacity-60">
            <Inbox size={32} strokeWidth={1.5} className="mb-2" />
            <p className="text-xs font-medium italic">Keine Termine für heute</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <Link to="/calendar" className="p-3 text-center text-[11px] font-bold text-blue-600 hover:bg-blue-50 border-t border-slate-50 transition-colors mt-auto">
        Open Calendar
      </Link>
    </div>
  );
};

export default DayViewWidget