import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useToast } from '../../components/ToastContext';
import { Save, X, Package, Ruler, MapPin, Calendar, AlertCircle } from 'lucide-react';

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
    return cookieValue;}

export default function InventoryForm () {
  const { itemId } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(itemId);
  const showToast = useToast();

  const [formData, setFormData] = useState({
    name: '', quantity: 0, unit: 'pcs', location: '',
    check_cycle: 30, desired_stock: 10, threshold: 5
  });
  const [isManager, setIsManager] = useState(false);
  const [loading, setLoading] = useState(isEditMode);
  

  useEffect(() => {
    if (isEditMode) {
      fetch(`/inventory/api/items/${itemId}/`)
        .then(res => res.ok ? res.json() : Promise.reject())
        .then(data => {
          setFormData(data);
          setIsManager(data.is_manager);
          setLoading(false);
        })
        .catch(() => showToast("Error loading item data", "error"));
    }
  }, [itemId, isEditMode]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: ['name', 'unit', 'location'].includes(name) ? value : parseInt(value) || 0
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const url = isEditMode ? `/inventory/api/items/${itemId}/` : '/inventory/api/items/';
    const method = isEditMode ? 'PUT' : 'POST';

    try {
      const response = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' , 'X-CSRFToken': getCookie('csrftoken')},
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        showToast(isEditMode ? "Item updated successfully" : "Item added successfully", "success");
        navigate('/inventory');
      } else {
        const errorData = await response.json();
        // Extracting specific field errors from Django Rest Framework
        const errorMsg = Object.values(errorData).flat().join(", ");
        showToast(errorMsg || "Save failed", "warning");
      }
    } catch (err) {
      showToast("Server connection error", "error");
    }
  };

  if (loading) return <div className="p-10 text-center">Loading...</div>;

  const isRestricted = isEditMode && !isManager;

  return (
    <div className="max-w-3xl mx-auto mt-10 p-1">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        
        {/* Form Header */}
        <div className="bg-slate-900 p-8 text-white flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-black tracking-tight flex items-center gap-3">
              <Package className="text-blue-400" />
              {isEditMode ? 'Edit inventory entry  ' : 'Add new equiptment/consumable'}
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              {isEditMode ? 'Update Stock or configs for admins' : 'Add new stuff '}
            </p>
          </div>
          <button onClick={() => navigate('/inventory')} className="text-slate-400 hover:text-white transition-colors">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Item Name - Restricted */}
          <div className="md:col-span-2">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase mb-2">
              <Package size={14} /> Article name 
            </label>
            <input 
              name="name" value={formData.name} onChange={handleChange} 
              disabled={isRestricted}
              className={`w-full p-3 rounded-xl border transition-all outline-none focus:ring-2 focus:ring-blue-500 ${
                isRestricted ? 'bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed' : 'bg-white border-slate-300'
              }`}
            />
          </div>

          {/* Quantity & Unit */}
          <div>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase mb-2">Volume/Count</label>
            <input type="number" name="quantity" value={formData.quantity} onChange={handleChange}
              className="w-full p-3 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>

          <div>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase mb-2">
              <Ruler size={14} /> Unit
            </label>
            <input name="unit" value={formData.unit} onChange={handleChange}
              className="w-full p-3 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>

          {/* Location */}
          <div className="md:col-span-2">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase mb-2">
              <MapPin size={14} /> Storage Location
            </label>
            <input name="location" value={formData.location} onChange={handleChange}
              className="w-full p-3 rounded-xl border border-slate-300 bg-white focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>

          {/* Threshold & Cycle - Restricted */}
          <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-100 space-y-4 md:col-span-2 grid grid-cols-2 gap-4">
             <div className="col-span-2 flex items-center gap-2 text-blue-800 font-bold text-sm">
                <AlertCircle size={16} /> Configuration for Admins {isRestricted && "(Nur Manager)"}
             </div>
             <div>
                <label className="block text-[10px] font-bold text-blue-600 uppercase mb-1">Threshold</label>
                <input type="number" name="threshold" value={formData.threshold} onChange={handleChange} disabled={isRestricted}
                  className="w-full p-2 rounded-lg border border-blue-200 bg-white disabled:bg-blue-50/50 outline-none" />
             </div>
             <div>
                <label className="block text-[10px] font-bold text-blue-600 uppercase mb-1">Check cycle (days)</label>
                <input type="number" name="check_cycle" value={formData.check_cycle} onChange={handleChange} disabled={isRestricted}
                  className="w-full p-2 rounded-lg border border-blue-200 bg-white disabled:bg-blue-50/50 outline-none" />
             </div>
          </div>

          {/* Action Buttons */}
          <div className="md:col-span-2 flex gap-4 mt-4">
            <button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-200">
              <Save size={20} /> Save
            </button>
            <button type="button" onClick={() => navigate('/inventory')} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 p-4 rounded-xl font-bold transition-all">
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};