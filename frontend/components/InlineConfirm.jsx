import { Check, X } from "lucide-react";

export default function InlineConfirm({
    label = "Delete?",
    onConfirm,
    onCancel,
    danger = true,
}) {
    return (
        <div
            className={`
                flex items-center gap-1 px-2 py-1 rounded-full
                border shadow-lg text-[9px] uppercase font-black
                animate-in fade-in duration-150
                ${danger
                    ? "bg-white border-red-200 text-red-500"
                    : "bg-white border-slate-200 text-slate-600"}
            `}
        >
            <span className="px-1">{label}</span>

            <button
                onClick={(e) => { e.stopPropagation(); onConfirm(); }}
                className={`p-1 rounded-full transition-colors
                    ${danger ? "hover:bg-red-50 text-red-600" : "hover:bg-slate-50"}
                `}
            >
                <Check size={14} strokeWidth={3} />
            </button>

            <button
                onClick={(e) => { e.stopPropagation(); onCancel(); }}
                className="p-1 hover:bg-slate-50 text-slate-400 rounded-full transition-colors"
            >
                <X size={14} strokeWidth={3} />
            </button>
        </div>
    );
}
