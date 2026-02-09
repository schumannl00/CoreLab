import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { BookOpen, FileText, Download, ExternalLink, Calendar, Plus, Quote, Edit2 } from 'lucide-react';
import PublicationModal from './PubliationModal.jsx'


const PublicationLibrary = () => {
  const [pubs, setPubs] = useState([]);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPub, setSelectedPub] = useState(null);

  const fetchPubs = useCallback(async () => {
    const res = await axios.get('/filedrive/api/publications/', { params: { search } });
    setPubs(res.data);
  }, [search]);

  useEffect(() => {
    const delay = setTimeout(fetchPubs, 300);
    return () => clearTimeout(delay);
  }, [fetchPubs]);


  const handleCloseModal = () => {
          setIsModalOpen(false);
          setSelectedPub(null); 
        };

  return (
    <div className="max-w-5xl mx-auto p-8">
      {/* Header Area */}
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tight flex items-center gap-3">
            <BookOpen className="text-blue-600" size={32} />
            RESEARCH LIBRARY
          </h1>
          <p className="text-slate-500 font-medium">Scientific publications and internal reports</p>
        </div>
        <PublicationModal 
        isOpen={isModalOpen} 
        onClose={handleCloseModal} 
        onRefresh={fetchPubs} 
        initialData={selectedPub}
      />

      <button 
        onClick={() => setIsModalOpen(true)}
        className="bg-slate-900 text-white px-6 py-3 rounded-2xl font-bold flex items-center gap-2 hover:bg-blue-600 transition-all shadow-lg"
        > 
        <Plus size={20} /> Add Publication
      </button>
       
      </div>

      {/* Search Bar */}
      <div className="mb-8">
        <input
          type="text"
          placeholder="Search by title, author, or content..."
          className="w-full bg-white border-2 border-slate-100 rounded-2xl px-6 py-4 text-lg outline-none focus:border-blue-500 transition-all shadow-sm"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Publication List */}
      <div className="space-y-6">
        {pubs.map((pub) => (
  /* ADDED: relative (for the icon) and group (for the hover effect) */
  <div key={pub.id} className="relative group bg-white border border-slate-200 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex justify-between items-start gap-6">
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-3">
          <span className="bg-slate-100 text-slate-600 text-[10px] font-black px-2 py-1 rounded uppercase tracking-wider">
            {pub.journal || 'Technical Report'}
          </span>
          <span className="text-slate-400 text-xs font-bold flex items-center gap-1">
            <Calendar size={12} /> {new Date(pub.pub_date).toLocaleDateString("de-DE")}
          </span>
        </div>
        
        <h2 className="text-xl font-bold text-slate-900 mb-2">{pub.title}</h2>
        <p className="text-sm text-slate-500 italic mb-4 font-medium flex items-center gap-2">
          <Quote size={14} className="text-blue-400" /> {pub.authors}
        </p>

        {pub.abstract && (
          <div className="mt-4 flex flex-col w-full border-t border-slate-50 pt-4">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
              Abstract
            </h4>
            <div className="relative w-full bg-slate-50 rounded-xl p-4 text-sm text-slate-600 leading-relaxed max-h-48 overflow-y-auto custom-scrollbar">
              {pub.abstract}
            </div>
          </div>
        )}

        {/* FOOTER ROW */}
        <div className="flex items-center gap-6 mt-6 pt-4 border-t border-slate-50">
          {pub.doi && (
            <a href={`https://arxiv.org/abs/${pub.doi}`} target="_blank" className="text-xs font-bold text-blue-600 flex items-center gap-1 hover:underline">
              <ExternalLink size={14} /> DOI: {pub.doi}
            </a>
          )}
          <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">
            Uploaded by {pub.owner_display_name}
          </span>
        </div>
      </div>

      {/* RIGHT SIDE ACTIONS */}
      {pub.file && (
        <div className="flex flex-col gap-2">
          <a href={pub.file} target="_blank" rel="noreferrer" className="p-4 bg-slate-400 text-white rounded-2xl hover:bg-blue-400 transition-all flex items-center justify-center">
            <FileText size={24} />
          </a>
          <a href={pub.file} download className="text-[10px] font-black text-center text-slate-400 hover:text-slate-900">
            DOWNLOAD
          </a>
        </div>
      )}
    </div>

    {/* EDIT BUTTON: Now correctly positioned relative to the card container */}
    <div className="absolute bottom-4 right-4 flex gap-2">
      <button 
        onClick={(e) => {
          e.stopPropagation();
          setSelectedPub(pub);
          setIsModalOpen(true);
        }}
        className="p-2 bg-slate-100 text-slate-400 hover:bg-blue-200 hover:text-white rounded-full transition-all opacity-0 group-hover:opacity-100 shadow-sm border border-white"
        title="Edit Publication"
      >
        <Edit2 size={16} />
      </button>
    </div>
  </div>
))}
      </div>
    </div>
  );
};

export default PublicationLibrary