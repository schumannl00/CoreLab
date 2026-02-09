import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { X } from 'lucide-react';

const PublicationModal = ({ isOpen, onClose, onRefresh, initialData = null }) => {
  const [loading, setLoading] = useState(false);

  // We use this to clear the file input specifically if needed
  const [fileKey, setFileKey] = useState(Date.now());

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    const formData = new FormData(e.currentTarget);
    
    // If we are editing and no new file was selected, remove 'file' from formData
    // so Django doesn't try to overwrite the existing file with an empty string.
    if (initialData && !formData.get('file').name) {
      formData.delete('file');
    }

    try {
      if (initialData) {
        // PATCH only sends the changed fields
        await axios.patch(`/filedrive/api/publications/${initialData.id}/`, formData);
      } else {
        await axios.post('/filedrive/api/publications/', formData);
      }
      onRefresh();
      onClose();
    } catch (err) {
      console.error("Submission failed:", err.response?.data);
      alert("Error saving publication. Check console for details.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        
        {/* Header */}
        <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div>
            <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">
              {initialData ? 'Edit Publication' : 'Add to Library'}
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              {initialData ? 'Update metadata for this record' : 'Upload a new paper to the research database'}
            </p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <X size={20} className="text-slate-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8">
          <div className="space-y-6">
            
            {/* Title Row */}
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Title</label>
              <input 
                name="title" 
                type="text"
                required
                defaultValue={initialData?.title || ''}
                placeholder="The impact of..."
                className="w-full px-4 py-3 rounded-xl bg-slate-100 border-transparent focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none text-sm font-medium"
              />
            </div>

            {/* Grid for Metadata */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Authors</label>
                <input 
                  name="authors" 
                  defaultValue={initialData?.authors || ''}
                  placeholder="Doe, J., Smith, A."
                  className="w-full px-4 py-3 rounded-xl bg-slate-100 border-transparent focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none text-sm font-medium"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Journal / Conference</label>
                <input 
                  name="journal" 
                  defaultValue={initialData?.journal || ''}
                  placeholder="Nature Communications"
                  className="w-full px-4 py-3 rounded-xl bg-slate-100 border-transparent focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none text-sm font-medium"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">DOI / ArXiv ID</label>
                <input 
                  name="doi" 
                  defaultValue={initialData?.doi || ''}
                  placeholder="10.1038/..."
                  className="w-full px-4 py-3 rounded-xl bg-slate-100 border-transparent focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none text-sm font-medium"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Publication Date</label>
                <input 
                  name="pub_date" 
                  type="date"
                  defaultValue={initialData?.pub_date || ''}
                  className="w-full px-4 py-3 rounded-xl bg-slate-100 border-transparent focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none text-sm font-medium"
                />
              </div>
            </div>

            {/* File Upload */}
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">
                {initialData ? 'Update PDF (Leave blank to keep current)' : 'PDF Document'}
              </label>
              <input 
                key={fileKey}
                name="file" 
                type="file"
                required={!initialData}
                accept=".pdf"
                className="w-full px-4 py-2 text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-black file:uppercase file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
              />
            </div>

            {/* Abstract */}
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Abstract</label>
              <textarea 
                name="abstract" 
                rows={4}
                defaultValue={initialData?.abstract || ''}
                placeholder="Paste the abstract here..."
                className="w-full px-4 py-3 rounded-xl bg-slate-100 border-transparent focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all outline-none text-sm font-medium resize-none"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="mt-8 pt-6 border-t border-slate-100 flex gap-3 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 rounded-xl text-sm font-bold text-slate-500 hover:bg-slate-100 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3 rounded-xl text-sm font-black uppercase tracking-widest bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200 disabled:opacity-50 transition-all active:scale-95"
            >
              {loading ? 'Processing...' : initialData ? 'Update Publication' : 'Upload Publication'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PublicationModal;