import React, { useState, useEffect, useRef } from 'react';
import { Pencil, Trash2, X, Check, Send, MessageSquare, Loader2} from 'lucide-react';
import { useSuspenseQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';

const fetchLabNotes = async () => {
    const { data } = await axios.get('/chat/api/lab-notes/');
    return data; 
};

export default function LabChat() {
    const queryClient = useQueryClient();
    const scrollContainerRef = useRef(null);
    const inputRef = useRef(null);
    const messagesEndRef = useRef(null);
     

    // 1. STATE
    const [editingId, setEditingId] = useState(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [text, setText] = useState(() => localStorage.getItem('labChatDraft') || '');

    // 2. DATA FETCHING (Auto-refetches every 30s)
    const { data: notes } = useSuspenseQuery({
        queryKey: ['labNotes'],
        queryFn: fetchLabNotes,
        refetchInterval: 30000,
    });

    // 3. MUTATIONS (Post/Update/Delete)
    const noteMutation = useMutation({
        mutationFn: async ({ id, content }) => {
            const url = id ? `/chat/api/lab-notes/${id}/` : '/chat/api/lab-notes/';
            const method = id ? 'put' : 'post';
            return axios[method](url, { content });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['labNotes'] });
            setText('');
            setEditingId(null);
            localStorage.removeItem('labChatDraft');
        }
    });
    const weeklyNoteCount = useMemo(() => {
        const cutoff = new Date();
        cutoff.setDate(cutoff.getDate() - 7);
        return notes.filter(n => new Date(n.created_at) > cutoff).length;
        }, [notes]);

    const deleteMutation = useMutation({
        mutationFn: (id) => axios.delete(`/chat/api/lab-notes/${id}/`),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['labNotes'] });
            setConfirmDeleteId(null);
        }
    });

    // 4. EFFECTS & HELPERS
    useEffect(() => {
        localStorage.setItem('labChatDraft', text);
    }, [text]);

    useEffect(() => {
    
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, [notes])

    const handleEdit = (note) => {
        setEditingId(note.id);
        setText(note.content);
        inputRef.current?.focus();
    };

    const formatTimeAgo = (dateString) => {
        const diff = Math.floor((new Date() - new Date(dateString)) / 1000);
        if (diff < 60) return 'now';
        if (diff < 3600) return `${Math.floor(diff / 60)}m`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
        return new Date(dateString).toLocaleDateString("de-DE");
    };

    return (
        <div className="flex flex-col h-full bg-gradient-to-t from-slate-100 to-blue-200 rounded-3xl border border-slate-200 shadow-inner overflow-hidden">
            
            {/* HEADER */}
            <div className="p-4 bg-white border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2 font-black text-slate-800 uppercase text-xs tracking-widest">
                    <MessageSquare size={16} className="text-blue-600" />
                    Lab Chat / Notes
                </div>
                <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded-full">
                    {weeklyNoteCount} new  {weeklyNoteCount === 1 ? 'Message' : 'Messages'} (last 7 days)
                </span>
            </div>

            {/* MESSAGES LIST */}
            <div ref={scrollContainerRef} className="flex-grow overflow-y-auto p-4 space-y-6 scroll-smooth">
                {notes.map(note => (
                    <div 
                        key={note.id} 
                        className={`group relative max-w-[85%] p-4 rounded-3xl transition-all duration-300 shadow-sm
                            ${note.is_owner 
                                ? "bg-blue-600 text-white ml-auto rounded-tr-none shadow-blue-100" 
                                : "bg-white text-slate-800 mr-auto rounded-tl-none border border-slate-100" 
                            }`}
                    >
                        {/* OWNER ACTIONS */}
                        {note.is_owner && (
                            <div className="absolute -top-3 right-0 flex items-center gap-1">
                                {confirmDeleteId === note.id ? (
                                    <div className="flex bg-white border border-rose-100 shadow-xl rounded-full px-2 py-1 animate-in zoom-in-90">
                                        <button onClick={() => deleteMutation.mutate(note.id)} className="p-1 text-rose-600 hover:bg-rose-50 rounded-full"><Check size={14} /></button>
                                        <button onClick={() => setConfirmDeleteId(null)} className="p-1 text-slate-400 hover:bg-slate-50 rounded-full"><X size={14} /></button>
                                    </div>
                                ) : (
                                    <div className="flex bg-white border border-slate-100 shadow-md rounded-full px-1 py-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button onClick={() => handleEdit(note)} className="p-1 text-slate-400 hover:text-blue-600"><Pencil size={12} /></button>
                                        <button onClick={() => setConfirmDeleteId(note.id)} className="p-1 text-slate-400 hover:text-rose-500"><Trash2 size={12} /></button>
                                    </div>
                                )}
                            </div>
                        )}

                        <div className={`flex items-center gap-2 mb-1 text-[10px] font-black uppercase tracking-tight ${note.is_owner ? "text-blue-100" : "text-slate-400"}`}>
                            {note.display_name} • {formatTimeAgo(note.created_at)}
                        </div>

                        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                            {note.content}
                        </p>
                    </div>
                ))}
                <div ref={messagesEndRef} className="h-px w-px" />
            </div>

            {/* INPUT AREA */}
            <form 
                onSubmit={(e) => { e.preventDefault(); noteMutation.mutate({ id: editingId, content: text }); }} 
                className="p-4 bg-white border-t border-slate-100"
            >
                <div className="relative flex flex-col gap-2">
                    {editingId && (
                        <div className="flex items-center justify-between px-2 text-[10px] font-bold text-blue-500 uppercase">
                            Editing Note...
                            <button onClick={() => {setEditingId(null); setText('');}} className="hover:underline">Cancel</button>
                        </div>
                    )}
                    
                    <textarea
                        ref={inputRef}
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Type a message..."
                        className="w-full text-sm p-4 bg-slate-50 border border-slate-100 rounded-2xl focus:ring-2 focus:ring-blue-500/20 resize-none outline-none min-h-[56px] transition-all"
                        rows="2"
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                if (text.trim()) noteMutation.mutate({ id: editingId, content: text });
                            }
                        }}
                    />
                    
                    <button 
                        type="submit" 
                        disabled={!text.trim() || noteMutation.isPending}
                        className="absolute bottom-2 right-2 bg-blue-600 text-white p-2.5 rounded-xl hover:bg-blue-700 disabled:opacity-30 transition-all shadow-lg active:scale-90"
                    >
                        {noteMutation.isPending ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
                    </button>
                </div>
            </form>
        </div>
    );
}