import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { ChevronRight, Printer } from 'lucide-react';

export default function WikiDetail() {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    
    // Fixed: Correct API endpoint matching your router
    fetch(`/wiki/api/pages/${slug}/`, {
      headers: {
        'X-CSRFToken': window.LAB_CONFIG.csrfToken,
      },
      credentials: 'same-origin', // Important for authenticated requests
    })
      .then(res => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then(data => {
        setPage(data);
        setLoading(false);
      })
      .catch(err => {
        setError(err.message);
        setLoading(false);
      });
  }, [slug]);

  if (loading) return <div className="p-10 animate-pulse bg-slate-100 rounded-3xl h-96" />;
  if (error) return <div className="p-10 text-red-600">Error loading page: {error}</div>;
  if (!page) return <div className="p-10 text-slate-600">Page not found</div>;

  return (
    <div className="max-w-4xl mx-auto py-8 px-4">
      <nav className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400 mb-6">
        <span>Wiki</span>
        <ChevronRight size={12} />
        <span>{page.section_name}</span>
      </nav>

      <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">{page.title}</h1>
      <p className="text-sm text-slate-400 mb-8">Last updated: {new Date(page.updated_at).toLocaleDateString()}</p>
      
      <hr className="border-slate-200 mb-10" />

      <div className="bg-white border border-slate-200 rounded-[2.5rem] p-10 md:p-16 shadow-sm min-h-[60vh]">
        <article 
          className="prose prose-slate prose-blue max-w-none"
          dangerouslySetInnerHTML={{ __html: page.content }} 
        />
      </div>

      <div className="mt-12 flex justify-between items-center text-slate-400">
        <button onClick={() => window.print()} className="flex items-center gap-2 text-sm font-bold hover:text-blue-600">
          <Printer size={16} /> Print Protocol
        </button>
        <span className="text-xs font-mono">REF: WIKI-{page.id.toString().padStart(4, '0')}</span>
      </div>
    </div>
  );
}
