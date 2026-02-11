import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './apps/Sidebar';
import LabChat from './apps/dashboard/LabChat';
import WikiDetail from './apps/WikiDetail';
import Calendar from './apps/Calendar.jsx'
import WorkTimeApp from './apps/WorktimeApp.jsx'
import DocumentStore from './apps/documents/DocumentStore.jsx'
import DICOMConverter from './apps/ImageConverter';
import DeviceStatusIsland from './apps/dashboard/DeviceStatusIsland.jsx';
import DeviceCalendar from './apps/DeviceCalendar.jsx'
import InventoryList from './apps/InventoryList.jsx';
import InventoryForm from './apps/EditItem.jsx';
import InventoryDeadlineWidget from './apps/dashboard/InventoryDeadlineWidget.jsx';
import DayViewWidget from './apps/dashboard/CalendarWidget';
import RecentResearchWidget from './apps/documents/PubWidget.jsx';
import PublicationLibrary from './apps/documents/Publications.jsx';
import './styles/Wiki.css'
import {ToastProvider} from '../components/ToastContext.jsx'
import axios from 'axios';
import React, { useState, useEffect } from 'react';

axios.defaults.xsrfCookieName = 'csrftoken';
axios.defaults.xsrfHeaderName = 'X-CSRFToken';
axios.defaults.withCredentials = true;

const ProtectedRoute = ({ children }) => {
    const user = window.LAB_CONFIG?.user;

    if (!user?.username) {
        return <Navigate to={`/login/?next=${window.location.pathname}`} replace />;
    }

    return children;
};


export default function App() {
  // Fetch wiki sections from API instead of using static window data
  const [wikiData, setWikiData] = useState([]);
  const [wikiLoading, setWikiLoading] = useState(true);
  const [chatMessages, setChatMessages] = useState([]);
  useEffect(() => {
    // Fetch wiki sidebar data from Django API
    fetch('/wiki/api/sidebar/', {
      headers: {
        'X-CSRFToken': window.LAB_CONFIG.csrfToken,
      },
      credentials: 'same-origin',
    })
      .then(res => res.json())
      .then(data => {
        setWikiData(data);
        setWikiLoading(false);
      })
      .catch(err => {
        console.error('Failed to load wiki sidebar:', err);
        setWikiLoading(false);
      });
  }, []);

  return (
    <ToastProvider> 
    <BrowserRouter>
      <div className="flex h-screen w-screen overflow-hidden">
  
        <Sidebar 
          wikiSections={wikiData} 
          user={window.LAB_CONFIG?.user}
          loading={wikiLoading}
        />
        
        <main className="flex-grow overflow-y-auto relative bg-gradient-to-bl from-blue-100 to-slate-100">
          <Routes>
            
            <Route path="/" element={ <ProtectedRoute user={window.LAB_CONFIG?.user}>
             <div className="max-w-[1600px] mx-auto p-8">
    
              <div className="flex flex-col lg:flex-row gap-6">
                
                
                <div className="flex-[2] flex flex-col gap-6 min-w-0">
                  
                  {/* Top Island: Grows based on its own content */}
                  <div className="w-full">
                    <DeviceStatusIsland />
                  </div>

                  {/* Bottom Section: Two smaller widgets side-by-side */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="h-[400px]">
                      <InventoryDeadlineWidget />
                    </div>
                    <div className="h-[400px] ">
                      <DayViewWidget/>
                    </div>
                  </div>
                      <div className="w-full">
                      <RecentResearchWidget />
                    </div>

                        </div>

                
                <div className="flex-1 min-w-[350px]">
                  <div className="h-[750px] lg:h-full lg:max-h-[824px] sticky top-8">
                    <LabChat />
                  </div>
                </div>

              </div>
            </div> </ProtectedRoute>
            } />
            
            <Route path="/devices" element={<ProtectedRoute user={window.LAB_CONFIG?.user}> <DeviceCalendar /> </ProtectedRoute>} />
            <Route path="/wiki/:slug" element={<WikiDetail />} />
            <Route path="/calendar" element={<ProtectedRoute user={window.LAB_CONFIG?.user} > <Calendar /> </ProtectedRoute>} />
            <Route path="/worktime" element={<ProtectedRoute user={window.LAB_CONFIG?.user}><WorkTimeApp /> </ProtectedRoute>} />
             <Route path="/filedrive" element={<ProtectedRoute user={window.LAB_CONFIG?.user}> <DocumentStore /> </ProtectedRoute>} />
             <Route path="/dicom2nii" element={<DICOMConverter /> } />
             <Route path="/inventory" element={<ProtectedRoute user={window.LAB_CONFIG?.user}> <InventoryList /> </ProtectedRoute>} />
        <Route path="/inventory/edit/:itemId" element={<ProtectedRoute user={window.LAB_CONFIG?.user}><InventoryForm /> </ProtectedRoute>} />
        <Route path="/inventory/add" element={<ProtectedRoute user={window.LAB_CONFIG?.user}><InventoryForm /> </ProtectedRoute>} />
          <Route path="/publications" element={<ProtectedRoute user={window.LAB_CONFIG?.user}> <PublicationLibrary /> </ProtectedRoute>} />
          
          </Routes>
        </main>
      </div>
    </BrowserRouter>
    </ToastProvider>
  );
}
