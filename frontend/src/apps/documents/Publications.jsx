import React, { useState , useEffect} from 'react';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { BookOpen, FileText, Download, ExternalLink, Calendar, Plus, Quote, Edit2, Search } from 'lucide-react';
import PublicationModal from './PublicationModal.jsx';

// --- API FETCHERS ---
const fetchPubs = async ({ queryKey }) => {
  const [_, { search }] = queryKey;
  const { data } = await axios.get('/filedrive/api/publications/', { params: { search } });
  return data;
};

export default function PublicationLibrary() {
  const queryClient = useQueryClient();
  
  // 1. UI & FILTER STATE
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPub, setSelectedPub] = useState(null);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 1000); // Wait 300ms after user stops typing

    return () => clearTimeout(handler);
  }, [searchInput]);

  // 2. DATA QUERY
  const { data: pubs } = useSuspenseQuery({
    queryKey: ['publications', { debouncedSearch }],
    queryFn: fetchPubs,
    // Since papers don't change often, we can set a longer staleTime
    staleTime: 60000, 
  });

  // 3. HANDLERS
  const handleOpenModal = (pub = null) => {
    setSelectedPub(pub);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedPub(null);
    // Refresh the list if a change was made
    queryClient.invalidateQueries({ queryKey: ['publications'] });
  };

  return (
    <div className="max-w-7xl mx-auto p-8 animate-in fade-in duration-500">
      
      {/* HEADER AREA */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tighter flex items-center gap-4">
            <div className="p-3 bg-blue-600 rounded-2xl shadow-lg shadow-blue-200">
              <BookOpen className="text-white" size={32} />
            </div>
            RESEARCH LIBRARY
          </h1>
          <p className="text-slate-500 font-bold uppercase text-[10px] tracking-[0.2em] mt-2 ml-1">
            Scientific Publications & Lab Reports
          </p>
        </div>

        <button 
          onClick={() => handleOpenModal()}
          className="bg-slate-900 text-white px-8 py-4 rounded-[2rem] font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-blue-600 hover:-translate-y-1 transition-all shadow-xl active:scale-95"
        > 
          <Plus size={20} /> Add Publication
        </button>
      </div>

      {/* SEARCH BAR (BENTO STYLE) */}
            <div className="relative mb-12 group">
        <input
          type="text"
          placeholder="Search by title, author, or content..."
          className="w-full bg-white border-none rounded-[2.5rem] pl-8 pr-16 py-6 text-xl font-bold outline-none shadow-2xl shadow-slate-200/50 ring-2 ring-slate-50 focus:ring-blue-500/20 transition-all placeholder:text-slate-300"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          
        />
        {/* ICON MOVED TO RIGHT */}
        <div className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors pointer-events-none">
          <Search size={24} />
        </div>
      </div>

      {/* PUBLICATION LIST */}
      <div className="grid grid-cols-1 gap-8">
        {pubs.map((pub) => (
          <div key={pub.id} className="relative group bg-white border border-slate-100 rounded-[3rem] p-10 shadow-sm hover:shadow-2xl transition-all duration-500">
            <div className="flex flex-col lg:flex-row justify-between items-start gap-10">
              
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-3 mb-4">
                  <span className="bg-blue-50 text-blue-600 text-[10px] font-black px-3 py-1.5 rounded-full uppercase tracking-widest border border-blue-100">
                    {pub.journal || 'Internal Report'}
                  </span>
                  <div className="flex items-center gap-1.5 text-slate-400 text-xs font-black uppercase tracking-tighter">
                    <Calendar size={14} className="text-slate-300" /> 
                    {new Date(pub.pub_date).toLocaleDateString("de-DE")}
                  </div>
                </div>
                
                <h2 className="text-3xl font-black text-slate-900 mb-3 leading-tight tracking-tight hover:text-blue-600 transition-colors cursor-pointer">
                  {pub.title}
                </h2>
                
                <div className="inline-flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-xl mb-6">
                  <Quote size={14} className="text-blue-500 fill-current opacity-20" /> 
                  <p className="text-sm text-slate-600 font-bold italic tracking-tight">{pub.authors}</p>
                </div>

                {pub.abstract && (
                  <div className="mt-2">
                    <h4 className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-3">Abstract</h4>
                    <p className="text-sm text-slate-500 leading-relaxed font-medium line-clamp-4 group-hover:line-clamp-none transition-all duration-700 bg-slate-50/50 p-6 rounded-3xl border border-slate-50">
                      {pub.abstract}
                    </p>
                  </div>
                )}

                {/* FOOTER ROW */}
                <div className="flex flex-wrap items-center gap-6 mt-8 pt-6 border-t border-slate-50">
                  {pub.doi && (
                    <a 
                      href={`https://doi.org/${pub.doi}`} 
                      target="_blank" 
                      rel="noreferrer"
                      className="text-[10px] font-black text-blue-600 flex items-center gap-2 hover:bg-blue-50 px-3 py-1.5 rounded-lg transition-colors border border-blue-100"
                    >
                      <ExternalLink size={14} /> DOI: {pub.doi}
                    </a>
                  )}
                  <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest flex items-center gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Uploaded by {pub.owner_display_name}
                  </span>
                </div>
              </div>

              {/* ACTION COLUMN */}
              {pub.file && (
                <div className="flex flex-col gap-3 w-full lg:w-auto">
                  <a 
                    href={pub.file} 
                    target="_blank" 
                    rel="noreferrer" 
                    className="p-8 bg-slate-100 text-slate-400 rounded-[2.5rem] hover:bg-blue-600 hover:text-white transition-all flex flex-col items-center gap-3 shadow-inner group/btn"
                  >
                    <FileText size={40} />
                    <span className="text-[10px] font-black uppercase tracking-widest opacity-0 group-hover/btn:opacity-100 transition-opacity">Preview</span>
                  </a>
                  <a href={pub.file} download className="text-[11px] font-black text-center text-slate-300 hover:text-blue-600 transition-colors tracking-widest flex items-center justify-center gap-2">
                    <Download size={14} /> SAVE PDF
                  </a>
                </div>
              )}
            </div>

            {/* FLOATING EDIT BUTTON */}
            <button 
              onClick={() => handleOpenModal(pub)}
              className="absolute top-8 right-8 p-3 bg-white text-slate-300 hover:text-blue-600 rounded-full transition-all opacity-0 group-hover:opacity-100 shadow-xl border border-slate-50 hover:scale-110 active:scale-90"
              title="Edit Publication"
            >
              <Edit2 size={20} />
            </button>
          </div>
        ))}
      </div>

      <PublicationModal 
        isOpen={isModalOpen} 
        onClose={handleCloseModal} 
        initialData={selectedPub}
      />
    </div>
  );
}