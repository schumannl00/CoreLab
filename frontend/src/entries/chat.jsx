import React from 'react';
import ReactDOM from 'react-dom/client';
import LabChat from '../apps/LabChat.jsx'; // Assuming you put the component here

const rootElement = document.getElementById('lab-chat-root');
if (rootElement) {
    const root = ReactDOM.createRoot(rootElement);
    root.render(
        <React.StrictMode>
            <LabChat />
        </React.StrictMode>
    );
}