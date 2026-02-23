import React, { useState, useMemo, useEffect } from 'react';
import { useSuspenseQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { 
  X, Plus, Clock,  Target, Edit2, 
  Lock, Send, Calendar, CheckCircle2, AlertCircle, FileSpreadsheet, Loader2
} from 'lucide-react';
import { useToast } from '../../components/ToastContext';
import InlineConfirm from '../../components/InlineConfirm';

// --- API FETCHERS ---
const fetchData = async () => {
  const [entriesRes, targetRes] = await Promise.all([
    axios.get('/worktime/api/entries/'),
    axios.get('/worktime/api/user-target/')
  ]);
  return { entries: entriesRes.data, target: targetRes.data.target || 160 };
};

// --- CSV EXPORT UTILITY ---
const handleExport = (data) => {
  if (!data?.length) return;
  const headers = ['Date', 'Start', 'End', 'Hours', 'Note'];
  const csvRows = data.map(item => [
    item.date,
    item.start_time?.slice(0, 5) || '',
    item.end_time?.slice(0, 5) || '',
    item.hours,
    `"${(item.note || '').replace(/"/g, '""')}"`
  ].join(','));
  const blob = new Blob(["\uFEFF" + [headers.join(','), ...csvRows].join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `timesheet_${new Date().toISOString().split('T')[0]}.csv`;
  link.click();
};

const getFirstOfCurrentMonth = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}-01`; // Guaranteed YYYY-MM-01 in local time
};

const getToday = () => new Date().toISOString().split('T')[0];

export default function WorkTimeApp() {
  const queryClient = useQueryClient();
  const showToast = useToast();

  // 1. FILTER & UI STATE
  const [filterStart, setFilterStart] = useState(getFirstOfCurrentMonth());
  const [filterEnd, setFilterEnd] = useState(getToday());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUnlockOpen, setIsUnlockOpen] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // 2. FORM STATE
  const [shift, setShift] = useState({ id: null, date: '', start: '08:00', end: '16:00', note: '' });
  const [unlockReason, setUnlockReason] = useState('');

  // 3. DATA QUERIES
  const { data } = useSuspenseQuery({
    queryKey: ['worktime'],
    queryFn: fetchData
  });
  const { entries, target } = data;

  // 4. MUTATIONS
  const saveMutation = useMutation({
  mutationFn: (payload) => {
    const url = payload.id ? `/worktime/api/entries/${payload.id}/` : '/worktime/api/entries/';
    return axios[payload.id ? 'put' : 'post'](url, payload);
  },
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['worktime'] });
    setIsModalOpen(false);
    showToast("Time logged successfully", "success");
  },
  onError: (err) => {
    const errorData = err.response?.data;
    // Check if the error message from Django contains "locked"
    const isLocked = JSON.stringify(errorData).toLowerCase().includes("locked");

    if (isLocked) {
      setIsModalOpen(false);
      setIsUnlockOpen(true);
      showToast("This period is locked", "warning");
    } else {
      showToast(errorData?.non_field_errors?.[0] || "Save failed", "error");
    }
  }
});

  const deleteMutation = useMutation({
    mutationFn: (id) => axios.delete(`/worktime/api/entries/${id}/`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['worktime'] });
      showToast("Entry removed", "success");
    }
  });

  // 5. DERIVED STATS
  const filteredEntries = useMemo(() => {
    return entries.filter(e => {
      if (filterStart && e.date < filterStart) return false;
      if (filterEnd && e.date > filterEnd) return false;
      return true;
    });
  }, [entries, filterStart, filterEnd]);

  const stats = useMemo(() => {
    const sum = (arr) => arr.reduce((acc, curr) => acc + (parseFloat(curr.hours) || 0), 0);
    const now = new Date();
    const currentMonth = entries.filter(e => {
      const d = new Date(e.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
    const monthlyTotal = sum(currentMonth);
    return {
      monthly: monthlyTotal.toFixed(2),
      selection: sum(filteredEntries).toFixed(2),
      percent: Math.min((monthlyTotal / target) * 100, 100).toFixed(1),
      remaining: Math.max(target - monthlyTotal, 0).toFixed(1)
    };
  }, [entries, filteredEntries, target]);

  const calculatedHours = useMemo(() => {
    const [sH, sM] = shift.start.split(':').map(Number);
    const [eH, eM] = shift.end.split(':').map(Number);
    let diff = (eH * 60 + eM) - (sH * 60 + sM);
    if (diff < 0) diff += 1440;
    return (diff / 60).toFixed(2);
  }, [shift.start, shift.end]);

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      
      <div className="flex flex-col md:flex-row justify-between items-end gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase">Timesheet</h1>
          <p className="text-slate-400 font-bold text-[10px] tracking-[0.3em] mt-1">Personnel Resource Management</p>
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <button onClick={() => handleExport(filteredEntries)} className="flex-1 md:flex-none px-6 py-4 rounded-2xl bg-white border border-slate-100 shadow-sm font-black text-[10px] tracking-widest text-slate-500 hover:bg-slate-50 transition-all flex items-center justify-center gap-2">
            <FileSpreadsheet size={16} /> EXPORT CSV
          </button>
          <button onClick={() => { setShift({ id: null, date: new Date().toISOString().split('T')[0], start: '08:00', end: '16:00', note: '' }); setIsModalOpen(true); }} className="flex-1 md:flex-none px-8 py-4 rounded-2xl bg-blue-600 text-white font-black text-[10px] tracking-widest shadow-xl shadow-blue-200 hover:bg-blue-700 transition-all flex items-center justify-center gap-2">
            <Plus size={16} strokeWidth={3} /> LOG SHIFT
          </button>
        </div>
      </div>

      {/* STATS BENTO */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-50 shadow-sm flex flex-col justify-between">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
            Active Month
          </span>
          <div className="flex items-baseline gap-2 mt-4">
           
            <span className={`text-5xl font-black transition-colors duration-500 ${
              parseFloat(stats.monthly) >= target ? 'text-orange-500' : 'text-slate-900'
            }`}>
              {stats.monthly}
            </span>
            <span className="text-sm font-bold text-slate-400">/ {target}h</span>
          </div>
        </div>

        <div className="lg:col-span-2 bg-slate-900 p-8 rounded-[2.5rem] shadow-2xl flex flex-col justify-center text-white">
          <div className="flex justify-between items-center mb-6">
             <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-500 rounded-xl"><Target size={20} /></div>
                <span className="text-xs font-black uppercase tracking-widest text-slate-400">Monthly Quota</span>
             </div>
             <span className="text-2xl font-black text-blue-400">{stats.percent}%</span>
          </div>
                
          <div className="h-4 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
            <div className="h-full bg-blue-500 rounded-full shadow-[0_0_20px_rgba(59,130,246,0.5)] transition-all duration-1000" style={{ width: `${stats.percent}%` }} />
          </div>
          <p className="mt-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
            {stats.remaining > 0 ? `${stats.remaining} Hours to reach objective` : "Monthly Target Achieved"}
          </p>
        </div>
      </div>

      {/* FILTERS & LIST */}
      <div className="bg-white rounded-[3rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-50 flex flex-col md:flex-row justify-between items-center gap-4">
           <div className="flex items-center gap-4 bg-slate-50 px-6 py-2 rounded-2xl border border-slate-100">
              <Calendar size={16} className="text-slate-400" />
              <input type="date" value={filterStart} onChange={e => setFilterStart(e.target.value)} className="bg-transparent text-xs font-black outline-none text-slate-600" />
              <span className="text-slate-300 font-bold">→</span>
              <input type="date" value={filterEnd} onChange={e => setFilterEnd(e.target.value)} className="bg-transparent text-xs font-black outline-none text-slate-600" />
              {(filterStart || filterEnd) && <button onClick={() => {setFilterStart(getFirstOfCurrentMonth()); setFilterEnd(getToday());}} className="ml-4 text-blue-600 font-black text-[10px] hover:underline">RESET</button>}
           </div>
           <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-4">
              Showing {filteredEntries.length} Records • {stats.selection}h Total
           </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-50">
                <th className="py-6 px-10">Date</th>
                <th className="py-6 px-10">Interval</th>
                <th className="py-6 px-10">Duration</th>
                <th className="py-6 px-10">Context</th>
                <th className="py-6 px-10 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredEntries.map(entry => (
                <tr key={entry.id} className="group hover:bg-slate-50/50 transition-all">
                  <td className="py-5 px-10 font-black text-slate-700 text-sm">
                    {new Date(entry.date).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' })}
                  </td>
                  <td className="py-5 px-10 text-[11px] font-bold text-slate-400 tabular-nums">
                    {entry.start_time?.slice(0,5)} — {entry.end_time?.slice(0,5)}
                  </td>
                  <td className="py-5 px-10 font-black text-blue-600">{entry.hours}h</td>
                  <td className="py-5 px-10 text-xs text-slate-500 max-w-xs truncate font-medium">
                    {entry.note || <span className="opacity-30 italic">No report</span>}
                  </td>
                  <td className="py-5 px-10 text-right">
                    <div className="flex justify-end gap-2">
                       {deletingId === entry.id ? (
                         <InlineConfirm onConfirm={() => deleteMutation.mutate(entry.id)} onCancel={() => setDeletingId(null)} />
                       ) : (
                         <>
                           <button onClick={() => {
                             setShift({ id: entry.id, date: entry.date, start: entry.start_time?.slice(0,5), end: entry.end_time?.slice(0,5), note: entry.note || '' });
                             setIsModalOpen(true);
                           }} className="p-2 text-slate-300 hover:text-blue-600 transition-colors"><Edit2 size={16} /></button>
                           <button onClick={() => setDeletingId(entry.id)} className="p-2 text-slate-300 hover:text-rose-500 transition-colors"><X size={16} /></button>
                         </>
                       )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL: LOG TIME */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-md rounded-[3rem] shadow-2xl overflow-hidden">
            <div className="p-10 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
               <h3 className="text-xl font-black text-slate-900 uppercase tracking-tighter flex items-center gap-3">
                  <Clock size={20} className="text-blue-600" /> {shift.id ? 'Edit Log' : 'Log Shift'}
               </h3>
               <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-900"><X size={24}/></button>
            </div>
            <div className="p-10 space-y-8">
               <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Date</label>
                  <input type="date" value={shift.date} onChange={e => setShift({...shift, date: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 border-none font-bold outline-none ring-2 ring-transparent focus:ring-blue-500/10" />
               </div>
               <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Start</label>
                    <input type="time" value={shift.start} onChange={e => setShift({...shift, start: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 border-none text-center font-black outline-none" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">End</label>
                    <input type="time" value={shift.end} onChange={e => setShift({...shift, end: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 border-none text-center font-black outline-none" />
                  </div>
               </div>
               <div className="bg-blue-600 p-6 rounded-3xl flex justify-between items-center text-white shadow-xl shadow-blue-100">
                  <span className="text-[10px] font-black uppercase tracking-widest">Calculated Net</span>
                  <span className="text-3xl font-black">{calculatedHours} <span className="text-sm opacity-60">h</span></span>
               </div>
               <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Task Note</label>
                  <textarea value={shift.note} onChange={e => setShift({...shift, note: e.target.value})} className="w-full p-4 rounded-2xl bg-slate-50 border-none font-medium text-sm outline-none resize-none h-24" placeholder="Brief context..." />
               </div>
               <button onClick={() => saveMutation.mutate({ ...shift, hours: calculatedHours, start_time: shift.start, end_time: shift.end })} disabled={saveMutation.isPending} className="w-full py-5 rounded-[2rem] bg-slate-900 text-white font-black text-xs uppercase tracking-[0.2em] shadow-xl hover:bg-blue-600 transition-all flex items-center justify-center gap-3">
                  {saveMutation.isPending ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle2 size={16} />}
                  COMMIT TO LEDGER
               </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: UNLOCK */}
      {isUnlockOpen && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-xl animate-in zoom-in-95 duration-200">
          <div className="bg-white w-full max-w-sm rounded-[2.5rem] shadow-2xl overflow-hidden border-2 border-amber-400">
            <div className="p-8 bg-amber-50 border-b border-amber-100 flex items-center gap-4">
              <div className="p-3 bg-amber-400 rounded-2xl text-white shadow-lg shadow-amber-200"><Lock size={20}/></div>
              <h3 className="font-black text-slate-900 tracking-tighter uppercase text-sm">Month Finalized</h3>
            </div>
            <div className="p-8 space-y-6">
              <p className="text-xs font-medium text-slate-500 leading-relaxed">This period is locked for accounting. To modify entries, an administrative unlock is required.</p>
              <textarea autoFocus value={unlockReason} onChange={e => setUnlockReason(e.target.value)} placeholder="State the reason for adjustment..." className="w-full p-4 bg-slate-50 rounded-2xl border-none outline-none focus:ring-2 focus:ring-amber-500 text-sm h-32 resize-none" />
              <button onClick={() => axios.post('/worktime/api/unlock-requests/', { month: new Date(shift.date).getMonth() + 1, year: new Date(shift.date).getFullYear(), reason: unlockReason }).then(() => { setIsUnlockOpen(false); showToast("Request dispatched", "success"); })} disabled={!unlockReason} className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] tracking-widest uppercase hover:bg-amber-500 transition-all">DISPATCH REQUEST</button>
              <button onClick={() => setIsUnlockOpen(false)} className="w-full text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-900">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}