import React  from 'react';
import { Monitor, Printer, Cpu, Webcam, Loader2, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useToast } from '../../../components/ToastContext';
import { useSuspenseQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

const DEVICE_CONFIG = {
  'Mi': { name: 'Mimics', icon: Monitor },
  '3DP': { name: '3D Printer', icon: Printer },
  '3DSc': { name: '3D Scanner', icon: Webcam },
  'KI': { name: 'KI PC', icon: Cpu },
};

// --- API FETCHING (Narrowed to Today) ---
const fetchTodayBookings = async () => {
  const todayStr = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
  const { data } = await axios.get('/devices/api/bookings/', {
    params: { date: todayStr, _t: Date.now() }
  });
  return data;
};

export default function DeviceStatusIsland() {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const [now, setNow] = React.useState(new Date());

  React.useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000); // Tick every minute
    return () => clearInterval(timer);
  }, []);

  // 1. DATA FETCHING (Auto-refetches every 30s)
  const { data: bookings } = useSuspenseQuery({
    queryKey: ['deviceStatusToday'],
    queryFn: fetchTodayBookings,
    refetchInterval: 30000,
    
  });

  // 2. QUICK BOOK MUTATION
  const quickBookMutation = useMutation({
    mutationFn: (deviceId) => axios.post('/devices/api/quick-book/', { resource: deviceId }),
    onSuccess: () => {
      // Refresh BOTH the island and the main calendar
      queryClient.invalidateQueries({ queryKey: ['deviceStatusToday'] });
      queryClient.invalidateQueries({ queryKey: ['deviceBookings'] });
      showToast("Device booked successfully!", "success");
    },
    onError: (err) => {
      showToast(err.response?.data?.error || "Booking failed", "error");
    }
  });

  // Calculate statuses during render (Standard React 19 / Compiler style)
  
  const deviceStatuses = Object.entries(DEVICE_CONFIG).map(([id, config]) => {
    const activeBooking = bookings.find(b => 
      String(b.resource) === String(id) && 
      new Date(b.start_time) <= now && 
      new Date(b.end_time) >= now
    );
    return { id, ...config, activeBooking };
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {deviceStatuses.map(dev => {
        const isBusy = !!dev.activeBooking;
        const Icon = dev.icon;

        return (
          <div key={dev.id} className="relative bg-white rounded-[2.5rem] border border-slate-200 p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex flex-col overflow-hidden">
            
            <Link to={`/devices/?device=${dev.id}`} className="flex-grow">
              <div className="flex justify-between items-start mb-6">
                <div className={`p-4 rounded-2xl transition-all duration-500 ${isBusy ? 'bg-slate-100 text-slate-400' : 'bg-blue-600 text-white shadow-lg shadow-blue-200 rotate-3 group-hover:rotate-0'}`}>
                  <Icon size={24} />
                </div>
                <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${isBusy ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
                  <div className={`w-1.5 h-1.5 rounded-full ${isBusy ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500'}`} />
                  {isBusy ? 'In Use' : 'Available'}
                </div>
              </div>
              
              <h3 className="font-black text-slate-900 text-xl tracking-tight">{dev.name}</h3>
              <p className="text-sm font-medium text-slate-500 mt-2 line-clamp-1">
                {isBusy ? (
                  <span>Busy: <span className="text-slate-800 font-bold">{dev.activeBooking.display_name}</span></span>
                ) : 'Ready for booking'}
              </p>
            </Link>

            {!isBusy && (
              <button 
                onClick={() => quickBookMutation.mutate(dev.id)}
                disabled={quickBookMutation.isPending}
                className="mt-6 w-full py-4 bg-blue-200 hover:bg-blue-600 text-white text-xs font-black rounded-2xl transition-all flex items-center justify-center gap-2 group shadow-lg shadow-slate-200"
              >
                {quickBookMutation.isPending ? (
                  <Loader2 className="animate-spin" size={16} />
                ) : (
                  <>
                    <Zap size={14} className="fill-current text-blue-800" />
                    <span>QUICK BOOK (1H)</span>
                  </>
                )}
              </button>
            )}

            {/* Status bar accent */}
            <div className={`absolute bottom-0 left-8 right-8 h-1.5 rounded-t-full ${isBusy ? 'bg-amber-400' : 'bg-blue-500'}`} />
          </div>
        );
      })}
    </div>
  );
}