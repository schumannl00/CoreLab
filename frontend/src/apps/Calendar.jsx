import React, { useState, useEffect, useRef } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { AlertTriangle, Trash2 } from 'lucide-react';


// --- CSRF HELPER ---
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

// --- CONFIG ---
const MODES = {
  TRIP:     { label: 'Work Trip',    color: '#4f46e5', hasTime: false },
  VACATION: { label: 'Vacation',     color: '#10b981', hasTime: false },
  MEETING:  { label: 'Meeting',      color: '#f59e0b', hasTime: true  }
};

export default function TripCalendar() {
  const calendarRef = useRef(null);
  const [events, setEvents] = useState([]);
  const [currentView, setCurrentView] = useState('dayGridMonth');
  
  // MODAL STATE
  const [modalOpen, setModalOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false); // NEW STATE for Popup

  const [modalData, setModalData] = useState({
    id: null,       
    title: '',
    startStr: '',   
    endStr: '',     
    startTime: '',  
    endTime: '',    
    type: 'TRIP'
  });

  // 1. FETCH EVENTS
  const fetchEvents = () => {
    fetch('/worktime/api/events/')
      .then(res => res.json())
      .then(data => {
        const formatted = data.map(evt => {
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
                const d = new Date(evt.end_date);
                d.setDate(d.getDate() + 1);
                end = d.toISOString().split('T')[0];
            }

            return {
                id: evt.id,
                title: evt.title,
                start: start,
                end: end,
                allDay: isAllDay,
                backgroundColor: MODES[evt.event_type]?.color || '#64748b',
                extendedProps: { 
                    type: evt.event_type,
                    raw_end_date: evt.end_date 
                }
            };
        });
        setEvents(formatted);
      });
  };

  useEffect(() => { fetchEvents(); }, []);

  // 2. OPEN MODAL (CREATE)
  const handleDateSelect = (selectInfo) => {
    const hasTime = selectInfo.startStr.includes('T');
    const startTime = hasTime ? selectInfo.startStr.split('T')[1].substring(0, 5) : '';
    const endTime = hasTime ? selectInfo.endStr.split('T')[1].substring(0, 5) : '';

    setModalData({
        id: null,
        title: '',
        startStr: selectInfo.startStr.split('T')[0],
        endStr: selectInfo.endStr.split('T')[0], 
        startTime: startTime,
        endTime: endTime,
        type: hasTime ? 'MEETING' : 'TRIP'
    });
    setModalOpen(true);
    selectInfo.view.calendar.unselect();
  };

  // 3. OPEN MODAL (EDIT)
  const handleEventClick = (clickInfo) => {
    const evt = clickInfo.event;
    const props = evt.extendedProps;
    
    const startDate = evt.startStr.split('T')[0];
    let endDate = props.raw_end_date;
    
    if (!endDate) {
        if (evt.end) {
             const d = new Date(evt.end);
             if (evt.allDay) d.setDate(d.getDate() - 1); 
             endDate = d.toISOString().split('T')[0];
        } else {
             endDate = startDate; 
        }
    }

    const startTime = evt.startStr.includes('T') ? evt.startStr.split('T')[1].substring(0,5) : '';
    let endTime = '';

    if (evt.endStr && evt.endStr.includes('T')) {
        endTime = evt.endStr.split('T')[1].substring(0,5);
    }

    setModalData({
        id: evt.id,
        title: evt.title,
        startStr: startDate,
        endStr: endDate,
        startTime: startTime,
        endTime: endTime,
        type: props.type || 'TRIP'
    });
    setModalOpen(true);
  };

  // 4. SUBMIT FORM
  const handleModalSubmit = async (e) => {
    e.preventDefault();
    const isTimeEvent = MODES[modalData.type].hasTime;
    
    const payload = {
        title: modalData.title,
        event_type: modalData.type,
        start_date: modalData.startStr,
        end_date: modalData.endStr, 
        start_time: isTimeEvent ? modalData.startTime : null,
        end_time: isTimeEvent ? modalData.endTime : null,
    };

    const csrftoken = getCookie('csrftoken');
    const method = modalData.id ? 'PATCH' : 'POST';
    const url = modalData.id 
        ? `/worktime/api/events/${modalData.id}/` 
        : '/worktime/api/events/';

    try {
        const res = await fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrftoken },
            body: JSON.stringify(payload)
        });
        if (res.ok) {
            setModalOpen(false);
            fetchEvents();
        } else {
            alert("Error saving event.");
        }
    } catch (err) { console.error(err); }
  };

  // 5. DELETE EVENT LOGIC (SPLIT INTO TWO PARTS)
  
  // Part A: Just open the confirmation popup
  const handleDeleteClick = (e) => {
    if (e) e.preventDefault(); 
    setShowDeleteConfirm(true); 
  };

  // Part B: Actually delete data
  const handleFinalDelete = async () => {
    const csrftoken = getCookie('csrftoken');
    try {
        await fetch(`/worktime/api/events/${modalData.id}/`, {
            method: 'DELETE',
            headers: { 'X-CSRFToken': csrftoken }
        });
        
        setShowDeleteConfirm(false); // Close Popup
        setModalOpen(false);         // Close Main Modal
        fetchEvents();               // Refresh Calendar
    } catch (error) {
        console.error("Delete failed", error);
        alert("Failed to delete event.");
    }
  };

  // VIEW TOGGLE
  const changeView = (viewName) => {
    setCurrentView(viewName);
    calendarRef.current.getApi().changeView(viewName);
  };

  return (
    <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-[100vh] flex flex-col relative">
      
       <div className="p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
    <div>
      <h2 className="text-2xl font-semibold text-slate-800">Calendar</h2>
      <p className="text-sm text-slate-500 mt-1">
        Set Meetings, Worktrips, Vacation
      </p>
    </div>
      
      
        <div className="flex bg-slate-100 p-1 rounded-lg">
            <button onClick={() => changeView('dayGridMonth')} className={`px-3 py-1.5 text-sm font-medium rounded-md transition ${currentView === 'dayGridMonth' ? 'btn-selected' : 'btn-secondary'}`}>Month</button>
            <button onClick={() => changeView('timeGridWeek')} className={`px-3 py-1.5 text-sm font-medium rounded-md transition ${currentView === 'timeGridWeek' ? 'btn-selected' : 'btn-secondary'}`}>Week</button>
        </div>
      </div>

      {/* CALENDAR */}
      <div className="flex-grow">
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
          snapDuration="00:10:00"
          firstDay={1}
          
        />
      </div>

      {/* --- MAIN MODAL (Create & Edit) --- */}
      {modalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/20 backdrop-blur-sm rounded-xl">
            {/* Using max-w-md (448px) for consistency with the delete modal */}
            <div className="bg-white p-6 rounded-xl shadow-xl w-full max-w-md border border-slate-200 animate-in fade-in zoom-in duration-200">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-slate-800">
                        {modalData.id ? 'Edit Event' : 'Add Event'}
                    </h3>
                    <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">✕</button>
                </div>
                
                <form onSubmit={handleModalSubmit} className="space-y-4">
                    {/* ... (Your Inputs remain exactly the same) ... */}
                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Type</label>
                        <select 
                            className="w-full rounded-md border-slate-100 text-sm py-2 bg-slate-50"
                            value={modalData.type}
                            onChange={e => setModalData({...modalData, type: e.target.value})}
                        >
                            {Object.keys(MODES).map(key => (
                                <option key={key} value={key}>{MODES[key].label}</option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-slate-500 mb-1">Title</label>
                        <input 
                            autoFocus type="text" required
                            className="w-full rounded-md border-slate-300 text-sm"
                            value={modalData.title}
                            onChange={e => setModalData({...modalData, title: e.target.value})}
                        />
                    </div>

                    <div className="flex gap-2">
                        <div className="flex-1">
                            <label className="block text-xs font-medium text-slate-500 mb-1">Start Date</label>
                            <input 
                                type="date" required
                                className="w-full rounded-md border-slate-300 text-sm"
                                value={modalData.startStr}
                                onChange={e => setModalData({...modalData, startStr: e.target.value})}
                            />
                        </div>
                        <div className="flex-1">
                            <label className="block text-xs font-medium text-slate-500 mb-1">End Date</label>
                            <input 
                                type="date" required
                                className="w-full rounded-md border-slate-300 text-sm"
                                value={modalData.endStr}
                                onChange={e => setModalData({...modalData, endStr: e.target.value})}
                            />
                        </div>
                    </div>

                    {MODES[modalData.type].hasTime && (
                        <div className="flex gap-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                            <div className="flex-1">
                                <label className="block text-xs font-medium text-slate-500 mb-1">Start Time</label>
                                <input 
                                    type="time" required
                                    className="w-full rounded-md border-slate-300 text-sm"
                                    value={modalData.startTime}
                                    onChange={e => setModalData({...modalData, startTime: e.target.value})}
                                />
                            </div>
                            <div className="flex-1">
                                <label className="block text-xs font-medium text-slate-500 mb-1">End Time</label>
                                <input 
                                    type="time" required
                                    className="w-full rounded-md border-slate-300 text-sm"
                                    value={modalData.endTime}
                                    onChange={e => setModalData({...modalData, endTime: e.target.value})}
                                />
                            </div>
                        </div>
                    )}

                    <div className="flex gap-2 mt-6 pt-2 border-t border-slate-100">
                        {modalData.id && (
                            <button 
                                type="button" 
                                onClick={handleDeleteClick} // <--- UPDATED to Open Popup
                                className="btn-delete flex items-center gap-1"
                            >
                                <Trash2 size={14} />
                                Delete
                            </button>
                        )}
                        <div className="flex-1"></div>
                        <button type="button" onClick={() => setModalOpen(false)} className="btn-cancel">Cancel</button>
                        <button type="submit" className="btn-primary">
                            {modalData.id ? 'Update' : 'Save'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
      )}

      {/* --- CONFIRMATION POPUP (The New Part) --- */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200">
                
                <div className="p-6 flex gap-5">
                    <div className="flex-shrink-0 w-12 h-12 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center border border-rose-100">
                        <AlertTriangle size={24} />
                    </div>
                    <div>
                        <h3 className="text-lg font-bold text-slate-900">Delete this event?</h3>
                        <p className="text-sm text-slate-500 mt-2 leading-relaxed">
                            This will permanently remove the event <span className="font-semibold text-slate-700">"{modalData.title}"</span>. You can't undo this action.
                        </p>
                    </div>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
                    <button 
                        onClick={() => setShowDeleteConfirm(false)}
                        className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200 rounded-lg transition-colors"
                    >
                        Cancel
                    </button>
                    
                    <button 
                        onClick={handleFinalDelete} // <--- Calls the API now
                        className="px-4 py-2 text-sm font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm shadow-rose-200 transition-all flex items-center gap-2"
                    >
                        <Trash2 size={16} />
                        <span>Yes, Delete</span>
                    </button>
                </div>
            </div>
        </div>
      )}

    </div>
  );
}