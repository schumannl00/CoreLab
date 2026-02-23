import React, { useState, useRef, Suspense } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { X, CalendarPlus, Loader2, Trash2, AlertTriangle } from 'lucide-react';
import { useToast } from '../../components/ToastContext';
import { useSearchParams } from 'react-router-dom';
import { useSuspenseQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

const DEVICES = [
  { id: 'Mi', name: 'Mimics', color: '#97112e' },
  { id: '3DP', name: '3D Printer', color: '#963d0d' },
  { id: '3DSc', name: '3D Scanner', color: '#091588' },
  { id: 'KI', name: 'KI PC', color: '#093f2e' },
];

// --- API FETCHING ---
const fetchBookings = async () => {
  const { data } = await axios.get('/devices/api/bookings/');
  return data.map(item => ({
    id: String(item.id),
    title: `${item.title} (${item.display_name})`,
    start: item.start_time,
    end: item.end_time,
    backgroundColor: DEVICES.find(d => d.id === item.resource)?.color || '#64748b',
    borderColor: 'transparent',
    extendedProps: { 
      deviceId: item.resource, 
      canDelete: item.can_delete, 
      display_name: item.display_name, 
      user_name: item.user_name 
    }
  }));
};

export default function DeviceCalendar() {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  // 1. URL STATE (Reactive & No useEffect!)
  // If ?device=Mi is in URL, use it; otherwise 'all'
  const selectedDevice = searchParams.get('device') || 'all';

  // 2. DATA FETCHING
  const { data: events } = useSuspenseQuery({
    queryKey: ['deviceBookings'],
    queryFn: fetchBookings,
  });

  // UI STATE
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // New state for Delete Modal
  const [newBooking, setNewBooking] = useState(null);

  // 3. MUTATIONS
  const createMutation = useMutation({
    mutationFn: (payload) => axios.post('/devices/api/bookings/', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deviceBookings'] });
      showToast("Booking confirmed!", "success");
      setIsModalOpen(false);
    },
    onError: (err) => showToast(err.response?.data?.error || "Conflict detected", "error")
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => axios.delete(`/devices/api/bookings/${id}/`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deviceBookings'] });
      showToast("Booking removed", "success");
      setDeleteTarget(null);
    },
    onError: () => showToast("Delete failed", "error")
  });

  // --- HANDLERS ---
  const handleDeviceChange = (val) => {
    // Update URL param instead of local state
    setSearchParams(prev => {
      if (val === 'all') prev.delete('device');
      else prev.set('device', val);
      return prev;
    }, { replace: true });
  };

  const handleDateSelect = (selectInfo) => {
    setNewBooking({
      start: selectInfo.start.toISOString(),
      end: selectInfo.end.toISOString(),
      resource: selectedDevice === 'all' ? 'KI' : selectedDevice
    });
    setIsModalOpen(true);
  };

  const filteredEvents = selectedDevice === 'all' 
    ? events 
    : events.filter(e => e.extendedProps.deviceId === selectedDevice);

  return (
    <div className="flex flex-col h-full p-6 bg-slate-50/50">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <h2 className="text-3xl font-black text-slate-800 flex items-center gap-3">
          Device Scheduler <CalendarPlus className="text-blue-600" size={28} />
        </h2>
        
        <div className="flex items-center gap-3 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
          <span className="text-xs font-bold text-slate-400 uppercase px-2">Filter</span>
          <select 
            value={selectedDevice} 
            onChange={(e) => handleDeviceChange(e.target.value)}
            className="px-4 py-2 bg-slate-50 border-none rounded-xl text-sm font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Equipment</option>
            {DEVICES.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
      </div>

      <div className="mb-4 p-3 bg-blue-50 border border-blue-100 rounded-2xl text-sm font-medium text-blue-700 flex items-center gap-2">
        <div className="w-2 h-2 bg-blue-400 rounded-full animate-pulse" />
        Drag your mouse to book a time slot.
      </div>

      <div className="flex-grow bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden p-4">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="timeGridWeek"
          firstDay={1}
          height="100%"
          slotMinTime="07:00:00"
          slotMaxTime="24:00:00"
          locale='de'
          slotLabelFormat={{
            hour: '2-digit',
            minute: '2-digit',
            hour12: false // This removes AM/PM
          }}
          eventTimeFormat={{
            hour: '2-digit',
            minute: '2-digit',
            hour12: false
          }}
          selectable={true}
          events={filteredEvents}
          select={handleDateSelect}
          eventClick={(info) => {
            if (info.event.extendedProps.canDelete) {
              setDeleteTarget({ id: info.event.id, title: info.event.title });
            } else {
              showToast("You can only delete your own bookings", "error");
            }
          }}
          eventContent={(eventInfo) => {
             const start = eventInfo.event.start.toLocaleTimeString(["de-DE"], { hour: '2-digit', minute: '2-digit' });
             const end = eventInfo.event.end.toLocaleTimeString(["de-DE"], { hour: '2-digit', minute: '2-digit' });
             return (
               <div className="flex flex-col h-full p-1 text-[11px] leading-tight">
                 <div className="font-bold tabular-nums opacity-70">{start}—{end}</div>
                 <div className="font-black truncate uppercase tracking-tighter">{eventInfo.event.title.split(' (')[0]}</div>
                 <div className="truncate italic opacity-80">{eventInfo.event.extendedProps.display_name}</div>
               </div>
             );
          }}
        /> 
      </div>

      {/* --- BOOKING MODAL --- */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md border border-slate-200 animate-in zoom-in-95">
            <div className="p-8">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-2xl font-black text-slate-800">New Booking</h3>
                    <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><X size={24}/></button>
                </div>
                
                <div className="space-y-6">
                    <div>
                        <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Select Device</label>
                        <select 
                            value={newBooking.resource}
                            onChange={(e) => setNewBooking({...newBooking, resource: e.target.value})}
                            className="w-full mt-2 p-3 bg-slate-50 border border-slate-100 rounded-xl font-bold text-slate-700 outline-none focus:ring-2 focus:ring-blue-500"
                        >
                            {DEVICES.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                        </select>
                    </div>
                    <div className="p-4 bg-blue-50 rounded-2xl border border-blue-100">
                        <div className="text-xs font-bold text-blue-400 uppercase mb-1">Time Slot</div>
                        <div className="text-lg font-black text-blue-900 tabular-nums">
                            {new Date(newBooking.start).toLocaleDateString('de-DE')}
                        </div>
                        <div className="text-sm font-bold text-blue-700/60">
                            {new Date(newBooking.start).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})} to {new Date(newBooking.end).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}
                        </div>
                    </div>
                </div>

                <div className="mt-8 flex gap-3">
                    <button 
                        onClick={() => createMutation.mutate({
                          start_time: newBooking.start,
                          end_time: newBooking.end,
                          resource: newBooking.resource
                        })}
                        disabled={createMutation.isPending}
                        className="flex-grow bg-blue-600 text-white py-4 rounded-2xl font-black shadow-lg shadow-blue-200 hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2 transition-all active:scale-95"
                    >
                        {createMutation.isPending ? <Loader2 className="animate-spin" size={20}/> : "Confirm Booking"}
                    </button>
                    <button onClick={() => setIsModalOpen(false)} className="px-6 py-4 text-slate-500 font-bold hover:text-slate-800 transition-colors">Cancel</button>
                </div>
            </div>
          </div>
        </div>
      )}

      {/* --- DELETE CONFIRMATION MODAL --- */}
      {deleteTarget && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm border border-slate-200 p-8 animate-in zoom-in-95">
            <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mb-6 mx-auto border border-rose-100">
                <AlertTriangle size={32} />
            </div>
            <h3 className="text-2xl font-black text-slate-800 text-center">Delete Booking?</h3>
            <p className="text-center text-slate-500 mt-2 font-medium">Are you sure you want to remove <span className="text-slate-800 font-bold">"{deleteTarget.title}"</span>?</p>
            
            <div className="mt-8 flex flex-col gap-2">
                <button 
                  onClick={() => deleteMutation.mutate(deleteTarget.id)}
                  disabled={deleteMutation.isPending}
                  className="w-full bg-rose-600 text-white py-4 rounded-2xl font-black shadow-lg shadow-rose-200 hover:bg-rose-700 transition-all flex items-center justify-center gap-2"
                >
                  {deleteMutation.isPending ? <Loader2 className="animate-spin" size={20}/> : <Trash2 size={20}/>}
                  Delete Permanently
                </button>
                <button onClick={() => setDeleteTarget(null)} className="w-full py-4 text-slate-500 font-bold hover:bg-slate-50 rounded-2xl transition-colors">Go Back</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}