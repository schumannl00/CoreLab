import React, { useState, useRef, useEffect } from 'react';
import { useSuspenseQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { renderAsync } from 'docx-preview';
import { FileText, Download, Trash2, X, RotateCcw, Upload, Search, Loader2, Filter, User, Calendar, ChevronDown } from 'lucide-react';
import { useToast } from '../../../components/ToastContext';

// --- API FETCHERS ---
const fetchDocs = async ({ queryKey }) => {
  const [_, { search, owner, year }] = queryKey;
  const { data } = await axios.get('/filedrive/api/documents/', {
    params: { search, owner, year }
  });
  return data;
};

const fetchFilterOptions = async () => {
  const { data } = await axios.get('/filedrive/api/filter-options/');
  return data;
};

export default function DocumentStore() {
  const queryClient = useQueryClient();
  const showToast = useToast();
  
  // 1. FILTER STATE
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  
  // 2. PREVIEW & UI STATE
  const [previewDoc, setPreviewDoc] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const docxContainerRef = useRef(null);
  const deleteTimeoutRef = useRef(null);

  // Debounce logic
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedSearch(searchInput), 400);
    return () => clearTimeout(handler);
  }, [searchInput]);

  // 3. DATA QUERIES
  const { data: options } = useSuspenseQuery({
    queryKey: ['docFilterOptions'],
    queryFn: fetchFilterOptions
  });

  const queryParams = { search: debouncedSearch, owner: ownerFilter, year: yearFilter };

  const { data: docs } = useSuspenseQuery({
    queryKey: ['documents', queryParams],
    queryFn: fetchDocs,
    staleTime: 60000 
  });

  // 4. MUTATIONS
  const uploadMutation = useMutation({
    mutationFn: (formData) => axios.post('/filedrive/api/documents/', formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      showToast("Document uploaded successfully", "success");
    }
  });

  const finalizeDeleteMutation = useMutation({
    mutationFn: (id) => axios.delete(`/filedrive/api/documents/${id}/`),
    onSuccess: () => {
      setPendingDelete(null);
      queryClient.invalidateQueries({ queryKey: ['documents'] });
    }
  });

  // 5. HANDLERS
  const handleUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', file.name);
    uploadMutation.mutate(formData);
  };

  const startDelete = (doc) => {
    if (pendingDelete) finalizeDeleteMutation.mutate(pendingDelete.id);
    
    // Fixed: Using the correct queryParams key for optimistic update
    queryClient.setQueryData(['documents', queryParams], 
      prev => prev?.filter(d => d.id !== doc.id)
    );
    
    setPendingDelete(doc);
    if (previewDoc?.id === doc.id) setPreviewDoc(null);

    deleteTimeoutRef.current = setTimeout(() => {
      finalizeDeleteMutation.mutate(doc.id);
    }, 5000);
  };

  const undoDelete = () => {
    if (deleteTimeoutRef.current) {
      clearTimeout(deleteTimeoutRef.current);
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      setPendingDelete(null);
    }
  };

  // 6. DOCX RENDERING
  useEffect(() => {
    if (previewDoc?.file.endsWith('.docx') && docxContainerRef.current) {
      const render = async () => {
        try {
          const res = await fetch(previewDoc.file, { credentials: "include" });
          const blob = await res.blob();
          docxContainerRef.current.innerHTML = "";
          await renderAsync(blob, docxContainerRef.current);
        } catch (err) {
          docxContainerRef.current.innerHTML = "Preview failed.";
        }
      };
      render();
    }
  }, [previewDoc]);

  return (
    <div className="flex flex-col h-screen bg-transparent">
      {/* HEADER BAR */}
      <div className="p-8 border-b border-slate-100 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase">Lab Drive</h1>
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.3em] mt-1">Shared Protocols & Reports</p>
        </div>

        {/* TOOLBAR */}
        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
          {/* Search */}
          <div className="relative flex-grow md:max-w-xs group">
            
            <input
              type="text"
              placeholder="Filter by name or content..."
              className="w-full pl-12 pr-4 py-3 bg-slate-50 rounded-2xl outline-none font-bold text-sm focus:bg-white border-2 border-transparent focus:border-blue-100 transition-all"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <div className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors pointer-events-none">
            <Search className="text-slate-400" size={16} /> </div>
          </div>

          {/* Owner Filter */}
          <div className="relative flex items-center bg-slate-50 rounded-2xl px-4 border-2 border-transparent focus-within:border-blue-100 transition-all">
      <User size={16} className="text-slate-300 mr-2" />
      <select 
            value={ownerFilter} 
            onChange={(e) => setOwnerFilter(e.target.value)}
            className="py-3 bg-transparent outline-none text-[10px] font-black uppercase tracking-widest cursor-pointer appearance-none pr-8 min-w-[120px]"
          >
            <option value="">All Uploaders</option>
            {options.uploaders?.map(u => (
              <option key={u.id} value={u.id}>
                {/* Check if your API uses 'username' or 'full_name' */}
                {u.name || `User ${u.id}`}
              </option>
            ))}
          </select>
          
          <ChevronDown size={12} className="absolute right-4 text-slate-300 pointer-events-none" />
        </div>

          {/* Year Filter */}
          <div className="relative flex items-center bg-slate-50 rounded-2xl px-4 border-2 border-transparent focus-within:border-blue-100 transition-all">
            <Calendar size={16} className="text-slate-300 mr-2" />
            <select 
              value={yearFilter} 
              onChange={(e) => setYearFilter(e.target.value)}
              className="py-3 bg-transparent outline-none text-[10px] font-black uppercase tracking-widest cursor-pointer appearance-none pr-8"
            >
              <option value="">All Time</option>
              {options.years?.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <ChevronDown size={12} className="absolute right-4 text-slate-300 pointer-events-none" />
          </div>

          {/* Upload Button */}
          <button
            onClick={() => document.getElementById("file-input").click()}
            disabled={uploadMutation.isPending}
            className="bg-slate-900 text-white p-3 rounded-2xl hover:bg-blue-600 transition-all shadow-xl shadow-slate-200 disabled:opacity-50"
          >
            {uploadMutation.isPending ? <Loader2 className="animate-spin" size={20} /> : <Upload size={20} />}
          </button>
          <input id="file-input" type="file" hidden onChange={handleUpload} />
        </div>
      </div>

      {/* UNDO TOAST */}
      {pendingDelete && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] bg-slate-900 text-white px-8 py-5 rounded-[2rem] shadow-2xl flex items-center gap-8 animate-in slide-in-from-bottom-10">
          <div className="flex flex-col">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Document Removed</span>
            <span className="text-sm font-bold tracking-tight">{pendingDelete.title}</span>
          </div>
          <button onClick={undoDelete} className="flex items-center gap-2 text-blue-400 font-black text-[10px] tracking-[0.3em] hover:text-white transition-colors">
            <RotateCcw size={14} /> UNDO
          </button>
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      <div className="flex flex-grow overflow-hidden">
        <div className={`${previewDoc ? 'w-1/3' : 'w-full'} overflow-y-auto p-8 space-y-3 transition-all duration-500 no-scrollbar`}>
          {docs.length > 0 ? (
            docs.map((doc) => (
              <div
                key={doc.id}
                onClick={() => doc.file.endsWith('.pdf') ? window.open(doc.file, '_blank') : setPreviewDoc(doc)}
                className={`group flex items-center gap-5 p-3 rounded-[2.5rem] border transition-all cursor-pointer
                  ${previewDoc?.id === doc.id ? 'bg-blue-50 border-blue-200 shadow-lg' : 'bg-white border-slate-50 hover:border-slate-200 hover:shadow-md'}
                `}
              >
                <div className={`p-5 rounded-3xl ${doc.file.endsWith('.pdf') ? 'bg-rose-50 text-rose-500' : 'bg-blue-50 text-blue-500'}`}>
                  <FileText size={28} />
                </div>
                
                <div className="flex-grow min-w-0">
                  <h3 className="font-bold text-slate-800 truncate uppercase tracking-tighter text-base">{doc.title}</h3>
                  <div className="flex gap-3 mt-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
                    <span>{doc.owner_display_name}</span>
                    <span className="opacity-30">•</span>
                    <span>{new Date(doc.uploaded_at).getFullYear()}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <a href={doc.file} download onClick={e => e.stopPropagation()} className="p-3 bg-slate-100 text-slate-400 hover:bg-blue-600 hover:text-white rounded-xl transition-all">
                    <Download size={18} />
                  </a>
                  {doc.is_owner && (
                    <button onClick={(e) => { e.stopPropagation(); startDelete(doc); }} className="p-3 bg-slate-100 text-slate-400 hover:bg-rose-600 hover:text-white rounded-xl transition-all">
                      <Trash2 size={18} />
                    </button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-300">
               <div className="p-10 bg-slate-50 rounded-full mb-4"><Filter size={48} /></div>
               <p className="font-black uppercase tracking-widest text-xs">No matching files found</p>
            </div>
          )}
        </div>

        {/* PREVIEW PANE */}
        {previewDoc && (
          <div className="flex-grow bg-slate-50/50 flex flex-col relative animate-in slide-in-from-right-10 border-l border-slate-100">
            <div className="p-6 bg-white border-b border-slate-50 flex justify-between items-center px-10">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Live Document Preview</span>
              <button onClick={() => setPreviewDoc(null)} className="p-3 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-900">
                <X size={24} />
              </button>
            </div>
            
            <div className="flex-grow overflow-auto p-12 flex justify-center custom-scrollbar">
              <div ref={docxContainerRef} className="bg-white shadow-2xl p-8 min-h-screen w-full max-w-4xl border border-slate-100" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}