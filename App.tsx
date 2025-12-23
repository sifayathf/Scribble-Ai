
import React, { useState, useEffect, useRef } from 'react';
import { Notebook, Page } from './types';
import { COLORS, ICONS } from './constants';
import Toolbar from './components/Toolbar';
import { summarizeNote, improveWriting } from './services/geminiService';

declare const mammoth: any;
declare const hljs: any;

const App: React.FC = () => {
  const [notebooks, setNotebooks] = useState<Notebook[]>([]);
  const [pages, setPages] = useState<Page[]>([]);
  const [selectedNotebookId, setSelectedNotebookId] = useState<string | null>(null);
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isPptMode, setIsPptMode] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const editorRef = useRef<HTMLDivElement>(null);

  // Persistence Initial Load
  useEffect(() => {
    const savedNb = localStorage.getItem('scribble_v3_notebooks');
    const savedPg = localStorage.getItem('scribble_v3_pages');
    if (savedNb) setNotebooks(JSON.parse(savedNb));
    if (savedPg) setPages(JSON.parse(savedPg));
  }, []);

  // Autosave Logic (Debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (notebooks.length > 0 || pages.length > 0) {
        setIsSaving(true);
        localStorage.setItem('scribble_v3_notebooks', JSON.stringify(notebooks));
        localStorage.setItem('scribble_v3_pages', JSON.stringify(pages));
        setTimeout(() => setIsSaving(false), 600);
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [notebooks, pages]);

  const allFilteredPages = pages.filter(p => 
    p.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const currentPages = selectedNotebookId 
    ? allFilteredPages.filter(p => p.notebookId === selectedNotebookId)
    : allFilteredPages;

  const activePage = pages.find(p => p.id === selectedPageId);

  const handleEditorChange = () => {
    if (editorRef.current && selectedPageId) {
      const newContent = editorRef.current.innerHTML;
      setPages(prev => prev.map(p => 
        p.id === selectedPageId ? { ...p, content: newContent, updatedAt: Date.now() } : p
      ));
    }
  };

  const execCommand = (command: string, value?: string) => {
    document.execCommand(command, false, value);
    handleEditorChange();
  };

  const insertElement = (type: string, variant?: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();

    switch(type) {
      case 'shape':
        const shapeId = `shape-${crypto.randomUUID()}`;
        const color = '#6366f1';
        const shapeHtml = `
          <div id="${shapeId}" class="scribble-shape shape-${variant || 'rect'} shape-shading" style="background-color: ${color}; border: 2px solid #000; left: 150px; top: 150px;" contenteditable="false">
            <div class="resize-handle rh-nw"></div><div class="resize-handle rh-ne"></div>
            <div class="resize-handle rh-sw"></div><div class="resize-handle rh-se"></div>
            <div class="scribble-shape-content" contenteditable="true" placeholder="Double click to edit...">Concept</div>
          </div>
        `;
        document.execCommand('insertHTML', false, shapeHtml);
        break;
      case 'arrow':
        const arrowId = `arrow-${crypto.randomUUID()}`;
        const arrowHtml = `
          <div id="${arrowId}" class="scribble-arrow" style="width: 100px; left: 200px; top: 200px; transform: rotate(0deg);" contenteditable="false"></div>
        `;
        document.execCommand('insertHTML', false, arrowHtml);
        break;
      case 'table':
        const tableHtml = '<table class="scribble-table" style="width:100%; border-collapse: collapse; border: 1px solid #eee; margin: 20px 0;"><tbody><tr><td>Cell</td><td>Cell</td></tr><tr><td>Cell</td><td>Cell</td></tr></tbody></table><br/>';
        document.execCommand('insertHTML', false, tableHtml);
        break;
      case 'code':
        const lang = prompt('Language:', 'javascript') || 'javascript';
        const codeBlock = `
          <div class="code-block-container" contenteditable="false">
            <div class="code-header">
              <div class="dot dot-r"></div><div class="dot dot-y"></div><div class="dot dot-g"></div>
              <span class="text-[10px] text-slate-500 font-bold ml-2 tracking-widest">${lang.toUpperCase()}</span>
            </div>
            <pre><code class="language-${lang}" contenteditable="true">// Enter your ${lang} code here</code></pre>
          </div><br/>
        `;
        document.execCommand('insertHTML', false, codeBlock);
        if (typeof hljs !== 'undefined') {
          setTimeout(() => hljs.highlightAll(), 150);
        }
        break;
    }
    handleEditorChange();
  };

  const handleStyleChange = (style: 'fill' | 'border' | 'shading', value: string) => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return;
    
    let target = selection.getRangeAt(0).commonAncestorContainer as HTMLElement;
    if (target.nodeType === 3) target = target.parentElement as HTMLElement;
    
    while (target && !target.classList?.contains('scribble-shape') && target.tagName !== 'TD' && target !== editorRef.current) {
      target = target.parentElement as HTMLElement;
    }

    if (target && target !== editorRef.current) {
      if (style === 'fill') target.style.backgroundColor = value;
      else if (style === 'border') target.style.borderColor = value;
      else if (style === 'shading') target.classList.toggle('shape-shading');
      handleEditorChange();
    }
  };

  const handleFileDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const files = Array.from(e.dataTransfer.files) as File[];
    
    for (const file of files) {
      const ext = file.name.split('.').pop()?.toLowerCase();
      let content = '';
      let title = file.name;

      // Handle Code Files
      if (['py', 'js', 'ts', 'html', 'css', 'json', 'txt'].includes(ext!)) {
        const text = await file.text();
        content = `<div class="code-block-container" contenteditable="false">
            <div class="code-header">
              <div class="dot dot-r"></div><div class="dot dot-y"></div><div class="dot dot-g"></div>
              <span class="text-[10px] text-slate-500 font-bold ml-2">${ext?.toUpperCase()} SOURCE</span>
            </div>
            <pre><code class="language-${ext === 'py' ? 'python' : ext}" contenteditable="true">${text}</code></pre>
          </div>`;
      } 
      // Handle Word Files
      else if (ext === 'docx' || ext === 'doc') {
        const arrayBuffer = await file.arrayBuffer();
        try {
          const result = await mammoth.convertToHtml({ arrayBuffer });
          content = `<div class="word-import-container p-12 bg-white border border-slate-100 shadow-sm rounded-2xl my-8">${result.value}</div>`;
        } catch(err) {
          content = `<div class="p-8 bg-red-50 text-red-500 rounded-xl">Error parsing Word document.</div>`;
        }
      } 
      // Fallback
      else {
        content = `<div class="bg-slate-50 p-12 rounded-[2rem] border border-dashed border-slate-200 text-center my-8">
            <div class="text-5xl mb-4">📎</div>
            <p class="text-lg font-bold text-slate-700">${file.name}</p>
            <p class="text-xs text-slate-400 mt-1 uppercase tracking-widest font-black">${ext || 'FILE'} ATTACHED</p>
          </div>`;
      }

      const newId = crypto.randomUUID();
      const newPage: Page = {
        id: newId,
        notebookId: selectedNotebookId || 'inbox',
        title: title,
        content: content,
        updatedAt: Date.now()
      };
      setPages(prev => [newPage, ...prev]);
      setSelectedPageId(newId);
    }
  };

  const handleExport = (type: 'pdf' | 'word' | 'notebook') => {
    if (!activePage) return;
    if (type === 'pdf') window.print();
    else {
      const content = activePage.content;
      const blob = new Blob([content], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${activePage.title || 'untitled'}.${type === 'word' ? 'doc' : 'json'}`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  // Interactivity Logic: Drag, Resize, Arrows
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const shape = target.closest('.scribble-shape') as HTMLElement;
      const arrow = target.closest('.scribble-arrow') as HTMLElement;
      
      if (!shape && !arrow) return;

      const handle = target.closest('.resize-handle');
      const startX = e.clientX;
      const startY = e.clientY;
      const startW = shape ? shape.offsetWidth : 0;
      const startH = shape ? shape.offsetHeight : 0;
      const startL = shape ? shape.offsetLeft : (arrow ? arrow.offsetLeft : 0);
      const startT = shape ? shape.offsetTop : (arrow ? arrow.offsetTop : 0);
      const startArrowW = arrow ? arrow.offsetWidth : 0;

      const onPointerMove = (moveEvent: MouseEvent) => {
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;

        if (shape) {
          if (handle) {
            if (handle.classList.contains('rh-se')) {
              shape.style.width = `${Math.max(50, startW + dx)}px`;
              shape.style.height = `${Math.max(50, startH + dy)}px`;
            } else if (handle.classList.contains('rh-sw')) {
              shape.style.width = `${Math.max(50, startW - dx)}px`;
              shape.style.height = `${Math.max(50, startH + dy)}px`;
              shape.style.left = `${startL + dx}px`;
            }
          } else {
            shape.style.left = `${startL + dx}px`;
            shape.style.top = `${startT + dy}px`;
          }
        } else if (arrow) {
          // Simplistic arrow stretching
          if (dx !== 0 || dy !== 0) {
            const angle = Math.atan2(dy, dx) * 180 / Math.PI;
            const dist = Math.sqrt(dx * dx + dy * dy);
            arrow.style.width = `${dist}px`;
            arrow.style.transform = `rotate(${angle}deg)`;
          }
        }
      };

      const onPointerUp = () => {
        window.removeEventListener('mousemove', onPointerMove);
        window.removeEventListener('mouseup', onPointerUp);
        handleEditorChange();
      };

      window.addEventListener('mousemove', onPointerMove);
      window.addEventListener('mouseup', onPointerUp);
    };

    const currentEditor = editorRef.current;
    currentEditor?.addEventListener('mousedown', handlePointerDown);
    return () => currentEditor?.removeEventListener('mousedown', handlePointerDown);
  }, [activePage]);

  useEffect(() => {
    if (editorRef.current && activePage && !isPptMode) {
      if (editorRef.current.innerHTML !== activePage.content) {
        editorRef.current.innerHTML = activePage.content;
        if (typeof hljs !== 'undefined') hljs.highlightAll();
      }
    }
  }, [selectedPageId, isPptMode]);

  return (
    <div className={`flex h-screen w-full bg-white overflow-hidden transition-all duration-500 ${isPptMode ? 'ppt-mode' : ''}`}>
      
      {/* PANE 1: Library/Notebooks (Frosted Dark) */}
      <aside className="w-20 lg:w-64 flex-shrink-0 glass-sidebar text-slate-400 flex flex-col z-50">
        <div className="p-8">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-indigo-500 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-xl shadow-indigo-900/30">S</div>
            <span className="hidden lg:block text-xl font-black text-white tracking-tighter">Scribble AI</span>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-2 overflow-y-auto custom-scrollbar">
          <div 
            onClick={() => setSelectedNotebookId(null)}
            className={`flex items-center gap-3 p-4 rounded-2xl cursor-pointer transition-all ${!selectedNotebookId ? 'bg-white/10 text-white font-bold' : 'hover:bg-white/5'}`}
          >
            <span className="text-xl">🏠</span>
            <span className="hidden lg:block text-sm">Dashboard</span>
          </div>
          <div className="pt-8 pb-3 px-4 text-[10px] font-black text-slate-600 uppercase tracking-widest hidden lg:block">Collections</div>
          {notebooks.map(nb => (
            <div 
              key={nb.id}
              onClick={() => setSelectedNotebookId(nb.id)}
              className={`flex items-center gap-3 p-4 rounded-2xl cursor-pointer group transition-all ${selectedNotebookId === nb.id ? 'bg-indigo-600 text-white shadow-lg' : 'hover:bg-white/5'}`}
            >
              <div className={`w-2 h-2 rounded-full ${nb.color}`} />
              <span className="hidden lg:block flex-1 truncate font-medium text-sm">{nb.title}</span>
            </div>
          ))}
          <button 
            onClick={() => setNotebooks([...notebooks, { id: crypto.randomUUID(), title: 'Workspace', color: 'bg-indigo-500', createdAt: Date.now() }])} 
            className="w-full mt-4 flex items-center justify-center p-4 rounded-2xl border border-dashed border-slate-800 text-slate-600 hover:text-white hover:border-slate-500 transition-all"
          >
            <ICONS.Plus />
          </button>
        </nav>

        <div className="p-6 border-t border-white/5 flex items-center gap-3">
           <div className={`w-2 h-2 rounded-full bg-emerald-400 heartbeat ${isSaving ? 'block' : 'opacity-20'}`}></div>
           <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
              {isSaving ? 'Cloud Syncing' : 'Securely Stored'}
           </span>
        </div>
      </aside>

      {/* PANE 2: Recent Thoughts (The Hub) */}
      <section 
        className={`w-80 flex-shrink-0 explorer-pane flex flex-col transition-all duration-300 ${isDraggingFile ? 'bg-indigo-50/50 ring-4 ring-inset ring-indigo-100' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setIsDraggingFile(true); }}
        onDragLeave={() => setIsDraggingFile(false)}
        onDrop={handleFileDrop}
      >
        <div className="p-8">
          <div className="relative mb-8">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400"><ICONS.Search /></div>
            <input 
              type="text" 
              placeholder="Quick find..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-4 bg-white border border-slate-100 rounded-[1.25rem] text-sm focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium shadow-sm"
            />
          </div>
          <div className="flex items-center justify-between mb-4 px-1">
            <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Recent Thoughts</h2>
            {selectedNotebookId && (
              <button 
                onClick={() => {
                  const newId = crypto.randomUUID();
                  setPages([{ id: newId, notebookId: selectedNotebookId, title: 'Blank Scribble', content: '', updatedAt: Date.now() }, ...pages]);
                  setSelectedPageId(newId);
                }} 
                className="text-indigo-600 font-bold text-xs hover:underline"
              >
                + Create
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 space-y-3 pb-12 custom-scrollbar">
          {currentPages.map(page => (
            <div 
              key={page.id} 
              onClick={() => setSelectedPageId(page.id)}
              className={`p-5 rounded-3xl cursor-pointer transition-all duration-300 border ${selectedPageId === page.id ? 'bg-white border-indigo-200 shadow-xl shadow-indigo-100/10 translate-x-1' : 'bg-transparent border-transparent hover:bg-white hover:border-slate-100'}`}
            >
              <h3 className={`font-bold truncate mb-1 text-sm ${selectedPageId === page.id ? 'text-indigo-900' : 'text-slate-900'}`}>{page.title || 'Untitled'}</h3>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Last Active: {new Date(page.updatedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
            </div>
          ))}
          {currentPages.length === 0 && (
            <div className="text-center py-20 px-8">
              <div className="text-4xl mb-4 opacity-20">📂</div>
              <p className="text-xs font-bold text-slate-300 uppercase tracking-widest">No thoughts found</p>
              <p className="text-[10px] text-slate-400 mt-2">Drop a Python or Word file here to begin.</p>
            </div>
          )}
        </div>
      </section>

      {/* PANE 3: Infinite Canvas (The Creative Engine) */}
      <main className="flex-1 flex flex-col bg-white overflow-hidden relative">
        {activePage ? (
          <>
            {!isPptMode && (
              <Toolbar 
                onCommand={execCommand} 
                onAiAction={async (action) => {
                   setIsAiLoading(true);
                   try {
                     const text = editorRef.current?.innerText || "";
                     const res = action === 'summarize' ? await summarizeNote(text) : await improveWriting(text);
                     if (action === 'summarize') {
                        document.execCommand('insertHTML', false, `<div contenteditable="false" class="bg-indigo-50/40 backdrop-blur-md border border-indigo-100 p-10 rounded-[2.5rem] my-10 text-indigo-900 shadow-lg shadow-indigo-100/50"><div class="flex items-center gap-3 mb-4"><span class="w-2 h-2 bg-indigo-500 rounded-full"></span><span class="text-[11px] font-black uppercase tracking-widest text-indigo-500">AI Logic Brief</span></div><p class="leading-relaxed font-medium text-lg">${res}</p></div>`);
                     } else {
                       if(editorRef.current) editorRef.current.innerHTML = res;
                     }
                   } finally { setIsAiLoading(false); }
                }}
                onInsert={insertElement}
                onExport={handleExport}
                onStyleChange={handleStyleChange}
                isAiLoading={isAiLoading}
                isPptMode={isPptMode}
                onTogglePpt={() => setIsPptMode(!isPptMode)}
              />
            )}
            
            <div className={`flex-1 overflow-y-auto px-10 lg:px-24 py-20 custom-scrollbar scroll-smooth relative ${isPptMode ? 'bg-[#050505]' : ''}`}>
              <div className="max-w-5xl mx-auto">
                <input 
                  type="text"
                  value={activePage.title}
                  onChange={(e) => setPages(pages.map(p => p.id === activePage.id ? { ...p, title: e.target.value, updatedAt: Date.now() } : p))}
                  className={`w-full text-7xl font-black mb-20 border-none outline-none bg-transparent placeholder-slate-100 font-serif tracking-tighter leading-[1.1] ${isPptMode ? 'text-white' : 'text-slate-900'}`}
                  placeholder="Creative Header..."
                />
                <div 
                  ref={editorRef}
                  contentEditable={!isPptMode}
                  onInput={handleEditorChange}
                  className={`editor-content min-h-[85vh] text-xl leading-[1.9] outline-none relative ${isPptMode ? 'text-slate-300' : 'text-slate-700'}`}
                  placeholder="The infinite canvas awaits your scribble..."
                />
              </div>
            </div>

            {isPptMode && (
              <div className="absolute top-10 right-10 flex items-center gap-6 z-[100]">
                 <div className="px-5 py-2 rounded-full border border-white/10 bg-white/5 backdrop-blur-xl text-white text-[10px] font-black uppercase tracking-widest">Presenter Mode</div>
                 <button 
                  onClick={() => setIsPptMode(false)}
                  className="px-8 py-3 bg-white text-black rounded-full font-bold hover:scale-105 active:scale-95 transition-all shadow-2xl"
                >
                  Exit Session
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-24 bg-white">
             <div className="relative mb-16">
                <div className="w-40 h-40 bg-slate-50 rounded-[3.5rem] shadow-soft flex items-center justify-center text-indigo-500 animate-pulse text-6xl">✨</div>
                <div className="absolute -top-6 -right-6 w-20 h-20 bg-indigo-400 rounded-full blur-[60px] opacity-20"></div>
                <div className="absolute -bottom-6 -left-6 w-20 h-20 bg-purple-400 rounded-full blur-[60px] opacity-20"></div>
             </div>
             <h2 className="text-5xl font-black text-slate-900 mb-6 tracking-tighter leading-tight">Master Your Ideas</h2>
             <p className="text-slate-400 font-medium max-w-sm text-lg leading-relaxed">Select a collection from the sidebar or drop a code source to initialize your infinite workspace.</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
