import React, { useState, useEffect, useRef } from 'react';
import { Pencil, Trash2, X, Check } from 'lucide-react';

// CSRF Utility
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

export default function LabChat() {
    const [notes, setNotes] = useState([]);
    const [editingId, setEditingId] = useState(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [text, setText] = useState(() => {
       const savedDraft = localStorage.getItem('labChatDraft');
       return savedDraft || '';
   });
    const inputRef = useRef(null);
    const messagesEndRef = useRef(null); // Added this for auto-scroll
    const scrollContainerRef = useRef(null);
    
    const scrollToBottom = () => {
        if (scrollContainerRef.current) {
            // Manually set the scroll position to the very bottom
            scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
        }
    };

    const fetchNotes = async () => {
        try {
            const res = await fetch('/chat/api/lab-notes/');
            const data = await res.json();
            setNotes(data);
        } catch (err) { console.error("Failed to load notes", err); }
    };

    useEffect(() => {
        fetchNotes();
        const interval = setInterval(fetchNotes, 30000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
       localStorage.setItem('labChatDraft', text);
   }, [text]);
   
    useEffect(() => {
        scrollToBottom();
    }, [notes]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!text.trim()) return;

        const isEditing = editingId !== null;
        const url = isEditing ? `/chat/api/lab-notes/${editingId}/` : '/chat/api/lab-notes/';
        const method = isEditing ? 'PUT' : 'POST';

        const res = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken'),
            },
            body: JSON.stringify({ content: text }),
        });

        if (res.ok) {
            setText('');
            setEditingId(null);
            fetchNotes();
        }
    };

    const deleteNote = async (id) => {
        await fetch(`/chat/api/lab-notes/${id}/`, {
            method: 'DELETE',
            headers: { 'X-CSRFToken': getCookie('csrftoken') },
        });
        setConfirmDeleteId(null);
        fetchNotes();
    };

    const formatTimeAgo = (dateString) => {
        const diff = Math.floor((new Date() - new Date(dateString)) / 1000);
        if (diff < 60) return 'now';
        if (diff < 3600) return `${Math.floor(diff / 60)}m`;
        if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
        return new Date(dateString).toLocaleDateString("de-DE");
    };
    

    return (
        <div className="flex flex-col h-full bg-slate-200/30" >
            
            {/* MESSAGES LIST */}
            <div  ref={scrollContainerRef} className="flex-grow overflow-y-auto p-4 space-y-4">
                {notes.slice().reverse().map(note => ( // Reverse if your API sends newest first
                    <div 
                        key={note.id} 
                        className={`group relative p-4 rounded-2xl border transition-all duration-200 
                            ${note.is_owner 
                            ? "bg-blue-100 border-sky-100 ml-8" 
                            : "bg-slate-200 border-slate-100 mr-8" 
                        }`}
                    >
                        
                        {note.is_owner && (
                            <div className="absolute -top-3 right-4 z-10">
                                {confirmDeleteId === note.id ? (
                                    <div className="flex items-center gap-1 bg-white border border-red-200 shadow-lg rounded-full px-2 py-1  animate-in fade-in  duration-200">
                                        <span className="text-[9px] font-black text-red-500 px-1 uppercase">Delete?</span>
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); deleteNote(note.id); }} 
                                            className="p-1 hover:bg-red-50 text-red-600 rounded-full transition-colors"
                                        >
                                            <Check size={14} strokeWidth={3} />
                                        </button>
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); setConfirmDeleteId(null); }} 
                                            className="p-1 hover:bg-slate-50 text-slate-400 rounded-full transition-colors"
                                        >
                                            <X size={14} strokeWidth={3} />
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-1 bg-white border border-slate-200 shadow-sm rounded-full px-1 py-0.5 h-7  opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-1 group-hover:translate-y-0">
                                        <button 
                                            onClick={() => { setEditingId(note.id); setText(note.content); inputRef.current.focus(); }}
                                            className="p-0.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-full transition-colors"
                                        >
                                            <Pencil size={12} />
                                        </button>
                                        <div className="w-[1px] h-3 bg-slate-100 mx-0.5"></div>
                                        <button 
                                            onClick={() => setConfirmDeleteId(note.id)}
                                            className="p-0.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* HEADER */}
                        <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                                <span className="text-[11px] font-bold text-slate-900 tracking-tight">
                                    {note.display_name}
                                </span>
                                <div className="w-1 h-1 rounded-full bg-slate-300"></div>
                                <span className="text-[10px] text-slate-400 font-medium">
                                    {formatTimeAgo(note.created_at)}
                                </span>
                            </div>
                        </div>

                        {/* CONTENT */}
                        <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-wrap break-words">
                            {note.content}
                        </p>
                    </div>
                ))}
                
                {/* AUTO-SCROLL ANCHOR */}
                <div ref={messagesEndRef} />
            </div>

            {/* INPUT AREA */}
            <form onSubmit={handleSubmit} className="p-4 bg-white border-t border-slate-100">
                <div className="flex flex-col gap-2">
                    <textarea
                        ref={inputRef}
                        value={text}
                        onChange={(e) => {
                            setText(e.target.value);
                            e.target.style.height = 'auto';
                            e.target.style.height = e.target.scrollHeight + 'px';
                        }}
                        placeholder={editingId ? "Correcting your note..." : "Drop a reminder..."}
                        className="w-full text-sm p-3 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-sky-500/20 resize-none outline-none min-h-[44px] max-h-[120px] transition-all"
                        rows="1"
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSubmit(e);
                            }
                        }}
                    />
                    
                    <div className="flex items-center justify-between">
                        {editingId ? (
                            <button 
                                type="button" 
                                onClick={() => { setEditingId(null); setText(''); }}
                                className="text-[10px] font-bold text-slate-400 hover:text-slate-600 uppercase tracking-wider"
                            >
                                Cancel Edit
                            </button>
                        ) : (
                            <span className="text-[10px] text-slate-400 italic">
                                Shift+Enter for new line
                            </span>
                        )}
                        
                        <button 
                            type="submit" 
                            disabled={!text.trim()}
                            className="bg-slate-900 text-white px-5 py-2 rounded-xl text-xs font-bold hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg active:scale-95"
                        >
                            {editingId ? 'Update Note' : 'Post'}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
}