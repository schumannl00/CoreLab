import React from 'react';
import { createRoot } from 'react-dom/client';
import MedicalTool from '../apps/ImageConverter';

import '../apps/Wiki.css'

const medicalRoot = document.getElementById('medical-converter-root');

if (medicalRoot) {
    const root = createRoot(medicalRoot);
    root.render(
        <React.StrictMode>
            {/* We pass our custom Toast logic here */}
            <MedicalTool />
        </React.StrictMode>
    );
}