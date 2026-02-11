import React from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { X, Upload, Loader2, CheckCircle2 } from 'lucide-react';
import { useToast } from '../../../components/ToastContext';

export default function PublicationModal({ isOpen, onClose, initialData = null }) {
  const queryClient = useQueryClient();
  const showToast = useToast();

  // 1. THE MUTATION (Handles POST and PATCH)
  const mutation = useMutation({
    mutationFn: async (formData) => {
      if (initialData) {
        // Use PATCH for updates to avoid overwriting existing files if not provided
        return axios.patch(`/filedrive/api/publications/${initialData.id}/`, formData);
      }
      return axios.post('/filedrive/api/publications/', formData);
    },
    onSuccess: () => {
      // Tell the library to refetch the fresh list
      queryClient.invalidateQueries({ queryKey: ['publications'] });
      showToast(initialData ? "Publication updated" : "Publication added", "success");
      onClose();
    },
    onError: (err) => {
      const errorMsg = err.response?.data?.error || "Check your input and try again.";
      showToast(errorMsg, "error");
    }
  });

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    
    // Cleanup: If editing and no file selected, don't send an empty file field
    if (initialData && !formData.get('file')?.name) {
      formData.delete('file');
    }
    
    mutation.mutate(formData);
  };

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-white w-full max-w-2xl rounded-[3rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* HEADER */}
        <div className="px-10 py-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/30">
          <div>
            <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">
              {initialData ? 'Refine Entry' : 'New Research'}
            </h2>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">
              {initialData ? 'Updating archive metadata' : 'Adding to the collective knowledge'}
            </p>
          </div>
          <button onClick={onClose} className="p-3 hover:bg-white hover:shadow-md rounded-full transition-all text-slate-400 hover:text-slate-900">
            <X size={24} />
          </button>
        </div>

        {/* FORM BODY */}
        <form onSubmit={handleSubmit} className="p-10 overflow-y-auto custom-scrollbar space-y-8">
          
          {/* Main Title Input */}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Full Title</label>
            <input 
              name="title" 
              required
              defaultValue={initialData?.title || ''}
              className="w-full px-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:bg-white focus:border-blue-500 transition-all outline-none text-base font-bold text-slate-800 placeholder:text-slate-300"
              placeholder="e.g. Advancements in Lab Automation..."
            />
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Authors</label>
              <input 
                name="authors" 
                defaultValue={initialData?.authors || ''}
                className="w-full px-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:bg-white focus:border-blue-500 transition-all outline-none text-sm font-bold"
                placeholder="Lastname, F., et al."
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Journal / Publisher</label>
              <input 
                name="journal" 
                defaultValue={initialData?.journal || ''}
                className="w-full px-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:bg-white focus:border-blue-500 transition-all outline-none text-sm font-bold"
                placeholder="Nature, IEEE, Internal..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">DOI / Link</label>
              <input 
                name="doi" 
                defaultValue={initialData?.doi || ''}
                className="w-full px-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:bg-white focus:border-blue-500 transition-all outline-none text-sm font-bold"
                placeholder="10.xxxx/xxxxx"
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Pub Date</label>
              <input 
                name="pub_date" 
                type="date"
                defaultValue={initialData?.pub_date || ''}
                className="w-full px-6 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:bg-white focus:border-blue-500 transition-all outline-none text-sm font-bold"
              />
            </div>
          </div>

          {/* File Upload Section */}
          <div className="p-6 bg-blue-50/50 rounded-[2rem] border-2 border-dashed border-blue-100 flex flex-col items-center justify-center text-center">
             <Upload size={32} className="text-blue-400 mb-3" />
             <p className="text-xs font-bold text-blue-900 mb-4 uppercase tracking-widest">
               {initialData ? 'Replace PDF (Optional)' : 'Upload PDF Document'}
             </p>
             <input 
                name="file" 
                type="file"
                required={!initialData}
                accept=".pdf"
                className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-6 file:rounded-full file:border-0 file:text-[10px] file:font-black file:uppercase file:bg-blue-600 file:text-white hover:file:bg-blue-700 cursor-pointer"
              />
          </div>

          {/* Abstract */}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Summary / Abstract</label>
            <textarea 
              name="abstract" 
              rows={5}
              defaultValue={initialData?.abstract || ''}
              className="w-full px-6 py-4 rounded-3xl bg-slate-50 border-2 border-transparent focus:bg-white focus:border-blue-500 transition-all outline-none text-sm font-medium leading-relaxed resize-none"
              placeholder="Paste the key findings here..."
            />
          </div>
        </form>

        {/* FOOTER */}
        <div className="p-10 bg-slate-50/50 border-t border-slate-100 flex gap-4 justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-8 py-4 rounded-2xl text-xs font-black uppercase tracking-widest text-slate-400 hover:text-slate-900 transition-colors"
          >
            Discard
          </button>
          <button
            onClick={(e) => {
               const form = e.currentTarget.closest('div').previousElementSibling;
               form.requestSubmit();
            }}
            disabled={mutation.isPending}
            className="px-10 py-4 rounded-2xl bg-slate-900 text-white text-xs font-black uppercase tracking-widest hover:bg-blue-600 shadow-xl shadow-slate-200 disabled:opacity-50 transition-all flex items-center gap-3"
          >
            {mutation.isPending ? (
              <>
                <Loader2 className="animate-spin" size={16} />
                Uploading...
              </>
            ) : (
              <>
                <CheckCircle2 size={16} />
                {initialData ? 'Save Changes' : 'Commit to Archive'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}