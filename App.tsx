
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
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isPptMode, setIsPptMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const editorRef = useRef<HTMLDivElement>(null);

  // Persistence
  useEffect(() => {
    const savedNb = localStorage.getItem('scribble_elite_v4_notebooks');
    const savedPg = localStorage.getItem('scribble_elite_v4_pages');
    const savedTheme = localStorage.getItem('scribble_elite_v4_theme');
    
    if (savedTheme === 'dark') setIsDarkMode(true);
    let nbs: Notebook[] = savedNb ? JSON.parse(savedNb) : [{ id: 'default', title: 'Global Knowledge', color: 'bg-indigo-500', createdAt: Date.now(), order: 0 }];
    let pgs: Page[] = savedPg ? JSON.parse(savedPg) : [];

    setNotebooks(nbs);
    setPages(pgs);
    if (nbs.length > 0) setSelectedNotebookId(nbs[0].id);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (notebooks.length > 0) {
        setIsSaving(true);
        localStorage.setItem('scribble_elite_v4_notebooks', JSON.stringify(notebooks));
        localStorage.setItem('scribble_elite_v4_pages', JSON.stringify(pages));
        localStorage.setItem('scribble_elite_v4_theme', isDarkMode ? 'dark' : 'light');
        setTimeout(() => setIsSaving(false), 800);
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [notebooks, pages, isDarkMode]);

  const sortedNotebooks = [...notebooks].sort((a, b) => a.order - b.order);
  const currentPages = pages
    .filter(p => (!selectedNotebookId || p.notebookId === selectedNotebookId) && p.title.toLowerCase().includes(searchQuery.toLowerCase()))
    .sort((a, b) => a.order - b.order);

  const activePage = pages.find(p => p.id === selectedPageId);

  // Formatting Engine
  const executeFormatting = (cmd: string, val?: string) => {
    if (cmd === 'new') return createNewPage();
    
    // Ensure the editor has focus before executing commands
    if (editorRef.current) {
        editorRef.current.focus();
    }

    if (cmd === 'lineHeight') {
        const selection = window.getSelection();
        if (selection && selection.rangeCount > 0) {
            let container = selection.getRangeAt(0).commonAncestorContainer as HTMLElement;
            if (container.nodeType === 3) container = container.parentElement!;
            container.style.lineHeight = val || '1.0';
        }
        return;
    }

    document.execCommand(cmd, false, val);
    handleEditorChange();
  };

  const applyCustomUnderline = (variant: string) => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) return;

    document.execCommand('underline', false);

    if (variant !== 'underline') {
        const span = document.createElement('span');
        span.className = variant;
        const range = selection.getRangeAt(0);
        span.appendChild(range.extractContents());
        range.insertNode(span);
    }
    handleEditorChange();
  };

  const handleEditorChange = () => {
    if (editorRef.current && selectedPageId) {
      const content = editorRef.current.innerHTML;
      setPages(prev => prev.map(p => p.id === selectedPageId ? { ...p, content, updatedAt: Date.now() } : p));
    }
  };

  // Fix for Enter key inside headings and general block breaks
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      const selection = window.getSelection();
      if (!selection || selection.rangeCount === 0) return;

      let node = selection.getRangeAt(0).commonAncestorContainer as HTMLElement;
      if (node.nodeType === 3) node = node.parentElement!;

      // Find if we're in a heading
      const heading = node.closest('h1, h2, h3, h4, h5, h6');
      if (heading) {
        e.preventDefault();
        // Insert a new paragraph block after the heading
        const p = document.createElement('p');
        p.innerHTML = '<br>';
        heading.after(p);
        
        // Move selection to the new paragraph
        const range = document.createRange();
        range.setStart(p, 0);
        range.collapse(true);
        selection.removeAllRanges();
        selection.addRange(range);
        
        handleEditorChange();
      }
    }

    // Shortcuts
    if (e.ctrlKey || e.metaKey) {
      switch (e.key.toLowerCase()) {
        case 'b': e.preventDefault(); executeFormatting('bold'); break;
        case 'i': e.preventDefault(); executeFormatting('italic'); break;
        case 'u': e.preventDefault(); executeFormatting('underline'); break;
        case 'l': e.preventDefault(); executeFormatting('justifyLeft'); break;
        case 'e': e.preventDefault(); executeFormatting('justifyCenter'); break;
        case 'r': e.preventDefault(); executeFormatting('justifyRight'); break;
        case 'j': e.preventDefault(); executeFormatting('justifyFull'); break;
      }
    }
    if (e.key === 'F12') {
        e.preventDefault();
        if (e.shiftKey) executeFormatting('insertUnorderedList');
        else executeFormatting('insertOrderedList');
    }
  };

  const createNewPage = () => {
    const nbId = selectedNotebookId || notebooks[0]?.id;
    if (!nbId) return;
    const newId = crypto.randomUUID();
    const newPage: Page = { id: newId, notebookId: nbId, title: 'Untitled Note', content: '<p><br></p>', updatedAt: Date.now(), order: -Date.now() };
    setPages(prev => [newPage, ...prev]);
    setSelectedPageId(newId);
  };

  const insertElement = (type: string, variant?: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();

    if (type === 'shape') {
      const shapeId = `shape-${crypto.randomUUID()}`;
      const shapeHtml = `
        <div id="${shapeId}" class="scribble-shape shape-${variant || 'rect'}" style="background-color: #f8fafc; left: 100px; top: 100px; width: 160px; height: 100px;" contenteditable="false">
          <div class="resize-handle rh-nw"></div><div class="resize-handle rh-n"></div><div class="resize-handle rh-ne"></div>
          <div class="resize-handle rh-w"></div><div class="resize-handle rh-e"></div>
          <div class="resize-handle rh-sw"></div><div class="resize-handle rh-s"></div><div class="resize-handle rh-se"></div>
          <div class="scribble-shape-content" contenteditable="true">Text...</div>
        </div>
      `;
      document.execCommand('insertHTML', false, shapeHtml);
    } else if (type === 'code') {
      const lang = variant || 'javascript';
      const codeHtml = `
        <div class="code-block-container" contenteditable="false">
          <div class="code-header">
            <div class="dot dot-r"></div><div class="dot dot-y"></div><div class="dot dot-g"></div>
            <span style="color:#6366f1; font-size:10px; font-weight:bold; margin-left:8px; font-family:'JetBrains Mono'">${lang.toUpperCase()} CORE</span>
          </div>
          <pre><code class="language-${lang}" contenteditable="true" spellcheck="false">// Your ${lang} logic here...</code></pre>
        </div><br/>
      `;
      document.execCommand('insertHTML', false, codeHtml);
    } else if (type === 'table') {
      let tableHtml = '<table class="scribble-table"><tbody><tr><td>Cell</td><td>Cell</td></tr><tr><td>Cell</td><td>Cell</td></tr></tbody></table><br/>';
      document.execCommand('insertHTML', false, tableHtml);
    }
    handleEditorChange();
    setTimeout(() => typeof hljs !== 'undefined' && hljs.highlightAll(), 50);
  };

  // Shape Movement Engine
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const shape = target.closest('.scribble-shape') as HTMLElement;
      if (!shape) return;

      const handle = target.closest('.resize-handle');
      const startX = e.clientX;
      const startY = e.clientY;
      const startW = shape.offsetWidth;
      const startH = shape.offsetHeight;
      const startL = shape.offsetLeft;
      const startT = shape.offsetTop;

      const onPointerMove = (moveEvent: MouseEvent) => {
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;

        if (handle) {
          if (handle.classList.contains('rh-e')) shape.style.width = `${startW + dx}px`;
          if (handle.classList.contains('rh-w')) { shape.style.width = `${startW - dx}px`; shape.style.left = `${startL + dx}px`; }
          if (handle.classList.contains('rh-s')) shape.style.height = `${startH + dy}px`;
          if (handle.classList.contains('rh-n')) { shape.style.height = `${startH - dy}px`; shape.style.top = `${startT + dy}px`; }
          if (handle.classList.contains('rh-se')) { shape.style.width = `${startW + dx}px`; shape.style.height = `${startH + dy}px`; }
          if (handle.classList.contains('rh-nw')) { shape.style.width = `${startW - dx}px`; shape.style.height = `${startH - dy}px`; shape.style.left = `${startL + dx}px`; shape.style.top = `${startT + dy}px`; }
        } else if (target.classList.contains('scribble-shape')) {
          shape.style.left = `${startL + dx}px`;
          shape.style.top = `${startT + dy}px`;
        }
      };

      const onPointerUp = () => {
        window.removeEventListener('mousemove', onPointerMove);
        window.removeEventListener('mouseup', onPointerUp);
        handleEditorChange();
      };

      if (handle || target.classList.contains('scribble-shape')) {
        window.addEventListener('mousemove', onPointerMove);
        window.addEventListener('mouseup', onPointerUp);
      }
    };

    const ed = editorRef.current;
    ed?.addEventListener('mousedown', handlePointerDown);
    return () => ed?.removeEventListener('mousedown', handlePointerDown);
  }, [selectedPageId]);

  useEffect(() => {
    if (editorRef.current && activePage && !isPptMode) {
      if (editorRef.current.innerHTML !== activePage.content) {
        editorRef.current.innerHTML = activePage.content;
        setTimeout(() => typeof hljs !== 'undefined' && hljs.highlightAll(), 50);
      }
    }
  }, [selectedPageId, isPptMode]);

  return (
    <div className={`flex h-screen w-full transition-colors duration-500 ${isDarkMode ? 'dark-mode' : ''}`}>
      
      {/* PANE 1: Sidebar */}
      <aside className="w-20 lg:w-64 flex-shrink-0 bg-[var(--bg-sidebar)] text-slate-400 flex flex-col z-50 shadow-2xl">
        <div className="p-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-500 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg">S</div>
            <span className="hidden lg:block text-xl font-black text-white tracking-tighter">Scribble AI</span>
          </div>
        </div>
        <nav className="flex-1 px-4 space-y-2 overflow-y-auto custom-scrollbar">
          <div className="hidden lg:block text-[10px] font-black text-slate-600 uppercase tracking-widest px-4 pb-2">Collections</div>
          {sortedNotebooks.map(nb => (
            <div key={nb.id} onClick={() => setSelectedNotebookId(nb.id)} className={`flex items-center gap-3 p-4 rounded-2xl cursor-pointer group transition-all ${selectedNotebookId === nb.id ? 'bg-indigo-600 text-white shadow-lg' : 'hover:bg-white/5'}`}>
              <div className={`w-2 h-2 rounded-full ${nb.color} flex-shrink-0`} />
              <span className="hidden lg:block text-sm font-medium truncate">{nb.title}</span>
            </div>
          ))}
          <button onClick={() => setNotebooks([...notebooks, { id: crypto.randomUUID(), title: 'New Lab', color: COLORS[Math.floor(Math.random()*COLORS.length)], createdAt: Date.now(), order: notebooks.length }])} className="w-full p-4 border border-dashed border-slate-800 text-slate-600 hover:text-white rounded-2xl transition-all hidden lg:block">+ Add Project</button>
        </nav>
      </aside>

      {/* PANE 2: Explorer */}
      <section className="w-80 flex-shrink-0 explorer-pane flex flex-col border-r border-[var(--border-color)]">
        <div className="p-8">
          <input 
            type="text" 
            placeholder="Search Scribbles..." 
            value={searchQuery} 
            onChange={(e) => setSearchQuery(e.target.value)} 
            className={`w-full p-4 rounded-2xl border text-sm outline-none transition-all ${isDarkMode ? 'bg-slate-800 border-slate-700 text-white focus:border-indigo-500' : 'bg-white border-slate-100 focus:border-indigo-300'}`} 
          />
          <div className="flex items-center justify-between mt-8 px-2">
            <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Recent Thoughts</h2>
            <button onClick={createNewPage} className="text-indigo-600 font-bold text-xs hover:scale-105 transition-all">+ New</button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-6 space-y-3 pb-12 custom-scrollbar">
          {currentPages.map(page => (
            <div key={page.id} onClick={() => setSelectedPageId(page.id)} className={`p-6 rounded-[2rem] cursor-pointer transition-all border ${selectedPageId === page.id ? 'bg-white border-indigo-200 shadow-2xl shadow-indigo-100/30' : 'bg-transparent border-transparent hover:bg-white hover:border-slate-100'}`}>
              <div className={`text-sm font-bold truncate mb-1 ${selectedPageId === page.id ? 'text-indigo-900' : 'text-slate-700'}`}>{page.title || 'Untitled'}</div>
              <div className="text-[10px] text-slate-400 uppercase font-black">{new Date(page.updatedAt).toLocaleDateString()} at {new Date(page.updatedAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
            </div>
          ))}
        </div>
      </section>

      {/* PANE 3: Editor */}
      <main className="flex-1 flex flex-col relative overflow-hidden bg-[var(--bg-main)]">
        {activePage ? (
          <>
            <Toolbar 
              onCommand={executeFormatting}
              onAiAction={async (action) => {
                setIsAiLoading(true);
                try {
                  const res = action === 'summarize' ? await summarizeNote(editorRef.current?.innerText || '') : await improveWriting(editorRef.current?.innerText || '');
                  document.execCommand('insertHTML', false, `<div class="bg-indigo-50 dark:bg-slate-800 p-8 rounded-3xl my-6 text-indigo-900 dark:text-indigo-200 border border-indigo-100 dark:border-indigo-900 shadow-xl font-medium">${res}</div>`);
                  handleEditorChange();
                } finally { setIsAiLoading(false); }
              }}
              onInsert={insertElement}
              onExport={(type) => type === 'pdf' ? window.print() : null}
              onStyleChange={(s, v) => {
                if (s === 'underline') return applyCustomUnderline(v);
                const sel = window.getSelection();
                if (sel && sel.rangeCount > 0) {
                  let target = sel.getRangeAt(0).commonAncestorContainer as HTMLElement;
                  if (target.nodeType === 3) target = target.parentElement as HTMLElement;
                  const shape = target.closest('.scribble-shape') as HTMLElement;
                  if (shape) {
                    if (s === 'fill') shape.style.backgroundColor = v;
                    if (s === 'border') shape.style.borderColor = v;
                    handleEditorChange();
                  }
                }
              }}
              isAiLoading={isAiLoading}
              isDarkMode={isDarkMode}
              onToggleTheme={() => setIsDarkMode(!isDarkMode)}
              onTogglePpt={() => setIsPptMode(!isPptMode)}
            />
            <div className="flex-1 overflow-y-auto px-10 lg:px-24 py-24 custom-scrollbar">
              <input 
                type="text" 
                value={activePage.title} 
                onChange={(e) => setPages(pages.map(p => p.id === activePage.id ? { ...p, title: e.target.value } : p))} 
                className={`w-full text-7xl font-black mb-12 border-none outline-none bg-transparent font-serif transition-colors ${isDarkMode ? 'text-white' : 'text-slate-900'}`} 
                placeholder="The Master Thought..." 
              />
              <div 
                ref={editorRef} 
                contentEditable 
                onInput={handleEditorChange}
                onKeyDown={handleKeyDown}
                className={`min-h-[70vh] text-xl leading-relaxed outline-none relative ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`} 
                placeholder="Unleash your creativity here..."
              />
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-12">
            <div className="w-48 h-48 bg-slate-50 dark:bg-slate-800 rounded-[4rem] flex items-center justify-center text-7xl animate-pulse mb-10 shadow-inner">✍️</div>
            <h2 className="text-4xl font-black mb-4">Your Intelligent Workspace</h2>
            <p className="text-slate-400 max-w-sm mb-10 font-medium">Capture ideas, design systems, and present with AI. Select a scribble to start your journey.</p>
            <button onClick={createNewPage} className="px-10 py-4 bg-indigo-600 text-white rounded-full font-black text-xs uppercase tracking-widest shadow-2xl shadow-indigo-500/30 hover:scale-105 active:scale-95 transition-all">Create First Thought</button>
          </div>
        )}

        {isPptMode && (
          <div className="ppt-mode-overlay animate-in fade-in zoom-in duration-500">
            <div className="max-w-6xl mx-auto flex flex-col h-full justify-center">
              <div className="text-8xl font-black font-serif mb-12 text-indigo-400 tracking-tighter">{activePage?.title}</div>
              <div className="text-4xl leading-relaxed text-slate-100 max-h-[60vh] overflow-y-auto no-scrollbar" dangerouslySetInnerHTML={{ __html: activePage?.content || '' }} />
              <div className="mt-auto flex items-center justify-between border-t border-white/10 pt-10">
                 <span className="text-xs font-black uppercase tracking-widest text-slate-500">Presentation Session Mode</span>
                 <button onClick={() => setIsPptMode(false)} className="px-12 py-5 bg-white text-black font-black rounded-full hover:scale-105 transition-all active:scale-95 shadow-2xl">End Show</button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
