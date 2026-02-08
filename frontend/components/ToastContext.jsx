import React, { createContext, useContext, useState } from 'react';
import Toast from './Toast.jsx'; // Your existing component

const ToastContext = createContext();

export const ToastProvider = ({ children }) => {
    const [toast, setToast] = useState(null);

    const showToast = (message, type = 'info') => {
        setToast({ message, type });
        // Auto-close after 4 seconds
        setTimeout(() => setToast(null), 4000);
    };

    return (
        <ToastContext.Provider value={showToast}>
            {children}
            {toast && (
                <div className="fixed top-6 right-6 z-[9999]">
                    <Toast 
                        message={toast.message} 
                        type={toast.type} 
                        onClose={() => setToast(null)} 
                    />
                </div>
            )}
        </ToastContext.Provider>
    );
};

export const useToast = () => useContext(ToastContext);