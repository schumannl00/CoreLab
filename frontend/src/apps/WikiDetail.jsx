import React from 'react';
import { useParams } from 'react-router-dom';
import { useSuspenseQuery } from '@tanstack/react-query';
import axios from 'axios';
import { ChevronRight, Printer, Clock, Hash, BookOpen } from 'lucide-react';

// --- API FETCHING ---
const fetchWikiPage = async (slug) => {
  const { data } = await axios.get(`/wiki/api/pages/${slug}/`);
  return data;
};

export default function WikiDetail() {
  const { slug } = useParams();

  // 1. DATA QUERY
  const { data: page } = useSuspenseQuery({
    queryKey: ['wikiPage', slug],
    queryFn: () => fetchWikiPage(slug),
    staleTime: 1000 * 60 * 5, // Cache stays "fresh" for 5 minutes
  });

  return (
    <div className="max-w-5xl mx-auto py-12 px-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
      
      {/* BREADCRUMBS */}
      <nav className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-8">
        <BookOpen size={14} className="text-blue-500" />
        <span>Library</span>
        <ChevronRight size={12} className="opacity-30" />
        <span className="text-slate-900">{page.section_name || 'General'}</span>
      </nav>

      {/* HEADER SECTION */}
      <header className="mb-12">
        <h1 className="text-5xl font-black text-slate-900 tracking-tighter mb-4 leading-none">
          {page.title}
        </h1>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 text-slate-400 text-xs font-bold">
            <Clock size={14} />
            Updated {new Date(page.updated_at).toLocaleDateString('de-DE')}
          </div>
          <div className="flex items-center gap-2 text-slate-400 text-xs font-bold">
            <Hash size={14} />
            REF: {page.id.toString().padStart(4, '0')}
          </div>
        </div>
      </header>

      {/* CONTENT BENTO CARD */}
      <div className="bg-white border border-slate-100 rounded-[3rem] shadow-2xl shadow-slate-200/50 overflow-hidden">
        {/* Subtle decorative top bar */}
        <div className="h-2 w-full bg-gradient-to-r from-blue-500 to-indigo-600" />
        
        <div className="p-10 md:p-20">
          <article 
            className="
              prose prose-slate prose-lg max-w-none
              prose-headings:font-black prose-headings:tracking-tighter prose-headings:text-slate-900
              prose-p:text-slate-600 prose-p:leading-relaxed
              prose-strong:text-slate-900 prose-strong:font-black
              prose-code:text-blue-600 prose-code:bg-blue-50 prose-code:px-1 prose-code:rounded
              prose-img:rounded-[2rem] prose-img:shadow-xl
              prose-table:border prose-table:rounded-xl
            "
            dangerouslySetInnerHTML={{ __html: page.content }} 
          />
        </div>
      </div>

      {/* PRINT ACTIONS */}
      <footer className="mt-12 flex justify-between items-center border-t border-slate-100 pt-8 px-4">
        <button 
          onClick={() => window.print()} 
          className="group flex items-center gap-3 text-xs font-black uppercase tracking-widest text-slate-400 hover:text-blue-600 transition-all"
        >
          <div className="p-3 bg-slate-50 group-hover:bg-blue-50 rounded-2xl transition-colors">
            <Printer size={18} />
          </div>
          Print Laboratory Protocol
        </button>
        
        <div className="hidden md:block">
           <p className="text-[10px] font-bold text-slate-300 uppercase tracking-tighter italic">
             Internal Wiki System • Confidential Lab Data
           </p>
        </div>
      </footer>
    </div>
  );
}