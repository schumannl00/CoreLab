import React, { useState, useEffect, useCallback, useRef , requestAnimationFrame} from 'react';
import axios from 'axios';
import { renderAsync } from 'docx-preview';
import { FileText, Download, Trash2, X, RotateCcw } from 'lucide-react';
import InlineConfirm from '../../components/InlineConfirm';

const DocumentStore = () => {
  const [docs, setDocs] = useState([]);
  const [search, setSearch] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [options, setOptions] = useState({ uploaders: [], years: [] });
  const [pendingDelete, setPendingDelete] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isPreviewingDocx, setIsPreviewingDocx] = useState(false);
  const docxContainerRef = useRef(null);
  const deleteTimeoutRef = useRef(null);

  useEffect(() => {
    axios.get('/filedrive/api/filter-options/').then(res => setOptions(res.data));
  }, []);

  const fetchDocs = useCallback(async () => {
    try {
      const response = await axios.get('/filedrive/api/documents/', {
        params: { search, owner: ownerFilter, year: yearFilter }
      });
      setDocs(response.data);
    } catch (err) {
      console.error("Fetch failed", err);
    }
  }, [search, ownerFilter, yearFilter]);

  useEffect(() => {
    const delayDebounce = setTimeout(() => fetchDocs(), 300);
    return () => clearTimeout(delayDebounce);
  }, [fetchDocs]);

  const handlePreview = async (doc) => {
    const url = doc.file;
    const ext = url.split(".").pop()?.toLowerCase();

    if (ext === "pdf") {
      window.open(url, "_blank", "noopener,noreferrer");
      return;
    }

    if (ext === "docx") {
      setPreviewUrl(url);
      setIsPreviewingDocx(true);
    }
  };

  useEffect(() => {
    if (isPreviewingDocx && previewUrl && docxContainerRef.current) {
      const renderDocx = async () => {
        try {
          const response = await fetch(previewUrl, { credentials: "include" });
          if (!response.ok) throw new Error("Failed to fetch DOCX");
          const blob = await response.blob();
          
          docxContainerRef.current.innerHTML = "";
          await renderAsync(blob, docxContainerRef.current);
        } catch (err) {
          console.error("DOCX rendering failed:", err);
          docxContainerRef.current.innerHTML = "<p class='p-4 text-red-500'>Failed to load document preview.</p>";
        }
      };

      renderDocx();
    }
  }, [previewUrl, isPreviewingDocx]);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', file.name);
    await axios.post('/filedrive/api/documents/', formData);
    fetchDocs();
  };

  const handleDeleteClick = (doc) => {
    // 1. If there's an existing pending delete, finalize it immediately
    if (pendingDelete) {
      finalizeDelete(pendingDelete.id);
    }

    // 2. Optimistically remove from list
    setDocs(prev => prev.filter(d => d.id !== doc.id));
    setPendingDelete(doc);

    // 3. Close preview if deleting the active doc
    if (previewUrl === doc.file) {
      setPreviewUrl(null);
      setIsPreviewingDocx(false);
    }

    // 4. Set timer for actual API call
    deleteTimeoutRef.current = setTimeout(() => {
      finalizeDelete(doc.id);
    }, 4000);
  };

  

  const finalizeDelete = async (id) => {
    try {
      await axios.delete(`/filedrive/api/documents/${id}/`);
      setPendingDelete(null);
    } catch (err) {
      console.error("Delete failed", err);
      fetchDocs(); // Rollback on error
    }
  };

  const undoDelete = () => {
    if (deleteTimeoutRef.current) clearTimeout(deleteTimeoutRef.current);
    if (pendingDelete) {
      setDocs(prev => [pendingDelete, ...prev]);
      setPendingDelete(null);
    }
  };



 return (
  <div className="flex flex-col h-full bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
    {/* Header & Filter Bar */}
    <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-white z-10">
      <div>
        <h2 className="text-xl font-bold text-slate-800">Internal Document Store</h2>
        <p className="text-xs text-slate-500">Manage lab PDFs and Reports</p>
      </div>
      <div className="flex items-center gap-3">
        <input
          type="text"
          placeholder="Search documents..."
          className="text-sm border rounded-lg px-3 py-2 w-64 focus:ring-2 focus:ring-blue-500 outline-none"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button
          onClick={() => document.getElementById("doc-up").click()}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          Upload
        </button>
        <input id="doc-up" type="file" hidden onChange={handleUpload} />
      </div>
    </div>
{pendingDelete && (
        <div className="bg-slate-800 text-white px-4 py-3 flex justify-between items-center animate-slide-up">
          <span className="text-sm">Deleted "{pendingDelete.title}"</span>
          <button 
            onClick={undoDelete}
            className="flex items-center gap-1 text-blue-400 font-bold text-xs hover:text-blue-300"
          >
            <RotateCcw size={14} /> UNDO
          </button>
        </div>
      )}
    <div className="flex flex-grow overflow-hidden">
      
      <div
        className={`${
          previewUrl ? "w-96" : "w-full"
        } flex-shrink-0 overflow-y-auto border-r border-slate-100 transition-all duration-300`}
      >
        {docs.map((doc) => (
          <div
              key={doc.id}
              onClick={() => handlePreview(doc)} // FIX: Call the function, don't set state manually here
              className={`p-4 border-b ... ${
                previewUrl === doc.file ? "bg-blue-50 border-r-4 border-blue-500" : "hover:bg-slate-50"
              }`}
            >
            <div className="flex items-start gap-3">
              <div className="p-2 bg-slate-100 rounded text-slate-500">
                <FileText size={16} />
              </div>

              <div className="flex-grow min-w-0">
                <h3 className="text-sm font-semibold text-slate-700 truncate">
                  {doc.title}
                </h3>

                <div className="flex items-center gap-2 mt-1">
                  <span className="text-[10px] font-medium text-slate-400 uppercase tracking-tighter">
                    {doc.owner_display_name}
                  </span>
                  <span className="text-[10px] text-slate-300">•</span>
                  <span className="text-[10px] text-slate-400">
                    {new Date(doc.uploaded_at).toLocaleDateString("de-DE")}
                  </span>
                </div>

                {/* Actions */}
                <div
                  className="mt-3 flex items-center gap-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <a
                    href={doc.file}
                    download
                    className="flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 transition-colors"
                  >
                    <Download size={12} />
                    DOWNLOAD
                  </a>

                  {doc.is_owner && (
                    <button onClick={() => handleDeleteClick(doc)} className="text-red-500">
                      <Trash2 size={14}/>
                    </button> )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Preview Pane (DOCX ONLY) */}
      {previewUrl ? (
        <div className="flex-grow bg-slate-200 flex flex-col relative">
          <div className="absolute top-4 right-4 z-30">
            <button
              onClick={() => {
                setPreviewUrl(null);
                setIsPreviewingDocx(false);
              }}
              className="bg-white/90 hover:bg-white text-slate-800 w-10 h-10 rounded-full flex items-center justify-center shadow-xl transition-all"
            >
              <X size={20} />
            </button>
          </div>

          <div className="flex-grow overflow-auto bg-white p-4 md:p-12 shadow-inner">
            <div
              ref={docxContainerRef}
              className="mx-auto max-w-4xl bg-white shadow-lg p-1"
            />
          </div>
        </div>
      ) : (
        <div className="flex-grow flex flex-col items-center justify-center text-slate-400 bg-slate-50 italic">
          <FileText size={48} className="mb-4 opacity-20" />
          <p>Select a document from the list to preview</p>
        </div>
      )}
    </div>
  </div>
);
};
export default DocumentStore;

