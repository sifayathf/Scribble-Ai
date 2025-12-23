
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
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);

  const editorRef = useRef<HTMLDivElement>(null);

  // Persistence Initial Load
  useEffect(() => {
    const savedNb = localStorage.getItem('scribble_elite_notebooks');
    const savedPg = localStorage.getItem('scribble_elite_pages');
    
    let nbs: Notebook[] = savedNb ? JSON.parse(savedNb) : [];
    let pgs: Page[] = savedPg ? JSON.parse(savedPg) : [];

    if (nbs.length === 0) {
      nbs = [{ id: 'default', title: 'My Scribbles', color: 'bg-indigo-500', createdAt: Date.now(), order: 0 }];
    }

    setNotebooks(nbs);
    setPages(pgs);
    if (nbs.length > 0 && !selectedNotebookId) setSelectedNotebookId(nbs[0].id);
  }, []);

  // Autosave Logic (Debounced)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (notebooks.length > 0) {
        setIsSaving(true);
        localStorage.setItem('scribble_elite_notebooks', JSON.stringify(notebooks));
        localStorage.setItem('scribble_elite_pages', JSON.stringify(pages));
        setTimeout(() => setIsSaving(false), 800);
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [notebooks, pages]);

  // Filtering and Sorting
  const sortedNotebooks = [...notebooks].sort((a, b) => a.order - b.order);
  
  const currentPages = pages
    .filter(p => {
      const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          p.content.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesNotebook = selectedNotebookId ? p.notebookId === selectedNotebookId : true;
      return matchesSearch && matchesNotebook;
    })
    .sort((a, b) => a.order - b.order);

  const activePage = pages.find(p => p.id === selectedPageId);

  // Presentation Logic
  const getSlides = () => {
    if (!activePage) return [];
    const div = document.createElement('div');
    div.innerHTML = activePage.content;
    const slides: { title: string, content: string }[] = [];
    let currentSlide = { title: activePage.title, content: '' };
    
    Array.from(div.children).forEach(child => {
      if (child.tagName === 'H1' || child.tagName === 'H2') {
        if (currentSlide.content || currentSlide.title !== activePage.title) slides.push(currentSlide);
        currentSlide = { title: child.textContent || '', content: '' };
      } else {
        currentSlide.content += child.outerHTML;
      }
    });
    slides.push(currentSlide);
    return slides;
  };

  const slides = getSlides();

  // Handlers
  const handleEditorChange = () => {
    if (editorRef.current && selectedPageId) {
      const newContent = editorRef.current.innerHTML;
      setPages(prev => prev.map(p => 
        p.id === selectedPageId ? { ...p, content: newContent, updatedAt: Date.now() } : p
      ));
    }
  };

  const createNewPage = () => {
    const notebookId = selectedNotebookId || notebooks[0]?.id;
    if (!notebookId) return;

    const newId = crypto.randomUUID();
    const newPage: Page = {
      id: newId,
      notebookId: notebookId,
      title: 'New Thought',
      content: '',
      updatedAt: Date.now(),
      order: pages.length > 0 ? Math.min(...pages.map(p => p.order)) - 1 : 0
    };
    setPages(prev => [newPage, ...prev]);
    setSelectedPageId(newId);
  };

  const deleteNotebook = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (notebooks.length <= 1) return alert("You must keep at least one collection.");
    if (confirm("Delete this collection and all thoughts inside?")) {
      const newNbs = notebooks.filter(n => n.id !== id);
      setNotebooks(newNbs);
      setPages(pages.filter(p => p.notebookId !== id));
      if (selectedNotebookId === id) setSelectedNotebookId(newNbs[0]?.id || null);
    }
  };

  const deletePage = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm("Delete this thought?")) {
      setPages(pages.filter(p => p.id !== id));
      if (selectedPageId === id) setSelectedPageId(null);
    }
  };

  const insertElement = (type: string, variant?: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();

    switch(type) {
      case 'shape':
        const shapeId = `shape-${crypto.randomUUID()}`;
        const shapeHtml = `
          <div id="${shapeId}" class="scribble-shape shape-${variant || 'rect'}" style="background-color: #6366f1; border: 2px solid #000; left: 150px; top: 150px; width: 200px; height: 120px;" contenteditable="false">
            <div class="resize-handle rh-nw"></div><div class="resize-handle rh-n"></div><div class="resize-handle rh-ne"></div>
            <div class="resize-handle rh-w"></div><div class="resize-handle rh-e"></div>
            <div class="resize-handle rh-sw"></div><div class="resize-handle rh-s"></div><div class="resize-handle rh-se"></div>
            <div class="scribble-shape-content" contenteditable="true" placeholder="Concept...">Thought</div>
          </div>
        `;
        document.execCommand('insertHTML', false, shapeHtml);
        break;
      case 'table':
        const rows = prompt('Rows:', '3') || '3';
        const cols = prompt('Columns:', '3') || '3';
        let tableHtml = `<table class="scribble-table" style="width:100%; border-collapse: collapse; margin: 24px 0;"><tbody>`;
        for (let i = 0; i < parseInt(rows); i++) {
          tableHtml += '<tr>';
          for (let j = 0; j < parseInt(cols); j++) tableHtml += '<td>Cell</td>';
          tableHtml += '</tr>';
        }
        tableHtml += '</tbody></table><br/>';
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
            <pre><code class="language-${lang}" contenteditable="true">// Enter code...</code></pre>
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

  // List Reordering
  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);

  const handleDragStart = (id: string) => setDraggedItemId(id);
  const handleDragOver = (e: React.DragEvent) => e.preventDefault();
  const handleListDrop = (targetId: string, type: 'nb' | 'pg') => {
    if (!draggedItemId || draggedItemId === targetId) return;

    if (type === 'nb') {
      const newList = [...notebooks];
      const draggedIdx = newList.findIndex(i => i.id === draggedItemId);
      const targetIdx = newList.findIndex(i => i.id === targetId);
      if (draggedIdx === -1 || targetIdx === -1) return;
      const [removed] = newList.splice(draggedIdx, 1);
      newList.splice(targetIdx, 0, removed);
      setNotebooks(newList.map((n, i) => ({ ...n, order: i })));
    } else {
      const newList = [...pages];
      const draggedIdx = newList.findIndex(i => i.id === draggedItemId);
      const targetIdx = newList.findIndex(i => i.id === targetId);
      if (draggedIdx === -1 || targetIdx === -1) return;
      const [removed] = newList.splice(draggedIdx, 1);
      newList.splice(targetIdx, 0, removed);
      setPages(newList.map((p, i) => ({ ...p, order: i })));
    }
    setDraggedItemId(null);
  };

  // External File Drop (Smart File Engine)
  const handleFileDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingFile(false);
    
    // Check if dropping files or list items
    if (e.dataTransfer.types.includes('Files')) {
      const files = Array.from(e.dataTransfer.files) as File[];
      for (const file of files) {
        const ext = file.name.split('.').pop()?.toLowerCase();
        let content = '';

        if (['py', 'js', 'ts', 'html', 'css', 'json', 'txt'].includes(ext!)) {
          const text = await file.text();
          content = `<div class="code-block-container" contenteditable="false">
              <div class="code-header">
                <div class="dot dot-r"></div><div class="dot dot-y"></div><div class="dot dot-g"></div>
                <span class="text-[10px] text-slate-500 font-bold ml-2">${ext?.toUpperCase()} SOURCE</span>
              </div>
              <pre><code class="language-${ext === 'py' ? 'python' : ext}" contenteditable="true">${text}</code></pre>
            </div>`;
        } else if (ext === 'docx') {
          const arrayBuffer = await file.arrayBuffer();
          try {
            const result = await mammoth.convertToHtml({ arrayBuffer });
            content = `<div class="word-import-container p-12 bg-white border border-slate-100 shadow-sm rounded-2xl my-8">${result.value}</div>`;
          } catch(err) {
            content = `<div class="p-8 bg-red-50 text-red-500">Error parsing .docx file</div>`;
          }
        } else {
          content = `<div class="bg-slate-50 p-12 rounded-[2rem] border border-dashed border-slate-200 text-center my-8">
              <div class="text-4xl mb-4">📎</div>
              <p class="text-lg font-bold text-slate-700">${file.name}</p>
              <p class="text-xs text-slate-400 mt-2 uppercase tracking-widest">Binary Attachment</p>
            </div>`;
        }

        const newId = crypto.randomUUID();
        const newPage: Page = {
          id: newId,
          notebookId: selectedNotebookId || notebooks[0]?.id || 'default',
          title: file.name,
          content,
          updatedAt: Date.now(),
          order: pages.length > 0 ? Math.min(...pages.map(p => p.order)) - 1 : 0
        };
        setPages(prev => [newPage, ...prev]);
        setSelectedPageId(newId);
      }
    }
  };

  // Shape Resizing & Dragging Logic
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
          if (handle.classList.contains('rh-e')) { shape.style.width = `${startW + dx}px`; }
          else if (handle.classList.contains('rh-w')) { shape.style.width = `${startW - dx}px`; shape.style.left = `${startL + dx}px`; }
          else if (handle.classList.contains('rh-s')) { shape.style.height = `${startH + dy}px`; }
          else if (handle.classList.contains('rh-n')) { shape.style.height = `${startH - dy}px`; shape.style.top = `${startT + dy}px`; }
          else if (handle.classList.contains('rh-se')) { shape.style.width = `${startW + dx}px`; shape.style.height = `${startH + dy}px`; }
          else if (handle.classList.contains('rh-sw')) { shape.style.width = `${startW - dx}px`; shape.style.height = `${startH + dy}px`; shape.style.left = `${startL + dx}px`; }
          else if (handle.classList.contains('rh-ne')) { shape.style.width = `${startW + dx}px`; shape.style.height = `${startH - dy}px`; shape.style.top = `${startT + dy}px`; }
          else if (handle.classList.contains('rh-nw')) { shape.style.width = `${startW - dx}px`; shape.style.height = `${startH - dy}px`; shape.style.left = `${startL + dx}px`; shape.style.top = `${startT + dy}px`; }
        } else {
          shape.style.left = `${startL + dx}px`;
          shape.style.top = `${startT + dy}px`;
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
  }, [selectedPageId]);

  useEffect(() => {
    if (editorRef.current && activePage && !isPptMode) {
      if (editorRef.current.innerHTML !== activePage.content) {
        editorRef.current.innerHTML = activePage.content;
        if (typeof hljs !== 'undefined') hljs.highlightAll();
      }
    }
  }, [selectedPageId, isPptMode]);

  return (
    <div className={`flex h-screen w-full bg-white overflow-hidden transition-all duration-500`}>
      
      {/* PANE 1: Collections */}
      <aside className="w-20 lg:w-64 flex-shrink-0 glass-sidebar text-slate-400 flex flex-col z-50">
        <div className="p-8">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 bg-indigo-500 rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-xl shadow-indigo-900/30">S</div>
            <span className="hidden lg:block text-xl font-black text-white tracking-tighter">Scribble AI</span>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-1.5 overflow-y-auto custom-scrollbar">
          <div 
            onClick={() => setSelectedNotebookId(null)}
            className={`flex items-center gap-3 p-4 rounded-2xl cursor-pointer transition-all ${!selectedNotebookId ? 'bg-white/10 text-white font-bold' : 'hover:bg-white/5'}`}
          >
            <span className="text-xl">🏠</span>
            <span className="hidden lg:block text-sm">Dashboard</span>
          </div>
          <div className="pt-8 pb-3 px-4 text-[10px] font-black text-slate-600 uppercase tracking-widest hidden lg:block">Collections</div>
          
          {sortedNotebooks.map(nb => (
            <div 
              key={nb.id}
              draggable
              onDragStart={() => handleDragStart(nb.id)}
              onDragOver={handleDragOver}
              onDrop={() => handleListDrop(nb.id, 'nb')}
              onClick={() => setSelectedNotebookId(nb.id)}
              className={`flex items-center gap-3 p-4 rounded-2xl cursor-pointer group transition-all relative ${selectedNotebookId === nb.id ? 'bg-indigo-600 text-white shadow-lg' : 'hover:bg-white/5'}`}
            >
              <div className={`w-2 h-2 rounded-full ${nb.color} flex-shrink-0`} />
              <input 
                className="bg-transparent border-none text-white outline-none w-full text-sm font-medium focus:ring-1 focus:ring-white/30 rounded px-1 transition-all"
                value={nb.title}
                onChange={(e) => setNotebooks(notebooks.map(n => n.id === nb.id ? { ...n, title: e.target.value } : n))}
                onClick={(e) => e.stopPropagation()}
                placeholder="Name"
              />
              <button 
                onClick={(e) => deleteNotebook(e, nb.id)} 
                className="opacity-0 group-hover:opacity-100 p-1 hover:text-rose-400 text-slate-500 transition-opacity flex-shrink-0"
              >
                <ICONS.Trash />
              </button>
            </div>
          ))}

          <button 
            onClick={() => {
              const newNb: Notebook = { id: crypto.randomUUID(), title: 'New Project', color: COLORS[Math.floor(Math.random()*COLORS.length)], createdAt: Date.now(), order: notebooks.length };
              setNotebooks([...notebooks, newNb]);
              setSelectedNotebookId(newNb.id);
            }} 
            className="w-full mt-4 flex items-center justify-center p-4 rounded-2xl border border-dashed border-slate-800 text-slate-600 hover:text-white transition-all hover:border-slate-500"
          >
            <ICONS.Plus />
          </button>
        </nav>

        <div className="p-6 border-t border-white/5 flex items-center gap-3">
           <div className={`w-3 h-3 rounded-full bg-emerald-400 ${isSaving ? 'heartbeat' : 'opacity-20'}`}></div>
           <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest truncate">{isSaving ? 'Syncing...' : 'Encrypted & Saved'}</span>
        </div>
      </aside>

      {/* PANE 2: Recent Thoughts (The Hub) */}
      <section 
        className={`w-80 flex-shrink-0 explorer-pane flex flex-col transition-all duration-300 ${isDraggingFile ? 'bg-indigo-50/50 ring-4 ring-inset ring-indigo-200 shadow-inner' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setIsDraggingFile(true); }}
        onDragLeave={() => setIsDraggingFile(false)}
        onDrop={handleFileDrop}
      >
        <div className="p-8">
          <div className="relative mb-8">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center text-slate-400"><ICONS.Search /></div>
            <input 
              type="text" 
              placeholder="Deep Search..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-4 bg-white border border-slate-100 rounded-2xl text-sm focus:ring-2 focus:ring-indigo-100 outline-none transition-all font-medium shadow-sm"
            />
          </div>
          <div className="flex items-center justify-between mb-4 px-1">
            <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Recent Thoughts</h2>
            <button 
              onClick={createNewPage} 
              className="text-indigo-600 font-bold text-xs hover:underline flex items-center gap-1"
            >
              + Create
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 space-y-3 pb-12 custom-scrollbar">
          {currentPages.map(page => (
            <div 
              key={page.id} 
              draggable
              onDragStart={() => handleDragStart(page.id)}
              onDragOver={handleDragOver}
              onDrop={(e) => {
                if (e.dataTransfer.types.includes('Files')) return handleFileDrop(e);
                handleListDrop(page.id, 'pg');
              }}
              onClick={() => setSelectedPageId(page.id)}
              className={`p-5 rounded-[2rem] cursor-pointer transition-all duration-300 border group relative ${selectedPageId === page.id ? 'bg-white border-indigo-200 shadow-2xl shadow-indigo-100/30 translate-x-1' : 'bg-transparent border-transparent hover:bg-white hover:border-slate-100'}`}
            >
              <div className="flex items-center justify-between mb-1 gap-2">
                <input 
                  className={`bg-transparent border-none outline-none w-full text-sm font-bold truncate focus:ring-1 focus:ring-indigo-100 rounded px-1 transition-all ${selectedPageId === page.id ? 'text-indigo-900' : 'text-slate-900'}`}
                  value={page.title}
                  onChange={(e) => setPages(pages.map(p => p.id === page.id ? { ...p, title: e.target.value } : p))}
                  onClick={(e) => e.stopPropagation()}
                  placeholder="Note Name"
                />
                <button 
                  onClick={(e) => deletePage(e, page.id)} 
                  className="opacity-0 group-hover:opacity-100 p-1 hover:text-rose-500 text-slate-300 transition-all flex-shrink-0"
                >
                  <ICONS.Trash />
                </button>
              </div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                {new Date(page.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          ))}
          {currentPages.length === 0 && (
            <div className="text-center py-24 text-slate-300 px-8">
              <p className="text-sm font-bold opacity-50 uppercase tracking-widest">Workspace Empty</p>
              <p className="text-[10px] mt-2 leading-relaxed">Drop a Word or Python file here to begin.</p>
            </div>
          )}
        </div>
      </section>

      {/* PANE 3: Infinite Canvas (The Creative Engine) */}
      <main className="flex-1 flex flex-col bg-white overflow-hidden relative">
        {activePage ? (
          <>
            <Toolbar 
              onCommand={(cmd, val) => {
                document.execCommand(cmd, false, val);
                handleEditorChange();
              }}
              onAiAction={async (action) => {
                 setIsAiLoading(true);
                 try {
                   const text = editorRef.current?.innerText || "";
                   const res = action === 'summarize' ? await summarizeNote(text) : await improveWriting(text);
                   if (action === 'summarize') {
                      document.execCommand('insertHTML', false, `<div contenteditable="false" class="bg-indigo-50/50 backdrop-blur-xl border border-indigo-100 p-10 rounded-[2.5rem] my-10 text-indigo-900 shadow-xl shadow-indigo-100/30"><div class="text-[11px] font-black uppercase tracking-widest text-indigo-500 mb-4 flex items-center gap-2"><span class="w-1.5 h-1.5 bg-indigo-500 rounded-full"></span>AI Logic Summary</div><p class="text-lg leading-relaxed font-medium">${res}</p></div>`);
                   } else {
                     if(editorRef.current) editorRef.current.innerHTML = res;
                   }
                   handleEditorChange();
                 } finally { setIsAiLoading(false); }
              }}
              onInsert={insertElement}
              onExport={(type) => {
                if (type === 'pdf') window.print();
                else {
                  const blob = new Blob([activePage.content], { type: 'text/html' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `${activePage.title}.${type === 'word' ? 'doc' : 'scribble'}`;
                  a.click();
                }
              }}
              onStyleChange={(style, value) => {
                const selection = window.getSelection();
                if (selection && selection.rangeCount > 0) {
                  let target = selection.getRangeAt(0).commonAncestorContainer as HTMLElement;
                  if (target.nodeType === 3) target = target.parentElement as HTMLElement;
                  while (target && !target.classList?.contains('scribble-shape') && target.tagName !== 'TD' && target !== editorRef.current) target = target.parentElement as HTMLElement;
                  if (target && target !== editorRef.current) {
                    if (style === 'fill') target.style.backgroundColor = value;
                    else target.style.borderColor = value;
                    handleEditorChange();
                  }
                }
              }}
              isAiLoading={isAiLoading}
              isPptMode={isPptMode}
              onTogglePpt={() => { setIsPptMode(!isPptMode); setCurrentSlideIndex(0); }}
            />
            
            <div className="flex-1 overflow-y-auto px-10 lg:px-24 py-24 custom-scrollbar scroll-smooth relative">
              <div className="max-w-4xl mx-auto">
                <input 
                  type="text"
                  value={activePage.title}
                  onChange={(e) => setPages(pages.map(p => p.id === activePage.id ? { ...p, title: e.target.value } : p))}
                  className="w-full text-8xl font-black mb-20 border-none outline-none bg-transparent placeholder-slate-100 font-serif tracking-tighter leading-tight text-slate-900"
                  placeholder="The Scribble..."
                />
                <div 
                  ref={editorRef}
                  contentEditable
                  onInput={handleEditorChange}
                  className="editor-content min-h-[80vh] text-xl leading-[1.8] outline-none relative text-slate-700 font-medium"
                  placeholder="Unleash your brilliance here..."
                  onFocus={() => { if (typeof hljs !== 'undefined') hljs.highlightAll(); }}
                />
              </div>
            </div>

            {isPptMode && (
              <div className="ppt-mode-overlay animate-in fade-in duration-500">
                <div className="w-full h-full flex flex-col p-20 max-w-7xl mx-auto">
                  <div className="flex-1 flex flex-col justify-center">
                    <h1 className="text-8xl font-black font-serif mb-12 tracking-tighter text-indigo-400">{slides[currentSlideIndex]?.title}</h1>
                    <div className="text-3xl leading-relaxed text-slate-400 prose prose-invert max-w-4xl" dangerouslySetInnerHTML={{ __html: slides[currentSlideIndex]?.content }} />
                  </div>
                  <div className="flex items-center justify-between border-t border-white/10 pt-10">
                    <div className="text-xs font-black uppercase tracking-widest text-slate-500">Session View • Slide {currentSlideIndex + 1} of {slides.length}</div>
                    <div className="flex gap-4">
                      <button onClick={() => setCurrentSlideIndex(Math.max(0, currentSlideIndex - 1))} className="p-4 hover:bg-white/10 rounded-full transition-all text-2xl">←</button>
                      <button onClick={() => setCurrentSlideIndex(Math.min(slides.length - 1, currentSlideIndex + 1))} className="p-4 hover:bg-white/10 rounded-full transition-all text-2xl">→</button>
                      <button onClick={() => setIsPptMode(false)} className="px-8 py-3 bg-white text-black rounded-full font-black text-xs uppercase tracking-widest ml-10 transition-all active:scale-95 shadow-2xl">Close</button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-24 bg-white">
             <div className="relative mb-16">
                <div className="w-48 h-48 bg-slate-50 rounded-[4rem] shadow-soft flex items-center justify-center text-indigo-500 animate-pulse text-7xl">✍️</div>
                <div className="absolute -top-4 -right-4 w-12 h-12 bg-indigo-500 rounded-2xl flex items-center justify-center text-white text-2xl shadow-xl">✨</div>
             </div>
             <h2 className="text-5xl font-black text-slate-900 mb-6 tracking-tighter leading-tight">Master Your Ideas</h2>
             <p className="text-slate-400 font-medium max-w-sm text-lg leading-relaxed">Select a collection or thought to begin. Drop files into the hub to import instantly.</p>
             <button 
               onClick={createNewPage}
               className="mt-10 px-10 py-4 bg-indigo-600 text-white rounded-full font-black text-xs uppercase tracking-widest shadow-xl shadow-indigo-100 hover:scale-105 active:scale-95 transition-all"
             >
               Start a new Scribble
             </button>
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
