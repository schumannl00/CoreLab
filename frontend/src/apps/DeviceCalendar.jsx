import React, { useState, useEffect } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { X, CalendarPlus , Loader2 } from 'lucide-react';
import { useToast } from '../../components/ToastContext';
import { useSearchParams } from 'react-router-dom'; 

const DEVICES = [
  { id: 'Mi', name: 'Mimics', color: '#97112e' },
  { id: '3DP', name: '3D Printer', color: '#963d0d' },
  { id: '3DSc', name: '3D Scanner', color: '#091588' },
  { id: 'KI', name: 'KI PC', color: '#093f2e' },
];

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

export default function DeviceCalendar() {
  const [events, setEvents] = useState([]);
  const [selectedDevice, setSelectedDevice] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newBooking, setNewBooking] = useState(null);
  const [loading, setLoading] = useState(false);
  const showToast = useToast();
  
  // FIX: Use React Router hook for params
  const [searchParams, setSearchParams] = useSearchParams();

  const loadEvents = async () => {
    try {
      const res = await fetch('/devices/api/bookings/');
      const data = await res.json();
      const formatted = data.map(item => ({
        id: String(item.id),
        title: `${item.title} (${item.user_name})`,
        start: item.start_time,
        end: item.end_time,
        backgroundColor: DEVICES.find(d => d.id === item.resource)?.color || '#64748b',
        borderColor: 'transparent',
        extendedProps: { deviceId: item.resource, canDelete: item.can_delete, display_name: item.display_name, user_name: item.user_name }
      }));
      setEvents(formatted);
    } catch (err) {
      showToast("Failed to sync calendar", "error");
    }
  };

  useEffect(() => { loadEvents(); }, []);


useEffect(() => {
  // 1. Grab the raw string from the browser, NOT the React state
  const params = new URLSearchParams(window.location.search);
  const deviceIdFromUrl = params.get('device');

  // 2. Only proceed if the ID exists
  if (deviceIdFromUrl) {
    const deviceMatch = DEVICES.find(d => d.id === String(deviceIdFromUrl));
    
    if (deviceMatch) {
      // Use functional updates or ensure these don't trigger more effects
      setSelectedDevice(deviceMatch.id);
      showToast(`Selected Device: ${deviceMatch.name}`, "info");
    }

    const newUrl = window.location.pathname;
    window.history.replaceState({}, '', newUrl);
  }
}, []);

  const handleDateSelect = (selectInfo) => {
    setNewBooking({
      start: selectInfo.start.toISOString(),
      end: selectInfo.end.toISOString(),
      resource: selectedDevice === 'all' ? 'KI' : selectedDevice
    });
    setIsModalOpen(true);
  };

  const submitBooking = async () => {
    setLoading(true);
    try {
      const res = await fetch('/devices/api/bookings/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRFToken': getCookie('csrftoken')
        },
        body: JSON.stringify({
          start_time: newBooking.start,
          end_time: newBooking.end,
          resource: newBooking.resource
        })
      });
      const data = await res.json();

      if (res.ok) {
        showToast("Booking confirmed!", "success");
        setIsModalOpen(false);
        loadEvents();
      } else {
        showToast(data.error || "Conflict detected", "error");
      }
    } catch (err) {
      showToast("Server error", "error");
    } finally {
      setLoading(false);
    }
  };

  const deleteBooking = async (id) => {
    if (!confirm("Do you want to delete the entry")) return;
    try {
      const res = await fetch(`/devices/api/bookings/${id}/`, {
        method: 'DELETE',
        headers: { 'X-CSRFToken': getCookie('csrftoken') }
      });
      if (res.ok) {
        showToast("Booking removed", "success");
        loadEvents();
      }
    } catch (err) {
      showToast("Delete failed", "error");
    }
  };

  const filteredEvents = selectedDevice === 'all' 
    ? events 
    : events.filter(e => e.extendedProps.deviceId === selectedDevice);

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="flex justify-between items-center mb-3 mt-6">
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <CalendarPlus className="text-blue-600" size={32} /> Booking Page for Devices
        </h2>
        <select 
          value={selectedDevice} 
          onChange={(e) => setSelectedDevice(e.target.value)}
          className="px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-slate-600 outline-none text-slate-600"
        >
          <option value="all">All Equipment</option>
          {DEVICES.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </div>
        <div className="flex justify-between items-center mb-3" >
       <h2 className="text-m text-slate-600 flex items-center gap-2 border border-slate-200 rounded-xl"> Drag your mouse along the desired time and select the Device either at the top or in the widget.    </h2>
</div>
      <div className="flex-grow overflow-hidden relative p-2">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="timeGridWeek"
          firstDay={1}
          height="100%"
          expandRows={true}
          slotDuration="00:30:00"
          snapDuration="00:15:00"
          slotLabelInterval="01:00:00"
          slotMinTime="07:00:00"
          slotMaxTime="22:00:00"
          allDaySlot={false}
          selectable={true}
          events={filteredEvents}
          select={handleDateSelect}
          eventClick={(info) => {
            if (info.event.extendedProps.canDelete) {
              deleteBooking(info.event.id);
            } else {
              showToast("Permission denied", "error");
            }
          }}
          eventContent={(eventInfo) => {
            const start = eventInfo.event.start.toLocaleTimeString(["de-DE"], { hour: '2-digit', minute: '2-digit' });
            const end = eventInfo.event.end.toLocaleTimeString(["de-DE"], { hour: '2-digit', minute: '2-digit' });
            const displayName = eventInfo.event.extendedProps.display_name;

            return (
              <div className="flex flex-col h-full p-1.5 leading-tight overflow-hidden">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[15px] font-mono font-bold opacity-80">
                    {start}-{end}
                  </span>
                </div>
                <div className="text-sm font-bold truncate">
                  {eventInfo.event.title.split(' (')[0]}
                </div>
                <div className="text-[11px] font-medium opacity-90 truncate italic">
                  {displayName}
                </div>
              </div>
            );
          }}
        /> 
      </div> 

      {/* --- MODAL FOR NEW BOOKING --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold">New Booking</h3>
                    <button onClick={() => setIsModalOpen(false)}><X size={20}/></button>
                </div>
                
                <div className="space-y-4">
                    <div>
                        <label className="text-xs font-bold text-slate-400 uppercase">Resource</label>
                        <select 
                            value={newBooking.resource}
                            onChange={(e) => setNewBooking({...newBooking, resource: e.target.value})}
                            className="w-full mt-1 p-2 border rounded-lg"
                        >
                            {DEVICES.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                    </div>
                    <div className="p-3 bg-slate-50 rounded-lg text-sm text-slate-600">
                        {new Date(newBooking.start).toLocaleString()} to {new Date(newBooking.end).toLocaleTimeString()}
                    </div>
                </div>

                <div className="mt-6 flex gap-3">
                    <button 
                        onClick={submitBooking}
                        disabled={loading}
                        className="flex-grow bg-blue-600 text-white py-2 rounded-xl font-bold hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                        {loading && <Loader2 className="animate-spin" size={18}/>}
                        Confirm Booking
                    </button>
                    <button 
                        onClick={() => setIsModalOpen(false)}
                        className="px-4 py-2 text-slate-500 font-medium"
                    >
                        Cancel
                    </button>
                </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}