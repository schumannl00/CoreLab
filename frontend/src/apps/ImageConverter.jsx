import React, { useState, useEffect } from 'react'; 
import { FileText, Download, Loader2, X, RefreshCw } from 'lucide-react'; 

// --- CSRF HELPER (Required for POST in WSL/Django) ---
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

const Toast = ({ message, type, onClose }) => {
    useEffect(() => {
        const timer = setTimeout(onClose, 5000);
        return () => clearTimeout(timer);
    }, [onClose]);

    return (
        <div className={`fixed bottom-5 right-5 flex items-center gap-3 px-4 py-3 rounded-lg shadow-2xl border animate-in fade-in slide-in-from-bottom-4 duration-300 z-[9999] ${
            type === 'error' ? 'bg-red-50 border-red-200 text-red-800' : 'bg-green-50 border-green-200 text-green-800'
        }`}>
            <div className={`p-1 rounded-full ${type === 'error' ? 'bg-red-200' : 'bg-green-200'}`}>
                <X size={14} className="cursor-pointer" onClick={onClose} />
            </div>
            <span className="text-sm font-medium">{message}</span>
        </div>
    );
};

export default function DICOMConverter() {
    const [loading, setLoading] = useState(false);
    const [results, setResults] = useState({ id: null, files: [] });
    const [toast, setToast] = useState(null); // Fixed: Added local state

    const onUpload = async (e) => {
        const fd = new FormData();
        if (e.target.files.length === 0) return;
        for (let f of e.target.files) fd.append('files', f);

        setLoading(true);
        setToast({ message: "Uploading & Processing DICOMs...", type: "info" });

        try {
            const res = await fetch('/lab-tools/api/convert/', {
                method: 'POST',
                body: fd,
                headers: { 'X-CSRFToken': getCookie('csrftoken') }
            });
            const data = await res.json();

            if (res.ok) {
                setResults({ id: data.session_id, files: data.files });
                setToast({ message: `Success! Found ${data.files.length} files.`, type: "success" });
            } else {
                setToast({ message: data.error || "Conversion failed", type: "error" });
            }
        } catch (err) {
            setToast({ message: "Server connection error", type: "error" });
        } finally {
            setLoading(false);
            e.target.value = null; // Clear input field
        }
    };

    const clearResults = () => {
        setResults({ id: null, files: [] });
        setToast({ message: "View cleared.", type: "info" });
    };

    return (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative max-w-2xl mx-auto mt-10">
            <div className="flex justify-between items-start mb-4">
                <div>
                    <h3 className="text-lg font-bold text-slate-800">DICOM to NIfTI Converter</h3>
                    <p className="text-xs text-slate-500 italic">WSL processing: Files purged after 5 mins.</p>
                </div>
                {results.id && (
                    <button onClick={clearResults} className="p-2 text-slate-400 hover:text-slate-600">
                        <RefreshCw size={18} />
                    </button>
                )}
            </div>
            
            <div className="border-2 border-dashed border-slate-200 rounded-xl p-8 text-center hover:border-blue-300 transition-colors bg-slate-50">
                  <label className="cursor-pointer">
                      <span className="block text-blue-800 font-bold mb-2">Select Medical Data Folder</span>
                      <input 
                          type="file" 
                          webkitdirectory="" 
                          directory="" 
                          multiple 
                          onChange={onUpload} 
                          disabled={loading} 
                          className="hidden" 
                      />
                      <div className="bg-sky-600 text-white px-6 py-2 rounded-full inline-block shadow-md hover:bg-blue-700 transition">
                          Upload DICOM Directory
                      </div>
                  </label>
              </div>
                {loading && (
                <div className="mt-4 flex items-center justify-center gap-2 text-blue-600 font-medium">
                    <Loader2 className="animate-spin" /> 
                    Container running: Processing medical data...
                </div>
            )}

            {results.files.length > 0 && (
                <div className="mt-8 space-y-3">
                    <div className="flex items-center justify-between border-b pb-2">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Available Outputs</p>
                        <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-1 rounded">10m Session (will delete after that time)</span>
                    </div>
                    
                    <div className="max-h-64 overflow-y-auto pr-2 space-y-2">
                        {results.files.map(filename => (
                            <div key={filename} className="flex items-center justify-between p-3 bg-slate-50 border rounded-lg hover:border-blue-300 group transition">
                                <div className="flex items-center gap-3 overflow-hidden">
                                    <FileText size={18} className="text-slate-400 flex-shrink-0" />
                                    <span className="text-sm font-mono text-slate-700 truncate" title={filename}>
                                        {filename}
                                    </span>
                                </div>
                                <a 
                                    href={`/lab-tools/api/download/${results.id}/${filename}/`}
                                    className="p-2 bg-white border rounded-md text-blue-600 hover:bg-blue-600 hover:text-white transition shadow-sm flex-shrink-0"
                                    title="Download"
                                >
                                    <Download size={16} />
                                </a>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Toast rendering inside the component */}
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