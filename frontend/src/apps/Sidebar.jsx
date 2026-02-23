import React, { useState, useRef, useEffect, memo } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { 
  Wrench, ChevronRight, LogOut, Clock, FileArchive, 
  Calendar, Home, Images, Box, GraduationCap, 
  Search, Settings, X as CloseIcon, 
} from 'lucide-react';

/**
 * API Fetcher: Points to /wiki/api/sidebar/
 */
const fetchWikiSidebar = async () => {
  const { data } = await axios.get('/wiki/api/sidebar/');
  return Array.isArray(data) ? data : [];
};

/**
 * Sub-component: NavItem
 * Renders the Section name, then its Pages, then its Sub-sections (Recursive)
 */
const NavItem = memo(({ section, level = 0 }) => {
  const [isOpen, setIsOpen] = useState(level < 1);
  const location = useLocation();

  // Highlight if current URL matches any page inside this section
  const pages = section.pages || [];
  const children = section.children || [];
  const hasActiveChild = pages.some(p => location.pathname.includes(p.slug));

  return (
    <div className="mb-1">
      {/* SECTION HEADER (The Folder) */}
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full flex items-center justify-between p-2 rounded-xl transition-all group ${
          hasActiveChild ? 'bg-blue-50/50' : 'hover:bg-slate-50'
        }`}
        style={{ paddingLeft: `${level * 12 + 12}px` }}
      >
        <span className={`text-[10px] font-black uppercase tracking-widest ${
          hasActiveChild ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'
        }`}>
          {section.name}
        </span>
        {(pages.length > 0 || children.length > 0) && (
          <ChevronRight 
            size={12} 
            className={`transition-transform duration-300 ${isOpen ? 'rotate-90' : ''} ${
              hasActiveChild ? 'text-blue-400' : 'text-slate-300'
            }`} 
          />
        )}
      </button>

      {/* EXPANDABLE CONTENT */}
      {isOpen && (
        <div className="mt-1 space-y-0.5 relative">
          {/* Decorative Guide Line */}
          <div className="absolute left-4 top-0 bottom-0 w-px bg-slate-100 ml-1" />
          
          {/* 1. RENDER PAGES IN THIS SECTION */}
          {pages.map(page => (
            <NavLink
              key={page.slug}
              to={`/wiki/${page.slug}`}
              className={({ isActive }) => `
                block py-2 px-8 text-xs font-bold transition-all relative
                ${isActive 
                  ? 'text-blue-600 before:absolute before:left-4 before:top-1/2 before:-translate-y-1/2 before:w-1 before:h-1 before:bg-blue-600 before:rounded-full' 
                  : 'text-slate-500 hover:text-blue-500 hover:translate-x-1'}
              `}
            >
              {page.title}
            </NavLink>
          ))}

          {/* 2. RENDER SUB-SECTIONS (Recursion) */}
          {children.map(child => (
            <NavItem key={child.id} section={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
});

/**
 * Sub-component: SidebarIcon (Icon Rail)
 */
function SidebarIcon({ to, icon, label }) {
  return (
    <NavLink 
      to={to} 
      className={({ isActive }) => `
        group relative p-3 rounded-2xl transition-all duration-300
        ${isActive ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/40 scale-110' : 'hover:bg-slate-800 hover:text-slate-200'}
      `}
    >
      {icon}
      <span className="absolute left-20 bg-slate-900 text-white text-[10px] font-black px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 translate-x-[-10px] group-hover:translate-x-0 transition-all pointer-events-none uppercase tracking-widest whitespace-nowrap z-[100]">
        {label}
      </span>
    </NavLink>
  );
}

/**
 * Main Sidebar Component
 */
export default function Sidebar({ user }) {
  const [isWikiOpen, setIsWikiOpen] = useState(false);
  const wikiDrawerRef = useRef(null);
  const location = useLocation();
  const queryClient = useQueryClient();

  const { data: wikiSections = [] } = useQuery({
    queryKey: ['wikiSidebar'],
    queryFn: fetchWikiSidebar,
    staleTime: 60000 * 10,
  });

  // Handle outside clicks to close drawer
  useEffect(() => {
    function handleClickOutside(event) {
      if (wikiDrawerRef.current && !wikiDrawerRef.current.contains(event.target) && !event.target.closest('.z-trigger')) {
        setIsWikiOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close drawer when navigating
  useEffect(() => {
    setIsWikiOpen(false);
  }, [location.pathname]);

  const handleLogout = (e) => {
    e.preventDefault();
    document.getElementById('django-logout-form').submit();
  };

  const handleMouseEnter = () => {
  queryClient.prefetchQuery({
    queryKey: ['wikiSidebar'],
    queryFn: fetchWikiSidebar,
    staleTime: 60000 * 10,
  });
};

  return (
    <>
      {/* 1. PRIMARY ICON RAIL */}
      <aside className="w-20 flex flex-col items-center py-8 bg-slate-950 text-slate-500 border-r border-slate-800 z-[100] relative h-screen">
        <button 
          onMouseEnter={handleMouseEnter}
          onClick={() => setIsWikiOpen(!isWikiOpen)}
          className={`z-trigger mb-12 relative transition-all duration-500 active:scale-90 ${isWikiOpen ? 'rotate-10' : ''}`}
        >
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xl shadow-lg transition-all ${
            isWikiOpen ? 'bg-white text-slate-900 shadow-white/20' : 'bg-blue-600 text-white shadow-blue-500/20'
          }`}>
            Z
          </div>
        </button>

        <nav className="flex flex-col gap-8 flex-grow">
          <SidebarIcon to="/" icon={<Home size={22} />} label="Dashboard" />
          <SidebarIcon to="/calendar" icon={<Calendar size={22} />} label="Personal Calendar" />
          <SidebarIcon to="/worktime" icon={<Clock size={22} />} label="Worktime" />
          <SidebarIcon to="/devices" icon={<Wrench size={22} />} label="Equipment Calendar" />
          <SidebarIcon to="/filedrive" icon={<FileArchive size={22} />} label="Document Drive" />
          <SidebarIcon to="/inventory" icon={<Box size={22} />} label="Inventory" />
          <SidebarIcon to="/publications" icon={<GraduationCap size={22} />} label="Publications" />
          <SidebarIcon to="/dicom2nii" icon={<Images size={22} />} label="DICOM Converter" />
        </nav>

        <div className="mt-auto flex flex-col gap-6 pt-6 border-t border-slate-800">
           <SidebarIcon to="/settings" icon={<Settings size={20} />} label="Settings" />
        </div>
      </aside>

      {/* 2. FLOATING DRAWER */}
      <aside 
        ref={wikiDrawerRef}
        className={`
          fixed top-0 bottom-0 left-20 w-80 bg-white z-[90] 
          border-r border-slate-100 shadow-[20px_0_60px_rgba(0,0,0,0.1)]
          transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)]
          flex flex-col h-screen
          ${isWikiOpen ? 'translate-x-0 opacity-100' : '-translate-x-full opacity-0 pointer-events-none'}
        `}
      >
        <div className="p-8 flex-grow overflow-y-auto custom-scrollbar">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Knowledge Base</h2>
            <div className="p-2 bg-slate-50 rounded-xl text-slate-400 hover:text-blue-500 cursor-pointer transition-colors">
              <Search size={16} />
            </div>
          </div>
          
          <div className="space-y-2">
            {wikiSections.map(section => (
              <NavItem key={section.id} section={section} />
            ))}
          </div>
        </div>

        {/* USER CARD */}
        <div className="p-6 bg-slate-50/80 m-6 rounded-[2.5rem] border border-slate-100">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-2xl bg-blue-900 flex items-center justify-center text-white font-black text-xs">
              {user?.username?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-grow min-w-0">
              <p className="text-[10px] font-black text-slate-900 truncate uppercase tracking-tighter">{user?.fullName}</p>
              <button onClick={handleLogout} className="text-[9px] font-bold text-rose-500 uppercase tracking-widest hover:underline mt-0.5">Logout</button>
            </div>
          </div>
        </div>
      </aside>

      {/* DJANGO LOGOUT FORM */}
      <form id="django-logout-form" action="/logout/" method="post" className="hidden">
        <input 
          type="hidden" 
          name="csrfmiddlewaretoken" 
          value={document.cookie.split('; ').find(r => r.startsWith('csrftoken='))?.split('=')[1]} 
        />
      </form>
    </>
  );
}