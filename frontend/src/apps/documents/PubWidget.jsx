import React from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { BookOpen, ArrowRight, User } from 'lucide-react';
import { Link } from 'react-router-dom';

const fetchRecentPubs = async () => {
  const { data } = await axios.get('/filedrive/api/publications/?recent=true');
  return data.slice(0, 3);
};

const RecentResearchWidget = () => {
  // 1. DATA QUERY
  const { data: recentPubs = [], isLoading } = useQuery({
    queryKey: ['publications', 'recent-widget'],
    queryFn: fetchRecentPubs,
    staleTime: 60000 * 5, // Research doesn't change every minute
  });

  return (
    <div className="bg-white border border-slate-50 rounded-[2.5rem] p-8 shadow-2xl shadow-slate-200/50 flex flex-col h-full animate-in fade-in duration-700">
      
      {/* WIDGET HEADER */}
      <div className="flex justify-between items-center mb-8 px-1">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-blue-600 text-white rounded-2xl shadow-lg shadow-blue-200">
            <BookOpen size={20} />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Recent Research</h3>
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Collective Library</p>
          </div>
        </div>
        <Link to="/publications" aria-label="View all publications" className="group relative flex items-center justify-center p-2 bg-slate-50 rounded-xl hover:bg-blue-600 transition-all">
  <ArrowRight 
    size={18} 
    className="text-slate-400 group-hover:text-white transition-transform group-hover:translate-x-1" />
  <span className="absolute top-full left-1/2 mt-2 -translate-x-1/2 whitespace-nowrap px-2 py-1 bg-slate-800 text-white text-[10px] font-medium rounded opacity-0 translate-y-[-4px] group-hover:opacity-100 group-hover:translate-y-0 transition-all pointer-events-none shadow-md z-10">
    View all publications
    <span className="absolute -top-1 left-1/2 -translate-x-1/2 border-x-4 border-x-transparent border-b-4 border-b-slate-800"></span>
  </span>
</Link>
      </div>

      {/* PUBLICATION GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-grow">
        {isLoading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="h-40 bg-slate-50 rounded-3xl animate-pulse" />
          ))
        ) : (
          recentPubs.map(pub => (
            <div key={pub.id} className="flex flex-col p-6 bg-slate-50/50 rounded-[2rem] border-2 border-transparent hover:border-blue-100 hover:bg-white transition-all group cursor-default">
              <div className="flex items-center justify-between mb-4">
                <span className="text-[9px] font-black text-blue-600 bg-blue-100 px-3 py-1 rounded-full uppercase tracking-tighter">
                  {pub.journal || 'General'}
                </span>
                <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                  {new Date(pub.pub_date).getFullYear()}
                </span>
              </div>

              <h4 className="text-sm font-black text-slate-900 line-clamp-2 mb-4 leading-tight group-hover:text-blue-600 transition-colors">
                {pub.title}
              </h4>

              <div className="mt-auto pt-4 flex items-center gap-3 border-t border-slate-100/50">
                <div className="w-6 h-6 rounded-xl bg-slate-900 flex items-center justify-center text-[10px] font-black text-white shadow-sm uppercase">
                  {pub.authors?.charAt(0) || <User size={12}/>}
                </div>
                <span className="text-[10px] font-bold text-slate-500 truncate uppercase tracking-tighter">
                  {pub.authors}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default RecentResearchWidget;