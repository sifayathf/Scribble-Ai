
import React from 'react';

interface ToolbarProps {
  onCommand: (command: string, value?: string) => void;
  onAiAction: (action: 'summarize' | 'improve') => void;
  onInsert: (type: 'image' | 'video' | 'shape' | 'table' | 'code', variant?: string) => void;
  onExport: (type: 'pdf' | 'word' | 'notebook') => void;
  onStyleChange: (style: 'fill' | 'border', value: string) => void;
  isAiLoading: boolean;
  isPptMode: boolean;
  onTogglePpt: () => void;
}

const Toolbar: React.FC<ToolbarProps> = ({ 
  onCommand, onAiAction, onInsert, onExport, onStyleChange, isAiLoading, isPptMode, onTogglePpt 
}) => {
  return (
    <div className="flex flex-col border-b border-slate-100 bg-white sticky top-0 z-50 shadow-sm">
      {/* Dynamic Action Center */}
      <div className="flex items-center gap-3 p-3 px-6 bg-slate-50/50 backdrop-blur-md">
        <div className="flex items-center gap-2 pr-4 border-r border-slate-200">
          <button onClick={() => onAiAction('summarize')} disabled={isAiLoading} className="text-xs font-bold px-4 py-1.5 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100 disabled:opacity-50">
            {isAiLoading ? 'AI Thinking...' : '✨ Summarize'}
          </button>
          <button onClick={() => onAiAction('improve')} disabled={isAiLoading} className="text-xs font-bold px-4 py-1.5 bg-white border border-slate-200 rounded-full hover:bg-slate-50 transition-all">
            🪄 Polish
          </button>
        </div>

        <div className="flex items-center gap-1.5 pr-4 border-r border-slate-200">
          <button onClick={() => onInsert('shape', 'rect')} className="p-2 hover:bg-slate-100 rounded-lg text-sm" title="Rectangle">⏹️</button>
          <button onClick={() => onInsert('shape', 'circle')} className="p-2 hover:bg-slate-100 rounded-lg text-sm" title="Circle">⏺️</button>
          <button onClick={() => onInsert('shape', 'diamond')} className="p-2 hover:bg-slate-100 rounded-lg text-sm" title="Decision Diamond">🔷</button>
          <button onClick={() => onInsert('shape', 'parallelogram')} className="p-2 hover:bg-slate-100 rounded-lg text-sm" title="Data Flow">▱</button>
        </div>

        <div className="flex items-center gap-4 px-2">
           <div className="flex items-center gap-2">
             <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Fill</span>
             <input type="color" defaultValue="#6366f1" onChange={(e) => onStyleChange('fill', e.target.value)} className="w-5 h-5 rounded-full cursor-pointer overflow-hidden border-none p-0 bg-transparent" />
           </div>
           <div className="flex items-center gap-2">
             <span className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Border</span>
             <input type="color" defaultValue="#000000" onChange={(e) => onStyleChange('border', e.target.value)} className="w-5 h-5 rounded-full cursor-pointer overflow-hidden border-none p-0 bg-transparent" />
           </div>
        </div>

        <div className="ml-auto flex items-center gap-3">
          <button onClick={onTogglePpt} className={`text-xs font-bold px-4 py-1.5 rounded-full transition-all border ${isPptMode ? 'bg-orange-500 border-orange-600 text-white' : 'bg-white text-slate-600 border-slate-200'}`}>
            {isPptMode ? '⏹️ Stop' : '📽️ Present'}
          </button>
          <button onClick={() => onExport('word')} className="text-xs font-bold text-slate-500 hover:text-indigo-600 transition-colors">Word</button>
          <button onClick={() => onExport('notebook')} className="px-5 py-1.5 bg-slate-900 text-white rounded-full text-xs font-bold shadow-xl shadow-slate-200">Package</button>
        </div>
      </div>

      {/* Ribbon Bar */}
      <div className="flex items-center gap-2 p-1.5 px-6 overflow-x-auto no-scrollbar border-t border-slate-50">
        <select onChange={(e) => onCommand('fontName', e.target.value)} className="text-[11px] font-bold border-none bg-transparent hover:bg-slate-100 rounded px-2 py-1 outline-none">
          <option value="Plus Jakarta Sans">Plus Jakarta</option>
          <option value="Playfair Display">Playfair</option>
          <option value="JetBrains Mono">JetBrains</option>
          <option value="Arial">System</option>
        </select>
        <div className="h-4 w-px bg-slate-200 mx-1" />
        <button onClick={() => onCommand('bold')} className="w-8 h-8 flex items-center justify-center hover:bg-slate-100 rounded-lg font-bold text-xs">B</button>
        <button onClick={() => onCommand('italic')} className="w-8 h-8 flex items-center justify-center hover:bg-slate-100 rounded-lg italic text-xs">I</button>
        <button onClick={() => onCommand('underline')} className="w-8 h-8 flex items-center justify-center hover:bg-slate-100 rounded-lg underline text-xs">U</button>
        <div className="h-4 w-px bg-slate-200 mx-1" />
        <button onClick={() => onInsert('table')} className="text-xs font-bold px-3 py-1 hover:bg-slate-100 rounded-lg">Table</button>
        <button onClick={() => onInsert('code')} className="text-xs font-bold px-3 py-1 hover:bg-slate-100 rounded-lg">Code</button>
        <div className="h-4 w-px bg-slate-200 mx-1" />
        <button onClick={() => onCommand('justifyLeft')} className="p-1.5 hover:bg-slate-100 rounded-lg"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M4 6h16M4 12h10M4 18h16"/></svg></button>
        <button onClick={() => onCommand('justifyCenter')} className="p-1.5 hover:bg-slate-100 rounded-lg"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M4 6h16M7 12h10M4 18h16"/></svg></button>
        <button onClick={() => onCommand('justifyRight')} className="p-1.5 hover:bg-slate-100 rounded-lg"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M4 6h16M10 12h10M4 18h16"/></svg></button>
      </div>
    </div>
  );
};

export default Toolbar;
