import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import DeviceCalendar from "../apps/DeviceCalendar.jsx";
import Toast from '../../components/Toast.jsx'; 
import '../apps/Wiki.css'



function DeviceApp() {
  const [toast, setToast] = useState(null);

  // Helper to make calling toasts easier
  const showToast = (message, type = 'info') => {
    setToast({ message, type });
  };

  return (
    <div className="h-full w-full">
      {/* We pass the showToast function down to the calendar */}
      <DeviceCalendar setToast={showToast} />
      
      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}
    </div>
  );
}

const container = document.getElementById('react-root-device');
if (container) {
  const root = createRoot(container);
  root.render(<DeviceApp />);
}