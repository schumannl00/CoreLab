import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import DeviceStatusIsland from '../apps/DeviceStatusIsland.jsx';
import '../apps/Wiki.css'
import Toast from '../../components/Toast.jsx'; 


function StatusDevice() {
    const [toast, setToast] = useState(null);
    const showToast = (message, type = 'info') => {
    setToast({ message, type });
  };

return (
    <div className="h-full w-full">
      {/* We pass the showToast function down to the calendar */}
      <DeviceStatusIsland setToast={showToast} />
      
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

const container = document.getElementById('device-status-root');
if (container) {
  const root = createRoot(container);
  root.render(<StatusDevice />);
}


