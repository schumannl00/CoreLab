import React, { useState, useEffect, } from 'react';
import axios from 'axios';
import { BookOpen, ArrowRight } from 'lucide-react';
import { Link, } from 'react-router-dom';

const RecentResearchWidget = () => {
  const [recentPubs, setRecentPubs] = useState([]);

  useEffect(() => {
    // Fetch recent papers
    axios.get('/filedrive/api/publications/?recent=true')
      .then(res => setRecentPubs(res.data.slice(0, 3))) // 3 fits the 2/3 block nicely
      .catch(err => console.error(err));
  }, []);

  return (
    <div className="bg-white border border-slate-200 rounded-[2rem] p-6 shadow-sm flex flex-col h-full">
      <div className="flex justify-between items-center mb-6 px-2">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
            <BookOpen size={20} />
          </div>
          <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">Recent Research</h3>
        </div>
        <Link to="/publications" className="group text-[10px] font-black text-slate-400 hover:text-blue-600 flex items-center gap-2 transition-all uppercase tracking-widest">
          Library <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {recentPubs.map(pub => (
          <div key={pub.id} className="flex flex-col p-4 bg-slate-50 rounded-2xl hover:bg-white hover:shadow-md border border-transparent hover:border-slate-100 transition-all cursor-default">
             <div className="flex items-center gap-2 mb-2">
                <span className="text-[9px] font-black text-blue-500 bg-blue-50 px-2 py-0.5 rounded uppercase">
                  {pub.journal || 'Paper'}
                </span>
                <span className="text-[7px] font-black text-slate-500 bg-blue-50 px-2 py-0.5 rounded ">  {pub.pub_date}</span>
             </div>
             <h4 className="text-sm font-bold text-slate-800 line-clamp-2 mb-2 leading-snug">
               {pub.title}
             </h4>
             <div className="mt-auto pt-2 flex items-center gap-2 text-[11px] text-slate-400 font-medium border-t border-slate-100">
                <div className="w-5 h-5 rounded-full bg-slate-200 flex items-center justify-center text-[8px] font-bold text-slate-500">
                  {pub.authors?.charAt(0) || 'A'}
                </div>
                <span className="truncate">{pub.authors}</span>
             </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecentResearchWidget