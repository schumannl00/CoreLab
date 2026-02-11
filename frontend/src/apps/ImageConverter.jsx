import React, { useState, useEffect } from 'react'; 
import { FileText, Download, Loader2, X, RefreshCw } from 'lucide-react'; 
import { useToast } from '../../components/ToastContext';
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



export default function DICOMConverter() {
    const [loading, setLoading] = useState(false);
    const showToast = useToast();

    const [results, setResults] = useState(() => {
        try {
            const saved = localStorage.getItem('dicom_history');
            if (!saved) return [];

            const parsed = JSON.parse(saved);
            
            if (!Array.isArray(parsed)) {
                localStorage.removeItem('dicom_history');
                return [];
            }

            const TEN_MINUTES = 10 * 60 * 1000;
            const now = Date.now();
            
            return parsed.filter(item => {
                return item && item.timestamp && (now - item.timestamp < TEN_MINUTES);
            });
            } 
        catch (e) {
                console.error("Local storage corruption:", e);
                return [];
                    }
                });
                
    useEffect(() => {
        localStorage.setItem('dicom_history', JSON.stringify(results));
                }, [results]);
        const onUpload = async (e) => {
        const fd = new FormData();
        if (e.target.files.length === 0) return;
        for (let f of e.target.files) fd.append('files', f);
        setLoading(true);
        showToast("Uploading & Processing DICOMs...",  "info" );
        try {
            const res = await fetch('/lab-tools/api/convert/', {
                method: 'POST',
                body: fd,
                headers: { 'X-CSRFToken': getCookie('csrftoken') }
            });
            const data = await res.json();
            if (res.ok) {
                const newEntry = {
                    id: data.session_id,
                    files: data.files,
                    timestamp: Date.now()
                    };
                        
                    setResults(prev => [newEntry, ...prev]);
                    showToast( `Success! Added ${data.files.length} files.`, "success" );
                    } else {
                showToast( data.error || "Conversion failed",  "error" );
            }
        } catch (err) {
            showToast( "Server connection error",  "error" );
        } finally {
            setLoading(false);
            e.target.value = null; // Clear input field
        }
    };

    const clearResults = () => {
        setResults({ id: null, files: [] });
        localStorage.removeItem('dicom_results');
        showToast( "View cleared.",  "info" );
    };
    const downloadEverything = () => {
    // 1. Flatten the structure: results[session] -> session.files[filename]
    const queue = results.flatMap(session => 
        session.files.map(filename => ({
            id: session.id,
            name: filename
        }))
    );

    if (queue.length === 0) return;

    showToast( `Starting download of ${queue.length} files...`,  "info" );

    // 2. Trigger the waterfall
    queue.forEach((file, index) => {
        setTimeout(() => {
            const link = document.createElement('a');
            // Crucial: Use the specific session ID for each file
            link.href = `/lab-tools/api/download/${file.id}/${file.name}/`;
            link.setAttribute('download', file.name);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }, index * 200); // 200ms stagger to prevent browser lock-up
    });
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

    {results.length > 0 && (
    <div className="mt-8 space-y-4">
        {/* --- GLOBAL CONTROL BAR --- */}
        <div className="flex items-center justify-between bg-slate-800 p-4 rounded-xl shadow-lg border border-slate-700">
            <div className="flex flex-col">
                <span className="text-white font-bold text-sm">Global Actions</span>
                <span className="text-slate-400 text-[10px]">
                    {results.reduce((acc, s) => acc + s.files.length, 0)} total NIfTI files available
                </span>
            </div>
            
            <div className="flex gap-2">
                <button 
                    onClick={clearResults}
                    className="px-3 py-2 text-[10px] font-bold text-slate-400 hover:text-red-400 transition"
                >
                    Clear History
                </button>
                
                <button 
                    onClick={downloadEverything}
                    className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg text-xs font-bold hover:bg-blue-400 transition shadow-md"
                >
                    <Download size={14} />
                    Download Everything
                </button>
            </div>
        </div>

        {/* Map through each session run */}
        {results.map((session) => (
            <div key={session.id} className="space-y-3 bg-slate-50/50 p-4 rounded-xl border border-slate-100">
                <div className="flex justify-between items-center">
                    <span className="text-[10px] font-mono text-slate-400 bg-white px-2 py-0.5 rounded border">
                        ID: {session.id.slice(0, 8)}
                    </span>
                    <span className="text-[10px] text-slate-400">
                        {new Date(session.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                </div>

                <div className="max-h-64 overflow-y-auto pr-2 space-y-2">
                    {session.files.map((filename) => (
                        <div 
                            key={`${session.id}-${filename}`} 
                            className="flex items-center justify-between p-3 bg-white border rounded-lg hover:border-blue-300 group transition shadow-sm"
                        >
                            <div className="flex items-center gap-3 overflow-hidden">
                                <FileText size={18} className="text-slate-400 flex-shrink-0" />
                                <span className="text-sm font-mono text-slate-700 truncate" title={filename}>
                                    {filename}
                                </span>
                            </div>
                            <a 
                                href={`/lab-tools/api/download/${session.id}/${filename}/`}
                                className="p-2 bg-slate-50 border rounded-md text-blue-600 hover:bg-blue-600 hover:text-white transition flex-shrink-0"
                                title="Download"
                            >
                                <Download size={16} />
                            </a>
                        </div>
                    ))}
                </div>
            </div>
        ))}
    </div>
    )}
</div>);}