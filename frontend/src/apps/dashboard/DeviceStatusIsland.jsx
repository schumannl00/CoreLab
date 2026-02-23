import React, { useMemo, useState, useEffect, memo } from 'react';
import { Monitor, Printer, Cpu, Webcam, Loader2, Zap, Calendar, X, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useToast } from '../../../components/ToastContext';
import { useSuspenseQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

const DEVICE_CONFIG = {
  'Mi': { name: 'Mimics', icon: Monitor, theme: 'slate' },
  '3DP': { name: '3D Printer', icon: Printer, theme: 'sky' },
  '3DSc': { name: '3D Scanner', icon: Webcam, theme: 'cyan' },
  'KI': { name: 'KI PC', icon: Cpu, theme: 'blue' },
};

const THEMES = {
  'slate':   { bg: 'bg-slate-50',   accent: 'bg-slate-500',  icon: 'bg-slate-600' },
  'sky':  { bg: 'bg-sky-50',     accent: 'bg-sky-500',    icon: 'bg-sky-600' },
  'cyan': { bg: 'bg-cyan-50',  accent: 'bg-cyan-500', icon: 'bg-cyan-600' },
  'blue':   { bg: 'bg-blue-50',    accent: 'bg-blue-500',   icon: 'bg-blue-600' },
};

const fetchTodayBookings = async () => {
  const todayStr = new Date().toLocaleDateString('en-CA');
  const { data } = await axios.get('/devices/api/bookings/', { params: { date: todayStr } });
  return data;
};

/**
 * SUB-COMPONENT: DeviceCard
 * Handled separately to isolate "isFlipped" state and prevent whole-island re-renders.
 */
const DeviceCard = memo(({ dev, bookings, quickBookMutation }) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const isBusy = !!dev.activeBooking;
  const theme = THEMES[dev.theme] || THEMES.default;
  const Icon = dev.icon;

  // Filter today's schedule for the back of the card
  const deviceBookings = useMemo(() => 
    bookings?.filter(b => String(b.resource) === String(dev.id)) || [], 
    [bookings, dev.id]
  );

  return (
    <div className="group [perspective:1000px] h-[420px] w-full">
      <div className={`relative h-full w-full transition-all duration-700 [transform-style:preserve-3d] ${isFlipped ? '[transform:rotateY(180deg)]' : ''}`}>
        
        {/* FRONT SIDE */}
        <div className={`absolute inset-0 [backface-visibility:hidden] rounded-[2.5rem] border border-slate-200 p-6 shadow-sm flex flex-col overflow-hidden transition-all duration-300 ${isBusy ? 'bg-slate-100' : 'bg-white'}`}>
          <div className="flex justify-between items-start mb-6">
            <div className={`p-4 rounded-2xl transition-all duration-500 ${isBusy ? 'bg-slate-200 text-slate-400' : `${theme.icon} text-white shadow-lg rotate-3`}`}>
              <Icon size={24} />
            </div>
            <button 
              onClick={() => setIsFlipped(true)}
              className="p-2 bg-slate-50 hover:bg-slate-100 rounded-xl text-slate-400 transition-colors"
            >
              <Clock size={18} />
            </button>
          </div>

          <h3 className="font-black text-slate-900 text-xl tracking-tight">{dev.name}</h3>
          
          <div className="mt-2 flex items-center gap-2">
            <div className={`w-1.5 h-1.5 rounded-full ${isBusy ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500'}`} />
            <span className={`text-[10px] font-black uppercase tracking-widest ${isBusy ? 'text-amber-600' : 'text-emerald-600'}`}>
              {isBusy ? 'In Use' : 'Available'}
            </span>
          </div>

          <p className="text-sm font-medium text-slate-500 mt-4 line-clamp-1">
            {isBusy ? (
              <span>Reserved by: <span className="text-slate-900 font-bold">{dev.activeBooking?.display_name}</span></span>
            ) : 'Ready for immediate use'}
          </p>

          <div className="mt-auto ">
            {!isBusy && (
              <button 
                onClick={() => quickBookMutation.mutate(dev.id)}
                disabled={quickBookMutation.isPending}
                className={`w-full py-4 ${theme.btn} text-slate-800 text-xs font-black rounded-2xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-slate-200 disabled:opacity-50`}
              >
                {quickBookMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <><Zap size={14} className="fill-current" /><span>QUICK BOOK (1H)</span></>}
              </button>
            )}
          </div>
          <div className={`absolute bottom-0 left-10 right-10 h-1 rounded-t-full ${isBusy ? 'bg-slate-300' : theme.accent}`} />
        </div>

        {/* BACK SIDE */}
        <div className="absolute inset-0 [transform:rotateY(180deg)] [backface-visibility:hidden] rounded-[2.5rem] border border-slate-800 bg-blue-950 p-6 shadow-xl flex flex-col text-white">
          <div className="flex justify-between items-center mb-6">
            <h4 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Today's Timeline</h4>
            <button onClick={() => setIsFlipped(false)} className="text-slate-500 hover:text-white transition-colors">
              <X size={20} />
            </button>
          </div>

          <div className="flex-grow space-y-3 overflow-y-auto pr-2 custom-scrollbar">
            {deviceBookings.length > 0 ? (
              deviceBookings.map(b => (
                <div key={b.id} className="p-3 bg-white/5 rounded-2xl border border-white/10 flex justify-between items-center">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-blue-400 font-bold">
                      {new Date(b.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })} - {new Date(b.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                    </span>
                    <span className="text-xs font-black">{b.display_name}</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-600 italic text-xs uppercase tracking-widest font-bold">
                No Bookings
              </div>
            )}
          </div>

          <Link 
            to={`/devices/?resource=${dev.id}`}
            className="mt-6 w-full py-4 bg-white text-slate-950 text-center rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-blue-50 transition-colors"
          >
            Open Full Calendar
          </Link>
        </div>

      </div>
    </div>
  );
});

export default function DeviceStatusIsland() {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000); // 30s is plenty for "isBusy" check
    return () => clearInterval(timer);
  }, []);

  const { data: bookings } = useSuspenseQuery({
    queryKey: ['deviceStatusToday'],
    queryFn: fetchTodayBookings,
    refetchInterval: 10000, // 10s is safer than 1s to prevent Task Starvation
  });

  const quickBookMutation = useMutation({
    mutationFn: (resourceId) => axios.post('/devices/api/quick-book/', { resource: resourceId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deviceStatusToday'] });
      showToast("Booking successful", "success");
    },
    onError: (err) => showToast(err.response?.data?.error || "Booking failed", "error")
  });

  const BUFFER_MS = 60000;

  const deviceStatuses = useMemo(() => {
  return Object.entries(DEVICE_CONFIG).map(([id, config]) => {
    // Group bookings by resource once
    const filteredBookings = bookings.filter(b => String(b.resource) === String(id));
    
    const activeBooking = filteredBookings.find(b => {
      const start = Date.parse(b.start_time);
      const end = Date.parse(b.end_time);
      return nowMs >= (start - BUFFER_MS) && nowMs <= (end + BUFFER_MS);
    });

    return { 
      id, 
      ...config, 
      activeBooking, 
      filteredBookings // Pass the already filtered list
    };
  });
}, [bookings, nowMs]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 p-4">
      {deviceStatuses.map(dev => (
        <DeviceCard 
          key={dev.id} 
          dev={dev} 
          bookings={dev.filteredBookings} 
          quickBookMutation={quickBookMutation} 
        />
      ))}
    </div>
  );
}