
import React, { useState } from 'react';

interface ToolbarProps {
  onCommand: (command: string, value?: string) => void;
  onAiAction: (action: 'summarize' | 'improve') => void;
  onInsert: (type: 'image' | 'video' | 'shape' | 'table' | 'code', variant?: string) => void;
  onExport: (type: 'pdf' | 'word' | 'notebook') => void;
  onStyleChange: (style: 'fill' | 'border' | 'underline', value: string) => void;
  isAiLoading: boolean;
  isDarkMode: boolean;
  onToggleTheme: () => void;
  onTogglePpt: () => void;
}

const ColorfulIcon: React.FC<{ color: string; children?: React.ReactNode }> = ({ color, children }) => (
  <div style={{ color }} className="flex items-center justify-center transition-transform active:scale-90">
    {children}
  </div>
);

const PRESET_COLORS = [
  '#000000', '#475569', '#ef4444', '#f97316', '#f59e0b',
  '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#8b5cf6',
  '#d946ef', '#ec4899', '#94a3b8', '#ffffff'
];

const HIGHLIGHT_COLORS = [
  '#ffff00', '#00ff00', '#00ffff', '#ff00ff', '#ff0000',
  '#0000ff', '#ffffff', '#e2e8f0', '#fef08a', '#bbf7d0',
  '#fed7aa', '#fbcfe8', '#ddd6fe', '#000000'
];

