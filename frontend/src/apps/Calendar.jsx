import React, { useState, useRef } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { useSuspenseQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios'; 

const MODES = {
  TRIP:     { label: 'Work Trip',    color: '#1518cc', hasTime: false },
  VACATION: { label: 'Vacation',     color: '#0a4d20', hasTime: false },
  MEETING:  { label: 'Meeting',      color: '#555361', hasTime: true  }
};

// --- API LAYER ---
const fetchCalendarEvents = async () => {
  const { data } = await axios.get('/worktime/api/events/');
  
  return data.map(evt => {
    let start = evt.start_date;
    let end = evt.end_date;
    let isAllDay = true;

    if (evt.start_time) {
      start = `${evt.start_date}T${evt.start_time}`;
      isAllDay = false;
    }
    
    if (evt.end_time) {
      end = `${evt.end_date}T${evt.end_time}`;
    } else if (isAllDay) {
      // FullCalendar end dates are exclusive for all-day events
      const d = new Date(evt.end_date);
      d.setDate(d.getDate() + 1);
      end = d.toISOString().split('T')[0];
    }

    return {
      id: evt.id,
      title: evt.title,
      start,
      end,
      allDay: isAllDay,
      backgroundColor: MODES[evt.event_type]?.color || '#64748b',
      extendedProps: { 
        type: evt.event_type,
        raw_end_date: evt.end_date 
      }
    };
  });
};

export default function Calendar() {
  const queryClient = useQueryClient();
  const calendarRef = useRef(null);
  const [currentView, setCurrentView] = useState('dayGridMonth');

  // 1. DATA FETCHING
  const { data: events } = useSuspenseQuery({
    queryKey: ['calendarEvents'],
    queryFn: fetchCalendarEvents,
  });

  // MODAL STATE
  const [modalOpen, setModalOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [modalData, setModalData] = useState({
    id: null, title: '', startStr: '', endStr: '', startTime: '', endTime: '', type: 'TRIP'
  });

  // 2. MUTATIONS (Now using Axios)
  const saveMutation = useMutation({
    mutationFn: async (payload) => {
      const url = modalData.id 
        ? `/worktime/api/events/${modalData.id}/` 
        : '/worktime/api/events/';
      const method = modalData.id ? 'patch' : 'post';
      return axios[method](url, payload);
    },
    onSuccess: () => {
      // Refresh both the calendar and the daily widget
      queryClient.invalidateQueries({ queryKey: ['calendarEvents'] });
      queryClient.invalidateQueries({ queryKey: ['events', 'today'] });
      setModalOpen(false);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => axios.delete(`/worktime/api/events/${id}/`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['calendarEvents'] });
      queryClient.invalidateQueries({ queryKey: ['events', 'today'] });
      setShowDeleteConfirm(false);
      setModalOpen(false);
    }
  });
  // --- EVENT HANDLERS ---
  const handleDateSelect = (selectInfo) => {
    const hasTime = selectInfo.startStr.includes('T');
    setModalData({
      id: null,
      title: '',
      startStr: selectInfo.startStr.split('T')[0],
      endStr: selectInfo.endStr.split('T')[0],
      startTime: hasTime ? selectInfo.startStr.split('T')[1].substring(0, 5) : '',
      endTime: hasTime ? selectInfo.endStr.split('T')[1].substring(0, 5) : '',
      type: hasTime ? 'MEETING' : 'TRIP'
    });
    setModalOpen(true);
    selectInfo.view.calendar.unselect();
  };

  const handleEventClick = (clickInfo) => {
    const evt = clickInfo.event;
    setModalData({
      id: evt.id,
      title: evt.title,
      startStr: evt.startStr.split('T')[0],
      endStr: evt.extendedProps.raw_end_date || evt.startStr.split('T')[0],
      startTime: evt.startStr.includes('T') ? evt.startStr.split('T')[1].substring(0, 5) : '',
      endTime: evt.endStr?.includes('T') ? evt.endStr.split('T')[1].substring(0, 5) : '',
      type: evt.extendedProps.type || 'TRIP'
    });
    setModalOpen(true);
  };

  const handleModalSubmit = (e) => {
    e.preventDefault();
    const isTimeEvent = MODES[modalData.type].hasTime;
    saveMutation.mutate({
      title: modalData.title,
      event_type: modalData.type,
      start_date: modalData.startStr,
      end_date: modalData.endStr,
      start_time: isTimeEvent ? modalData.startTime : null,
      end_time: isTimeEvent ? modalData.endTime : null,
    });
  };

  return (
    <div className="bg-gradient-to-bl from-blue-100 to-slate-100 p-6 rounded-xl border border-slate-200 shadow-sm h-[100vh] flex flex-col relative">
      {/* Header & View Switcher */}
      <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter flex items-center gap-4">Calendar</h1>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.2em] mt-2 ml-1">Work trips and meetings</p>
        </div>
        <div className="flex bg-white/50 backdrop-blur p-1 rounded-lg border border-slate-200">
          <button onClick={() => { setCurrentView('dayGridMonth'); calendarRef.current.getApi().changeView('dayGridMonth'); }} 
                  className={`px-4 py-1.5 text-sm font-bold rounded-md transition ${currentView === 'dayGridMonth' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}>Month</button>
          <button onClick={() => { setCurrentView('timeGridWeek'); calendarRef.current.getApi().changeView('timeGridWeek'); }} 
                  className={`px-4 py-1.5 text-sm font-bold rounded-md transition ${currentView === 'timeGridWeek' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-600 hover:bg-slate-200'}`}>Week</button>
        </div>
      </div>

      {/* Main Calendar Container */}
      <div className="flex-grow bg-white rounded-b-xl overflow-hidden shadow-inner">
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          selectable={true}
          editable={true}
          events={events}
          select={handleDateSelect}
          eventClick={handleEventClick}
          headerToolbar={{ left: 'prev,next today', center: 'title', right: '' }}
          height="100%"
          slotLabelFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
          eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
          slotMinTime="05:00:00"
          slotMaxTime="24:00:00"
          allDaySlot={true}
          nowIndicator={true}
          firstDay={1}
        />
      </div>

      {/* Save/Edit Modal */}
      {modalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-sm p-4">
          <div className="bg-white p-6 rounded-2xl shadow-2xl w-full max-w-md border border-slate-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-slate-900">{modalData.id ? 'Edit Event' : 'New Event'}</h3>
              <button onClick={() => setModalOpen(false)} className="p-1 hover:bg-slate-100 rounded-full"><X size={20}/></button>
            </div>
            <form onSubmit={handleModalSubmit} className="space-y-4">
               <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Type</label>
                  <select className="w-full rounded-lg border-slate-200 text-sm" value={modalData.type} onChange={e => setModalData({...modalData, type: e.target.value})}>
                    {Object.keys(MODES).map(key => (<option key={key} value={key}>{MODES[key].label}</option>))}
                  </select>
               </div>
               <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Title</label>
                  <input autoFocus required className="w-full rounded-lg border-slate-200 text-sm" value={modalData.title} onChange={e => setModalData({...modalData, title: e.target.value})}/>
               </div>
               <div className="grid grid-cols-2 gap-3">
                  <input type="date" className="rounded-lg border-slate-200 text-sm" value={modalData.startStr} onChange={e => setModalData({...modalData, startStr: e.target.value})}/>
                  <input type="date" className="rounded-lg border-slate-200 text-sm" value={modalData.endStr} onChange={e => setModalData({...modalData, endStr: e.target.value})}/>
               </div>
               {MODES[modalData.type].hasTime && (
                 <div className="grid grid-cols-2 gap-3 p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                   <input type="time" className="rounded-lg border-slate-200 text-sm" value={modalData.startTime} onChange={e => setModalData({...modalData, startTime: e.target.value})}/>
                   <input type="time" className="rounded-lg border-slate-200 text-sm" value={modalData.endTime} onChange={e => setModalData({...modalData, endTime: e.target.value})}/>
                 </div>
               )}
               <div className="flex gap-3 pt-4 border-t border-slate-100">
                  {modalData.id && (
                    <button type="button" onClick={() => setShowDeleteConfirm(true)} className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-rose-600 hover:bg-rose-50 rounded-lg"><Trash2 size={16}/> Delete</button>
                  )}
                  <div className="flex-1"></div>
                  <button type="submit" disabled={saveMutation.isPending} className="px-6 py-2 text-sm font-bold text-white bg-blue-600 rounded-lg shadow-lg disabled:opacity-50">
                    {saveMutation.isPending ? 'Saving...' : 'Save'}
                  </button>
               </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 border border-slate-200">
            <div className="w-12 h-12 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mb-4"><AlertTriangle size={24}/></div>
            <h3 className="text-lg font-bold text-slate-900">Delete Event?</h3>
            <p className="text-sm text-slate-500 mt-2">Permanently remove <span className="font-bold">"{modalData.title}"</span>?</p>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setShowDeleteConfirm(false)} className="flex-1 py-2 text-sm font-bold text-slate-600 bg-slate-100 rounded-lg">No, Keep</button>
              <button onClick={() => deleteMutation.mutate(modalData.id)} className="flex-1 py-2 text-sm font-bold text-white bg-rose-600 rounded-lg">Yes, Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}