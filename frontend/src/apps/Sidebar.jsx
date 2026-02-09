import React, { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Wrench, ChevronRight, LogOut, Clock, FileArchive, Calendar, Home, Images, Box, GraduationCap, GraduationCapIcon } from 'lucide-react';

const NavItem = ({ section, level = 0 }) => {
  const [isOpen, setIsOpen] = React.useState(level < 1);

  return (
    <div className="mb-1">
      {/* Folder Header */}
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between cursor-pointer p-2 hover:bg-slate-50 rounded-lg group"
        style={{ paddingLeft: `${level * 12 + 8}px` }}
      >
        <span className="text-xs font-bold uppercase tracking-wider text-slate-400 group-hover:text-slate-700">
          {section.name}
        </span>
        <ChevronRight size={12} className={`transition-transform ${isOpen ? 'rotate-90' : ''}`} />
      </div>

      {/* Children (Pages and Sub-sections) */}
      {isOpen && (
        <div className="ml-2 border-l border-slate-100">
          {section.pages.map(page => (
            <NavLink
              key={page.slug}
              to={`/wiki/${page.slug}`}
              className={({ isActive }) => `block py-1.5 px-4 text-sm ${isActive ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-blue-600'}`}
            >
              {page.title}
            </NavLink>
          ))}
          {section.children.map(child => (
            <NavItem key={child.id} section={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
};

export default function Sidebar({ wikiSections, user }) {
  
  const handleLogout = (e) => {
    e.preventDefault();
    // Submit the hidden form below
    document.getElementById('django-logout-form').submit();
  };

  // Helper to get CSRF token for the hidden form
  const getCsrfToken = () => {
    return document.cookie
      .split('; ')
      .find(row => row.startsWith('csrftoken='))
      ?.split('=')[1];
  };

  return (
    <>
      {/* THIN ICON BAR */}
      <aside className="w-16 flex flex-col items-center py-6 bg-slate-900 text-slate-400 flex-shrink-0">
        <div className="mb-10 text-sky-500 font-black text-2xl tracking-tighter">Z</div>
        <nav className="flex flex-col gap-8 flex-grow">
          <NavLink to="/" title="Dashboard" className={({isActive}) => isActive ? "text-sky-400" : "hover:text-sky-400"}><Home /></NavLink>
          <NavLink to="/calendar" title="Personal Calendar" className={({isActive}) => isActive ? "text-sky-400" : "hover:text-sky-400"}><Calendar /></NavLink>
          <NavLink to="/worktime" title="WorkTime" className={({isActive}) => isActive ? "text-sky-400" : "hover:text-sky-400"}><Clock /></NavLink>
          <NavLink to="/devices" title="Equipment" className={({isActive}) => isActive ? "text-sky-400" : "hover:text-sky-400"}><Wrench /></NavLink>
          <NavLink to="/dicom2nii" title="DiCOM Converter" className={({isActive}) => isActive ? "text-sky-400" : "hover:text-sky-400"}><Images /></NavLink>
          <NavLink to="/filedrive" title="Documents" className={({isActive}) => isActive ? "text-sky-400" : "hover:text-sky-400"}><FileArchive /></NavLink>
           <NavLink to="/inventory" title="Documents" className={({isActive}) => isActive ? "text-sky-400" : "hover:text-sky-400"}><Box /></NavLink>
           <NavLink to="/publications" title="Documents" className={({isActive}) => isActive ? "text-sky-400" : "hover:text-sky-400"}><GraduationCap /></NavLink>
        </nav>
      </aside>

      {/* WIDE WORKSPACE BAR */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col flex-shrink-0 hidden md:flex">
        <div className="flex-grow p-6 overflow-y-auto">
          <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-6">Lab Wiki</h2>
          <div className="space-y-1">
            {wikiSections.map(section => (
              <NavItem key={section.id} section={section} />
            ))}
          </div>
        </div>

        {/* HIDDEN DJANGO LOGOUT FORM */}
        <form 
          id="django-logout-form" 
          action="/logout/" 
          method="post" 
          style={{ display: 'none' }}
        >
          <input type="hidden" name="csrfmiddlewaretoken" value={getCsrfToken()} />
        </form>

        {/* USER PROFILE & LOGOUT SECTION */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-8 h-8 rounded-full bg-sky-600 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                {user?.username?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-sm font-semibold text-slate-700 truncate">
                  {user?.fullName || 'Guest'}
                </span>
                <span className="text-[10px] text-slate-500 truncate">
                  {String(user?.isAuthenticated) === 'true' ? 'Researcher' : 'Not Logged In'}
                </span>
              </div>
            </div>
            
            {/* The Logout Button triggers the form */}
            <button 
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
              title="Logout"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}