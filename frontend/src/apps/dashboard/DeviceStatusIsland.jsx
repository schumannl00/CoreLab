import React, { useState, useEffect } from 'react';
import { Monitor, Printer, Scan, Cpu, Webcam} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useToast } from '../../../components/ToastContext';

const DEVICE_CONFIG = {
  'Mi': { name: 'Mimics', icon: Monitor  },
  '3DP': { name: '3D Printer', icon: Printer  },
  '3DSc': { name: '3D Scanner', icon: Webcam  },
  'KI': { name: 'KI PC', icon: Cpu },
};

function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

export default function DeviceStatusIsland() {
  const [statuses, setStatuses] = useState([]);
  const [loadingId, setLoadingId] = useState(null);
  const showToast = useToast();

  const fetchStatus = async () => {
    try {
      const res = await fetch('/devices/api/bookings/');
      const data = await res.json();
      const now = new Date();

      // Use YOUR existing DEVICE_CONFIG
      const statusMap = Object.entries(DEVICE_CONFIG).map(([id, config]) => {
        // We compare as Strings to be safe (e.g. "1" == 1)
        const active = data.find(b => 
          String(b.resource) === String(id) && 
          new Date(b.start_time) <= now && 
          new Date(b.end_time) >= now
        );
        return { id, ...config, active };
      });
      
      setStatuses(statusMap);
    } catch (err) {
      console.error("Failed to load status:", err);
    }
  };

  const handleQuickBook = async (deviceId) => {
    setLoadingId(deviceId);
    try {
      const response = await fetch('devices/api/quick-book/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': getCookie('csrftoken'),
        },
        body: JSON.stringify({ resource: deviceId }),
      });

      if (response.ok) {
        await fetchStatus(); 
        showToast( "Device booked successfully!", "success" );
      } else {
        const error = await response.json();
        showToast(error.error || "Booking failed", "error" );
      }
    } catch (err) {
     showToast( "Network error. Please try again.",  "error" );
    } finally {
      setLoadingId(null);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {statuses.map(dev => {
        const isBusy = !!dev.active;
        // Handle case where icon might be missing in config
        const Icon = dev.icon  

        return (
          /* SIBLING LAYOUT: Fixes the "Button inside Link" bug */
          <div key={dev.id} className="relative group bg-white rounded-[2rem] border border-slate-200 p-5 shadow-sm hover:shadow-md transition-all flex flex-col">
            
            
            <Link to={`/devices/?device=${dev.id}`} className="flex-grow block">
              <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-2xl transition-colors ${isBusy ? 'bg-slate-100 text-slate-400' : 'bg-blue-600 text-white shadow-lg shadow-blue-200'}`}>
                  <Icon size={20} />
                </div>
                <span className={`px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest ${isBusy ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>
                  {isBusy ? 'In Use' : 'Free'}
                </span>
              </div>
              
              <h3 className="font-bold text-slate-900 text-lg">{dev.name}</h3>
              <p className="text-sm text-slate-500 mt-1">
                {isBusy ? `By ${dev.active.display_name}` : 'Ready for use'}
              </p>
            </Link>

            {/* 2. THE BUTTON (Sibling, outside the A tag) */}
            {!isBusy && (
              <button 
                onClick={() => handleQuickBook(dev.id)}
                disabled={loadingId === dev.id}
                className="mt-5 w-full py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {loadingId === dev.id ? (
                  <span>Booking...</span>
                ) : (
                  <>
                   
                    <span>Quick Book 1h</span>
                  </>
                )}
              </button>
            )}

            <div className={`absolute bottom-0 left-6 right-6 h-1 rounded-t-full ${isBusy ? 'bg-amber-400' : 'bg-blue-500'}`} />
          </div>
        );
      })}
      
    </div>
  );
}