const Toolbar: React.FC<ToolbarProps> = ({ 
  onCommand, onAiAction, onInsert, onExport, onStyleChange, isAiLoading, isDarkMode, onToggleTheme, onTogglePpt 
}) => {
  const [lastTextColor, setLastTextColor] = useState('#000000');
  const [lastHighlightColor, setLastHighlightColor] = useState('#ffff00');

  const menuData = [
    { label: 'File', items: [
      { label: 'New Scribble', shortcut: 'Ctrl+N', action: () => onCommand('new') },
      { label: 'Export Word', action: () => onExport('word') },
      { label: 'Export PDF', action: () => onExport('pdf') },
      { label: 'Save Draft', action: () => {} },
      { label: 'Exit', action: () => window.close() },
    ]},
    { label: 'Edit', items: [
      { label: 'Undo', shortcut: 'Ctrl+Z', action: () => onCommand('undo') },
      { label: 'Redo', shortcut: 'Ctrl+Y', action: () => onCommand('redo') },
      { label: 'Cut', shortcut: 'Ctrl+X', action: () => onCommand('cut') },
      { label: 'Copy', shortcut: 'Ctrl+C', action: () => onCommand('copy') },
      { label: 'Paste', shortcut: 'Ctrl+V', action: () => onCommand('paste') },
    ]},
    { label: 'View', items: [
      { label: 'Toggle Theme', action: onToggleTheme },
      { label: 'Presentation Mode', action: onTogglePpt },
      { label: 'Full Screen', action: () => document.documentElement.requestFullscreen() },
    ]},
    { label: 'Insert', items: [
      { label: 'Table', action: () => onInsert('table') },
      { label: 'Javascript Block', action: () => onInsert('code', 'javascript') },
      { label: 'Python Block', action: () => onInsert('code', 'python') },
      { label: 'SQL Block', action: () => onInsert('code', 'sql') },
      { label: 'HTML Block', action: () => onInsert('code', 'html') },
      { label: 'Rectangle Shape', action: () => onInsert('shape', 'rect') },
      { label: 'Circle Shape', action: () => onInsert('shape', 'circle') },
    ]},
    { label: 'Format', items: [
      { label: 'Bold', shortcut: 'Ctrl+B', action: () => onCommand('bold') },
      { label: 'Italic', shortcut: 'Ctrl+I', action: () => onCommand('italic') },
      { label: 'Underline', shortcut: 'Ctrl+U', action: () => onCommand('underline') },
      { label: 'Strikethrough', action: () => onCommand('strikeThrough') },
      { label: 'Superscript', action: () => onCommand('superscript') },
      { label: 'Subscript', action: () => onCommand('subscript') },
      { label: 'Clear All Formatting', action: () => onCommand('removeFormat') },
    ]},
    { label: 'Styles', items: [
      { label: 'Title', action: () => onCommand('formatBlock', 'H1') },
      { label: 'Heading 1', action: () => onCommand('formatBlock', 'H2') },
      { label: 'Heading 2', action: () => onCommand('formatBlock', 'H3') },
      { label: 'Paragraph', action: () => onCommand('formatBlock', 'P') },
      { label: 'Quote Block', action: () => onCommand('formatBlock', 'BLOCKQUOTE') },
    ]},
    { label: 'Table', items: [
      { label: 'Insert Table', action: () => onInsert('table') },
    ]},
    { label: 'Tools', items: [
      { label: 'AI Summarize', action: () => onAiAction('summarize') },
      { label: 'AI Polish', action: () => onAiAction('improve') },
      { label: 'Check Grammar', action: () => {} },
    ]},
    { label: 'Help', items: [
      { label: 'Keyboard Shortcuts', action: () => {} },
      { label: 'About Scribble', action: () => {} },
    ]}
  ];

  const underlineTypes = [
    { label: 'Normal', value: 'underline', color: '#6366f1' },
    { label: 'Dotted', value: 'ul-dotted', color: '#f59e0b' },
    { label: 'Dashed', value: 'ul-dashed', color: '#10b981' },
    { label: 'Bold Underline', value: 'ul-bold', color: '#ec4899' },
    { label: 'Ant Underline', value: 'ul-ant', color: '#3b82f6' },
    { label: 'Bold Dotted', value: 'ul-bold-dotted', color: '#8b5cf6' },
  ];

  return (
    <div className={`flex flex-col border-b sticky top-0 z-[100] shadow-sm select-none ${isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'}`}>
      
      {/* 1. TOP MENU BAR */}
      <div className={`flex items-center h-8 px-4 border-b text-[11px] font-semibold ${isDarkMode ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-100 text-slate-600'}`}>
        {menuData.map((menu, i) => (
          <div key={i} className="menu-item relative h-full">
            <button className="px-3 h-full hover:bg-indigo-600 hover:text-white transition-all">{menu.label}</button>
            <div className={`menu-dropdown ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white' : ''}`}>
              {menu.items.map((item, j) => (
                <button key={j} onClick={item.action} className={`dropdown-link w-full text-left ${isDarkMode ? 'hover:bg-slate-700' : ''}`}>
                  <span>{item.label}</span>
                  {item.shortcut && <span className="text-[9px] opacity-40 ml-4">{item.shortcut}</span>}
                </button>
              ))}
            </div>
          </div>
        ))}
        
        <div className="ml-auto flex items-center gap-4">
          <div className={`w-2 h-2 rounded-full ${isAiLoading ? 'bg-indigo-500 animate-ping' : 'bg-emerald-400'}`}></div>
          <span className="text-[9px] font-black uppercase tracking-widest">{isAiLoading ? 'AI Thinking' : 'Global Sync'}</span>
        </div>
      </div>

      {/* 2. FORMATTING RIBBON */}
      <div className={`flex flex-wrap items-center gap-1.5 p-3 px-6 overflow-x-auto no-scrollbar ${isDarkMode ? 'bg-slate-900' : 'bg-white'}`}>
        
        {/* Font Selection */}
        <select 
          onChange={(e) => onCommand('fontName', e.target.value)} 
          className={`text-[11px] font-bold border rounded px-3 py-1.5 outline-none transition-all ${isDarkMode ? 'bg-slate-800 border-slate-700 text-slate-200 focus:border-indigo-500' : 'bg-slate-50 border-slate-200 focus:border-indigo-400'}`}
        >
          <optgroup label="UI Fonts">
            <option value="Plus Jakarta Sans">Plus Jakarta</option>
            <option value="Playfair Display">Playfair</option>
            <option value="JetBrains Mono">JetBrains</option>
          </optgroup>
          <optgroup label="Tamil Scripts">
            <option value="Noto Sans Tamil">Noto Tamil</option>
          </optgroup>
          <optgroup label="Arabic & Quranic">
            <option value="Noto Sans Arabic">Modern Arabic</option>
            <option value="Amiri">Amiri (Quranic)</option>
            <option value="Scheherazade New">Scheherazade</option>
          </optgroup>
        </select>

        <div className={`h-8 w-px mx-1 ${isDarkMode ? 'bg-slate-700' : 'bg-slate-200'}`} />

        {/* Text Decoration Group */}
        <div className="flex gap-0.5">
          <button onClick={() => onCommand('bold')} className="ribbon-btn" title="Bold (Ctrl+B)">
            <ColorfulIcon color="#ef4444"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M15.6 11.8c1 .7 1.6 1.8 1.6 3.2 0 2.8-2.2 5-5 5H6V4h5.5c2.5 0 4.5 2 4.5 4.5 0 1.4-.6 2.5-1.4 3.3zM9.5 7.5v3h1.5c1.1 0 2-.9 2-2s-.9-2-2-2H9.5zm0 11.5v-3h2.5c1.1 0 2 .9 2 2s-.9 2-2 2H9.5z"/></svg></ColorfulIcon>
          </button>
          <button onClick={() => onCommand('italic')} className="ribbon-btn" title="Italic (Ctrl+I)">
            <ColorfulIcon color="#3b82f6"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg></ColorfulIcon>
          </button>
          
          <div className="relative group">
            <button className="ribbon-btn" title="Underline Options">
              <ColorfulIcon color="#10b981"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M6 3v7a6 6 0 0 0 6 6 6 6 0 0 0 6-6V3"/><line x1="4" y1="21" x2="20" y2="21"/></svg></ColorfulIcon>
            </button>
            <div className={`absolute top-full left-0 bg-white shadow-2xl rounded-lg p-2 flex flex-col gap-1 min-w-[150px] opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all transform scale-95 group-hover:scale-100 z-[100] ${isDarkMode ? 'bg-slate-800 border border-slate-700' : 'border'}`}>
              {underlineTypes.map(ut => (
                <button key={ut.value} onClick={() => onStyleChange('underline', ut.value)} className="text-[10px] font-bold px-3 py-2 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-left flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ background: ut.color }} />
                  {ut.label}
                </button>
              ))}
            </div>
          </div>

          <button onClick={() => onCommand('strikeThrough')} className="ribbon-btn" title="Strikethrough">
            <ColorfulIcon color="#f43f5e"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M5 12h14"/><path d="M16 5c-1-1-2.5-1.5-4-1.5S9 4 8 5M8 19c1 1 2.5 1.5 4 1.5s3-.5 4-1.5"/></svg></ColorfulIcon>
          </button>
          <button onClick={() => onCommand('superscript')} className="ribbon-btn" title="Superscript">
            <ColorfulIcon color="#8b5cf6"><span className="font-bold text-xs">x²</span></ColorfulIcon>
          </button>
          <button onClick={() => onCommand('subscript')} className="ribbon-btn" title="Subscript">
            <ColorfulIcon color="#8b5cf6"><span className="font-bold text-xs">x₂</span></ColorfulIcon>
          </button>
        </div>

        <div className={`h-8 w-px mx-1 ${isDarkMode ? 'bg-slate-700' : 'bg-slate-200'}`} />

        {/* Improved Color Controls with Dropdown Palette */}
        <div className="flex items-center gap-1.5">
          <div className="relative group flex flex-col items-center">
            <div className="flex border rounded overflow-hidden">
                <button 
                  onClick={() => onCommand('foreColor', lastTextColor)}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 border-r"
                  title="Apply Last Text Color"
                >
                  <ColorfulIcon color={lastTextColor}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M11 2L5.5 16h2.25l1.12-3h6.25l1.12 3h2.25L13 2h-2zm-1.38 9L12 3.25 14.38 11H9.62z"/><path d="M2 20h20v4H2z"/></svg></ColorfulIcon>
                </button>
                <button className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-[8px]">▼</button>
            </div>
            <div className={`color-palette-dropdown ${isDarkMode ? 'bg-slate-800 border-slate-700' : ''}`}>
              {PRESET_COLORS.map(c => (
                <div 
                  key={c} 
                  className="color-swatch" 
                  style={{ backgroundColor: c }} 
                  onClick={() => { onCommand('foreColor', c); setLastTextColor(c); }}
                />
              ))}
            </div>
            <span className="text-[7px] font-black mt-0.5 uppercase text-slate-400">Color</span>
          </div>

          <div className="relative group flex flex-col items-center">
            <div className="flex border rounded overflow-hidden">
                <button 
                  onClick={() => onCommand('backColor', lastHighlightColor)}
                  className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 border-r"
                  title="Apply Last Highlight Color"
                >
                  <ColorfulIcon color={lastHighlightColor}><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M16.24 3.56L21.19 8.51C21.97 9.29 21.97 10.55 21.19 11.33L13.23 19.29C12.45 20.07 11.19 20.07 10.41 19.29L5.46 14.34C4.68 13.56 4.68 12.3 5.46 11.52L13.42 3.56C14.2 2.78 15.46 2.78 16.24 3.56ZM19.78 10L14.83 5.05L6.87 13L11.82 17.95L19.78 10ZM2 21H22V23H2V21Z"/></svg></ColorfulIcon>
                </button>
                <button className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 text-[8px]">▼</button>
            </div>
            <div className={`color-palette-dropdown ${isDarkMode ? 'bg-slate-800 border-slate-700' : ''}`}>
              {HIGHLIGHT_COLORS.map(c => (
                <div 
                  key={c} 
                  className="color-swatch" 
                  style={{ backgroundColor: c }} 
                  onClick={() => { onCommand('backColor', c); setLastHighlightColor(c); }}
                />
              ))}
            </div>
            <span className="text-[7px] font-black mt-0.5 uppercase text-slate-400">High</span>
          </div>
        </div>

        <div className={`h-8 w-px mx-1 ${isDarkMode ? 'bg-slate-700' : 'bg-slate-200'}`} />

        {/* Alignment Group */}
        <div className="flex gap-0.5">
          <button onClick={() => onCommand('justifyLeft')} className="ribbon-btn" title="Align Left (Ctrl+L)">
            <ColorfulIcon color="#6366f1"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="21" y1="6" x2="3" y2="6"/><line x1="15" y1="12" x2="3" y2="12"/><line x1="17" y1="18" x2="3" y2="18"/></svg></ColorfulIcon>
          </button>
          <button onClick={() => onCommand('justifyCenter')} className="ribbon-btn" title="Align Center">
            <ColorfulIcon color="#6366f1"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="6"/><line x1="21" y1="12" x2="3" y2="12"/><line x1="18" y1="18" x2="6" y2="18"/></svg></ColorfulIcon>
          </button>
          <button onClick={() => onCommand('justifyRight')} className="ribbon-btn" title="Align Right (Ctrl+R)">
            <ColorfulIcon color="#6366f1"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="12" x2="9" y2="12"/><line x1="21" y1="18" x2="7" y2="18"/></svg></ColorfulIcon>
          </button>
          <button onClick={() => onCommand('justifyFull')} className="ribbon-btn" title="Justify (Ctrl+J)">
            <ColorfulIcon color="#6366f1"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="21" y1="6" x2="3" y2="6"/><line x1="21" y1="12" x2="3" y2="12"/><line x1="21" y1="18" x2="3" y2="18"/></svg></ColorfulIcon>
          </button>
        </div>

        <div className={`h-8 w-px mx-1 ${isDarkMode ? 'bg-slate-700' : 'bg-slate-200'}`} />

        {/* List & Indent Group */}
        <div className="flex gap-0.5">
          <button onClick={() => onCommand('insertUnorderedList')} className="ribbon-btn" title="Bullets (Shift+F12)">
            <ColorfulIcon color="#f59e0b"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg></ColorfulIcon>
          </button>
          <button onClick={() => onCommand('insertOrderedList')} className="ribbon-btn" title="Numbered List (F12)">
            <ColorfulIcon color="#f59e0b"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="10" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="10" y1="18" x2="21" y2="18"/><path d="M4 6h1v4"/><path d="M4 10h2"/><path d="M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/></svg></ColorfulIcon>
          </button>
          <button onClick={() => onCommand('outdent')} className="ribbon-btn" title="Decrease Indent">
            <ColorfulIcon color="#14b8a6"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="7 8 3 12 7 16"/><line x1="21" y1="12" x2="3" y2="12"/><line x1="21" y1="6" x2="11" y2="6"/><line x1="21" y1="18" x2="11" y2="18"/></svg></ColorfulIcon>
          </button>
          <button onClick={() => onCommand('indent')} className="ribbon-btn" title="Increase Indent">
            <ColorfulIcon color="#14b8a6"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="17 8 21 12 17 16"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="13" y2="6"/><line x1="3" y1="18" x2="13" y2="18"/></svg></ColorfulIcon>
          </button>
        </div>

        <div className={`h-8 w-px mx-1 ${isDarkMode ? 'bg-slate-700' : 'bg-slate-200'}`} />

        {/* Code Block Quick Insert with Language Selection */}
        <div className="relative group">
           <button className="ribbon-btn" title="Insert Code Block">
             <ColorfulIcon color="#6366f1"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg></ColorfulIcon>
           </button>
           <div className={`absolute top-full left-0 bg-white shadow-2xl rounded-lg p-2 flex flex-col gap-1 min-w-[140px] opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all z-[100] ${isDarkMode ? 'bg-slate-800 border border-slate-700' : 'border'}`}>
             {['javascript', 'python', 'sql', 'html', 'css'].map(lang => (
               <button key={lang} onClick={() => onInsert('code', lang)} className="text-[10px] font-bold px-3 py-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-left capitalize">
                 {lang}
               </button>
             ))}
           </div>
        </div>

        <button onClick={() => onInsert('table')} className="ribbon-btn" title="Insert Table">
           <ColorfulIcon color="#f43f5e"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg></ColorfulIcon>
        </button>

        <div className="ml-auto flex gap-2">
          <button onClick={() => onAiAction('improve')} className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl text-[10px] font-bold uppercase tracking-widest shadow-xl shadow-indigo-200 dark:shadow-none hover:scale-105 active:scale-95 transition-all">AI Polish ✨</button>
        </div>
      </div>
    </div>
  );
};

export default Toolbar;
