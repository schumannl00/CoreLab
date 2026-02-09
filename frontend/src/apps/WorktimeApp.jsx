import React, { useState, useEffect, useMemo } from 'react';
import { X, Plus, Clock, Calculator, Calendar, Edit2, Target, Download } from 'lucide-react';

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

const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 5000); // Auto-hide after 4s
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`fixed bottom-5 right-5 flex items-center gap-3 px-4 py-3 rounded-lg shadow-2xl border animate-in fade-in slide-in-from-bottom-4 duration-300 z-[9999] ${
      type === 'error' ? 'bg-red-50 border-red-200 text-red-800' : 'bg-green-50 border-green-200 text-green-800'
    }`}>
      <div className={`p-1 rounded-full ${type === 'error' ? 'bg-red-200' : 'bg-green-200'}`}>
        <X size={14} className="cursor-pointer" onClick={onClose} />
      </div>
      <span className="text-sm font-medium">{message}</span>
    </div>
  );
};

const exportToCSV = (data) => {
  if (!data || data.length === 0) return;

  // 1. Column Headers
  const headers = ['Date', 'Start Time', 'End Time', 'Duration (h)', 'Task Note'];
  
  // 2. Map data to your specific keys
  const csvRows = data.map(item => [
    item.date,
    item.start_time || '',
    item.end_time || '',
    item.hours,
    // We wrap the note in quotes to prevent commas from breaking the columns
    `"${(item.note || '').replace(/"/g, '""')}"` 
  ].join(','));

  // 3. Assemble and Download
  const csvContent = "\uFEFF" + [headers.join(','), ...csvRows].join('\n'); // \uFEFF helps Excel with German characters
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  
  link.setAttribute('href', url);
  link.setAttribute('download', `timesheet_export_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export default function WorkTimeApp() {
  const [entries, setEntries] = useState([]);
  const [target, setTarget] = useState(160); // Default fallback
  const [loading, setLoading] = useState(true);
  const [filterStart, setFilterStart] = useState('');
  const [filterEnd, setFilterEnd] = useState('');
  const [toast, setToast] = useState(null);

  // MODAL STATE
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [shift, setShift] = useState({
    id: null, 
    date: new Date().toISOString().split('T')[0],
    start: '8:00',
    end: '16:00',
    note: ''
  });
  
  const [calculatedDuration, setCalculatedDuration] = useState(0);

  const formatDateDE = (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('de-DE', {
      weekday: 'short',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  };

  // --- FETCH ENTRIES & USER TARGET ---
  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch('/worktime/api/entries/').then(res => res.ok ? res.json() : []),
      fetch('/worktime/api/user-target/').then(res => res.ok ? res.json() : { monthly_target: 160 })
    ])
    .then(([entriesData, targetData]) => {
      setEntries(entriesData);
      setTarget(targetData.target || 160);
      setLoading(false);
    })
    .catch(err => {
      console.error(err);
      setLoading(false);
    });
  }, []);

  // --- FILTER & STATS ---
  const filteredEntries = useMemo(() => {
    return entries.filter(entry => {
      if (!filterStart && !filterEnd) return true;
      if (filterStart && entry.date < filterStart) return false;
      if (filterEnd && entry.date > filterEnd) return false;
      return true;
    });
  }, [entries, filterStart, filterEnd]);

  const stats = useMemo(() => {
    const sum = (arr) => arr.reduce((acc, curr) => acc + (parseFloat(curr.hours) || 0), 0);
    const now = new Date();
    const thisMonthEntries = entries.filter(e => {
        const d = new Date(e.date);
        return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });

    const monthlyTotal = sum(thisMonthEntries);

    const isFiltered = filterStart || filterEnd;
    const selectionLabel = isFiltered ? "Filtered Selection" : "All-time Total";
    return {
        allTime: sum(entries).toFixed(2),
        thisMonth: monthlyTotal.toFixed(2),
        selection: sum(filteredEntries).toFixed(2),
        selectionLabel: selectionLabel, 
        percent: Math.min((monthlyTotal / target) * 100, 100).toFixed(1),
        remaining: Math.max(target - monthlyTotal, 0).toFixed(1)
    };
  }, [entries, filteredEntries, target]);

  // --- DURATION CALC ---
  useEffect(() => {
    const calculateHours = () => {
      if (!shift.start || !shift.end) return 0;
      const [startH, startM] = shift.start.split(':').map(Number);
      const [endH, endM] = shift.end.split(':').map(Number);
      
      let diffMinutes = (endH * 60 + endM) - (startH * 60 + startM);
      if (diffMinutes < 0) diffMinutes += 24 * 60; 
      
      return (diffMinutes / 60).toFixed(2);
    };
    setCalculatedDuration(calculateHours());
  }, [shift.start, shift.end]);

  const handleEditClick = (entry) => {
    if (entry.start_time && entry.end_time) {
        setShift({
            id: entry.id,
            date: entry.date,
            start: entry.start_time.substring(0, 5),
            end: entry.end_time.substring(0, 5),
            note: entry.note || ''
        });
    } else {
        const durationHours = parseFloat(entry.hours);
        const startHour = 8;
        const totalMinutes = durationHours * 60;
        const endTotalMinutes = (startHour * 60) + totalMinutes;
        const endH = Math.floor(endTotalMinutes / 60) % 24;
        const endM = Math.round(endTotalMinutes % 60);
        
        setShift({
            id: entry.id,
            date: entry.date,
            start: '08:00',
            end: `${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`,
            note: entry.note || ''
        });
    }
    setIsModalOpen(true);
  };

  const handleSaveEntry = async () => {
    const csrftoken = getCookie('csrftoken');
    const payload = {
        date: shift.date,
        hours: calculatedDuration, 
        note: shift.note,
        start_time: shift.start,
        end_time: shift.end
    };

    const isEdit = !!shift.id;
    const url = isEdit ? `/worktime/api/entries/${shift.id}/` : '/worktime/api/entries/';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': csrftoken },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        const savedEntry = await res.json();
        if (isEdit) {
            setEntries(entries.map(e => e.id === shift.id ? savedEntry : e));
        } else {
            setEntries([savedEntry, ...entries]);
        }
        setIsModalOpen(false);
      } else {
            const errorData = await res.json();
            let msg = "An error occurred";
            
            if (errorData.non_field_errors) msg = errorData.non_field_errors[0];
            else if (typeof errorData === 'object') msg = Object.values(errorData).flat()[0];

            setToast({ message: msg, type: "error" });
        }
      } catch (err) { console.error(err); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this entry?')) return;
    const csrftoken = getCookie('csrftoken');
    await fetch(`/worktime/api/entries/${id}/`, { method: 'DELETE', headers: { 'X-CSRFToken': csrftoken } });
    setEntries(entries.filter(e => e.id !== id));
  };

  const openNewModal = () => {
    setShift({ id: null, date: new Date().toISOString().split('T')[0], start: '08:00', end: '16:00', note: '' });
    setIsModalOpen(true);
  }

  if (loading) return <div className="p-4 text-slate-500">Loading your timesheet...</div>;

  return (
    <div className="space-y-8 relative">
      
      {/* STATS & PROGRESS DASHBOARD */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="stat-card p-6 bg-white rounded-xl shadow-sm border border-slate-100">
          <p className="text-xs font-bold text-slate-400 uppercase">This month</p>
          <p className="text-3xl font-bold text-blue-600 mt-1">{stats.thisMonth}h</p>
        </div>

        {/* PROGRESS BAR CARD */}
        <div className="md:col-span-2 stat-card p-6 bg-white rounded-xl shadow-sm border border-slate-100 flex flex-col justify-center">
          <div className="flex justify-between items-center mb-2">
            <p className="text-xs font-bold text-slate-400 uppercase flex items-center gap-2">
              <Target size={14} className="text-blue-500"/> Monthly Goal Progress
            </p>
            <span className="text-xs font-bold text-blue-600">{stats.percent}%</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
            <div 
              className="bg-blue-600 h-full rounded-full transition-all duration-1000 ease-out"
              style={{ width: `${stats.percent}%` }}
            ></div>
          </div>
          <div className="flex justify-between mt-2">
            <p className="text-[10px] text-slate-400 italic">
              {stats.remaining > 0 
                ? `${stats.remaining}h remaining to reach ${target}h` 
                : "Target achieved! 🎉"}
            </p>
            <p className="text-[10px] font-bold text-slate-500 uppercase">{target}h Target</p>
          </div>
        </div>

       <div className="stat-card p-6 bg-white rounded-xl shadow-sm border border-slate-100">
        <p className={`text-xs font-bold uppercase transition-colors duration-300 ${
          filterStart || filterEnd ? 'text-amber-500' : 'text-slate-400'
        }`}>
          {stats.selectionLabel}
        </p>
        <p className="text-3xl font-bold text-slate-800 mt-1">{stats.selection}h</p>
      </div>
      </div>

      {/* TOOLBAR */}
     <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-100">
  <div className="flex gap-2 items-center bg-slate-50 p-2 rounded-lg">
    <span className="text-xs font-bold text-slate-400 uppercase ml-2">Filter</span>
    <input type="date" className="bg-white border border-slate-200 rounded-md p-1 text-sm text-slate-700 outline-none focus:ring-1 focus:ring-blue-500" 
           value={filterStart} onChange={e => setFilterStart(e.target.value)} />
    <span className="text-slate-400">-</span>
    <input type="date" className="bg-white border border-slate-200 rounded-md p-1 text-sm text-slate-700 outline-none focus:ring-1 focus:ring-blue-500" 
           value={filterEnd} onChange={e => setFilterEnd(e.target.value)} />
    {(filterStart || filterEnd) && 
        <button onClick={() => {setFilterStart(''); setFilterEnd('')}} className="text-xs text-blue-600 font-bold px-2 hover:underline">Clear</button>
    }
  </div>

  <div className="flex gap-3"> {/* Container for buttons */}
    <button 
      onClick={() => exportToCSV(filteredEntries)} 
      className="bg-white text-slate-600 border border-slate-200 px-4 py-2.5 rounded-lg hover:bg-slate-50 flex items-center gap-2 transition-all active:scale-95 text-sm font-bold"
    >
      <Download size={18} /> Export CSV
    </button>

    <button onClick={openNewModal} className="bg-slate-900 text-white px-6 py-2.5 rounded-lg hover:bg-slate-800 flex items-center gap-2 shadow-md transition-all active:scale-95 text-sm font-bold">
      <Plus size={18} /> Log Time
    </button>
  </div>
</div>

      {/* TABLE */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden flex flex-col max-h-[600px]">
        <div className="overflow-y-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-slate-500 text-xs uppercase font-semibold sticky top-0 z-10 shadow-sm bg-slate-50">
              <tr>
                <th className="py-4 px-6">Date</th>
                <th className="py-4 px-6">Time Window</th>
                <th className="py-4 px-6">Duration</th>
                <th className="py-4 px-6">Task Note</th>
                <th className="py-4 px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredEntries.map(entry => (
                <tr key={entry.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 px-6 font-medium text-slate-700 whitespace-nowrap">
                     {formatDateDE(entry.date)}
                  </td>
                  <td className="py-3 px-6 text-slate-400 text-xs font-mono">
                      {entry.start_time && entry.end_time 
                          ? `${entry.start_time.slice(0,5)} - ${entry.end_time.slice(0,5)}` 
                          : '-'}
                  </td>
                  <td className="py-3 px-6 font-bold text-blue-600">{entry.hours}h</td>
                  <td className="py-3 px-6 text-slate-500 truncate max-w-xs">{entry.note || <span className="text-slate-300 italic">No note</span>}</td>
                  <td className="py-3 px-6 text-right flex justify-end gap-2">
                    <button onClick={() => handleEditClick(entry)} className="text-slate-400 hover:text-blue-600 p-1.5 rounded-md hover:bg-blue-50 transition">
                      <Edit2 size={16} />
                    </button>
                    <button onClick={() => handleDelete(entry.id)} className="text-slate-400 hover:text-red-600 p-1.5 rounded-md hover:bg-red-50 transition">
                      <X size={16} />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredEntries.length === 0 && (
                   <tr><td colSpan="5" className="p-12 text-center text-slate-400 italic">No time entries found for this period.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        
      </div>

      {/* MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-slate-200">
            <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                    <Clock size={20} className="text-blue-600"/> 
                    {shift.id ? 'Modify Shift' : 'Log New Shift'}
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="p-1 hover:bg-slate-200 rounded-full transition"><X size={20} className="text-slate-400 text-slate-600"/></button>
            </div>
            
            <div className="p-6 space-y-5">
                <div>
                    <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Date of Work</label>
                    <input type="date" value={shift.date} onChange={e => setShift({...shift, date: e.target.value})} 
                           className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 transition" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Start Time</label>
                        <input type="time" value={shift.start} onChange={e => setShift({...shift, start: e.target.value})} 
                               className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-center font-mono outline-none focus:ring-2 focus:ring-blue-500 text-slate-600" />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">End Time</label>
                        <input type="time" value={shift.end} onChange={e => setShift({...shift, end: e.target.value})} 
                               className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-center font-mono outline-none focus:ring-2 focus:ring-blue-500 text-slate-600" />
                    </div>
                </div>
                <div className="flex justify-between bg-blue-50 p-4 rounded-xl border border-blue-100 items-center">
                    <div className="flex items-center gap-2 text-blue-700 font-bold text-sm uppercase tracking-tight"><Calculator size={18}/> Calculated Duration</div>
                    <span className="text-2xl font-black text-blue-900">{calculatedDuration} <small className="text-xs font-normal">hrs</small></span>
                </div>
                <div>
                    <label className="text-xs font-bold text-slate-400 uppercase mb-1 block">Task Description (Optional)</label>
                    <textarea value={shift.note} onChange={e => setShift({...shift, note: e.target.value})} placeholder="e.g. HPLC Calibration, Sample Prep..."
                           className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 min-h-[80px] text-slate-700" />
                </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
                <button onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-semibold text-slate-500 hover:text-slate-800 transition">Discard</button>
                <button onClick={handleSaveEntry} className="bg-blue-600 text-white px-6 py-2 rounded-lg font-bold shadow-md hover:bg-blue-700 transition active:scale-95">Save Entry</button>
            </div>
          </div>
        </div>
      )}
      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}
    </div>
  );
}