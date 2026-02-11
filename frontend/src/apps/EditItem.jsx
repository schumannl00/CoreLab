import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { Save, X, Package, Ruler, MapPin, AlertCircle, PlusCircle, MinusCircle, Loader2 } from 'lucide-react';
import { useToast } from '../../components/ToastContext';

export default function InventoryForm() {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(itemId);
  const showToast = useToast();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({
    name: '', quantity: 0, unit: 'pcs', location: '',
    check_cycle: 30, desired_stock: 10, threshold: 5
  });
  const [isManager, setIsManager] = useState(false);

  // 1. DATA FETCHING (Using Query instead of useEffect/fetch)
  const { isLoading } = useQuery({
    queryKey: ['inventoryItem', itemId],
    queryFn: async () => {
      const { data } = await axios.get(`/inventory/api/items/${itemId}/`);
      setFormData(data);
      setIsManager(data.is_manager);
      return data;
    },
    enabled: isEditMode,
  });

  // 2. MUTATION (Handles PUT and POST)
  const mutation = useMutation({
    mutationFn: (data) => {
      const url = isEditMode ? `/inventory/api/items/${itemId}/` : '/inventory/api/items/';
      const method = isEditMode ? 'patch' : 'post'; // Use patch for partial updates
      return axios[method](url, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      showToast(isEditMode ? "Asset Updated" : "Asset Registered", "success");
      navigate('/inventory');
    },
    onError: (err) => {
      const errorMsg = err.response?.data ? Object.values(err.response.data).flat().join(", ") : "Save failed";
      showToast(errorMsg, "warning");
    }
  });

  // 3. HANDLERS
  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? (parseInt(value) || 0) : value
    }));
  };

  const adjustQuantity = (amount) => {
    setFormData(prev => ({ ...prev, quantity: Math.max(0, prev.quantity + amount) }));
  };

  if (isLoading) return (
    <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-400">
      <Loader2 className="animate-spin mb-2" size={32} />
      <p className="font-black text-[10px] uppercase tracking-widest">Accessing Ledger...</p>
    </div>
  );

  const isRestricted = isEditMode && !isManager;

  return (
    <div className="max-w-3xl mx-auto p-4 md:p-10 animate-in fade-in zoom-in-95 duration-300">
      <div className="bg-white rounded-[3rem] border border-slate-100 shadow-2xl overflow-hidden">
        
        {/* HEADER */}
        <div className="bg-slate-900 p-10 text-white flex justify-between items-start">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="p-3 bg-blue-500 rounded-2xl">
                <Package size={24} />
              </div>
              <h1 className="text-3xl font-black tracking-tighter">
                {isEditMode ? 'Modify Asset' : 'Register Asset'}
              </h1>
            </div>
            <p className="text-slate-400 text-xs font-bold uppercase tracking-widest ml-1">
              {isEditMode ? `ID: #LIT-${itemId.padStart(4, '0')}` : 'New Lab Resource'}
            </p>
          </div>
          <button onClick={() => navigate('/inventory')} className="p-2 hover:bg-slate-800 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={(e) => { e.preventDefault(); mutation.mutate(formData); }} className="p-10 space-y-10">
          
          {/* ARTICLE NAME */}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Article Designation</label>
            <input 
              name="name" value={formData.name} onChange={handleChange} 
              disabled={isRestricted}
              className={`w-full p-5 rounded-2xl text-lg font-bold border-2 transition-all outline-none ${
                isRestricted ? 'bg-slate-50 border-transparent text-slate-400' : 'bg-white border-slate-50 focus:border-blue-500 shadow-inner'
              }`}
              placeholder="e.g. Pipette Tips 200µl"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {/* QUANTITY WITH QUICK ADJUST */}
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Current Stock Level</label>
              <div className="flex items-center gap-4">
                <button type="button" onClick={() => adjustQuantity(-1)} className="text-slate-300 hover:text-rose-500 transition-colors">
                  <MinusCircle size={32} />
                </button>
                <input 
                  type="number" name="quantity" value={formData.quantity} onChange={handleChange}
                  className="w-full p-4 rounded-2xl bg-slate-50 border-none text-center text-2xl font-black text-slate-800 outline-none focus:ring-4 focus:ring-blue-500/10" 
                />
                <button type="button" onClick={() => adjustQuantity(1)} className="text-slate-300 hover:text-emerald-500 transition-colors">
                  <PlusCircle size={32} />
                </button>
              </div>
            </div>

            {/* UNIT */}
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2 ">
                <Ruler size={12} /> Unit of Measurement
              </label>
              <input 
                name="unit" value={formData.unit} onChange={handleChange}
                className="w-full py-6 rounded-2xl bg-slate-50 border-none text-center text-2xl font-black text-slate-800 outline-none focus:ring-4 focus:ring-blue-500/10"
              />
            </div>
          </div>

          {/* LOCATION */}
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1 flex items-center gap-2">
              <MapPin size={12} /> Storage coordinates
            </label>
            <input 
              name="location" value={formData.location} onChange={handleChange}
              className="w-full p-4 rounded-2xl bg-slate-50 border-none font-bold outline-none focus:ring-4 focus:ring-blue-500/10" 
              placeholder="e.g. Cabinet A, Shelf 3"
            />
          </div>

          {/* CONFIGURATION BLOCK */}
          <div className="bg-slate-50 p-8 rounded-[2.5rem] space-y-6 border border-slate-100">
             <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-900 font-black text-xs uppercase tracking-tighter">
                  <AlertCircle size={16} className="text-blue-500" /> System Thresholds
                </div>
                {isRestricted && <span className="text-[9px] font-black bg-white px-3 py-1 rounded-full text-slate-400 border border-slate-100">LOCKED FOR ADMINS</span>}
             </div>

             <div className="grid grid-cols-2 gap-6">
                <div className="space-y-1">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Warning Trigger</label>
                  <input 
                    type="number" name="threshold" value={formData.threshold} onChange={handleChange} disabled={isRestricted}
                    className="w-full p-3 rounded-xl bg-white border-none font-bold shadow-sm outline-none disabled:opacity-50" 
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Check Cycle (Days)</label>
                  <input 
                    type="number" name="check_cycle" value={formData.check_cycle} onChange={handleChange} disabled={isRestricted}
                    className="w-full p-3 rounded-xl bg-white border-none font-bold shadow-sm outline-none disabled:opacity-50" 
                  />
                </div>
             </div>
          </div>

          {/* ACTION BUTTONS */}
          <div className="flex flex-col md:flex-row gap-4 pt-4">
            <button 
              type="submit" 
              disabled={mutation.isPending}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white p-5 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] transition-all shadow-xl shadow-blue-100 flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {mutation.isPending ? <Loader2 className="animate-spin" /> : <Save size={20} />}
              {isEditMode ? 'Commit Changes' : 'Register Asset'}
            </button>
            <button 
              type="button" 
              onClick={() => navigate('/inventory')} 
              className="px-10 py-5 rounded-[2rem] font-black text-xs uppercase tracking-widest text-slate-400 hover:text-slate-900 transition-colors"
            >
              Discard
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}