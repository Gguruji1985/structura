import { useState, useRef, useEffect } from "react";

const C = {
  bg: '#0b0b12', surface: '#12121e', border: '#1c1c30',
  accent: '#6366f1', text: '#e2e2f0', muted: '#52527a',
  green: '#22c55e', yellow: '#eab308', orange: '#f97316', red: '#ef4444',
};

const severityColor = s => ({ low: C.green, medium: C.yellow, high: C.orange, critical: C.red }[s] || C.muted);
const statusColor   = s => ({ healthy: C.green, warning: C.yellow, critical: C.red }[s] || C.muted);
const scoreColor    = n => n >= 8 ? C.green : n >= 6 ? C.yellow : n >= 4 ? C.orange : C.red;
const initials      = name => name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

export default function Structura() {
  const [nodes, setNodes]         = useState([{ id: 1, name: "CEO", title: "Chief Executive", team: "Executive", reportsTo: null, x: 300, y: 60 }]);
  const [form, setForm]           = useState({ name: '', title: '', team: '', reportsTo: '' });
  const [orgType, setOrgType]     = useState('startup');
  const [orgSize, setOrgSize]     = useState('10-50');
  const [analysis, setAnalysis]   = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [selected, setSelected]   = useState(null);
  const [dragging, setDragging]   = useState(null);
  const [zoom, setZoom]           = useState(1);
  const [pan, setPan]             = useState({ x: 0, y: 0 });
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [viewMode, setViewMode]   = useState('canvas');
  const [analysisOpen, setAnalysisOpen] = useState(true);

  const offsetRef   = useRef({ x: 0, y: 0 });
  const panStartRef = useRef({ mx: 0, my: 0, px: 0, py: 0 });
  const panRef      = useRef({ x: 0, y: 0 });
  const canvasRef   = useRef(null);
  const nextId      = useRef(2);

  useEffect(() => { panRef.current = pan; }, [pan]);

  // font
  useEffect(() => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&display=swap';
    document.head.appendChild(link);
    return () => document.head.removeChild(link);
  }, []);

  // space key
  useEffect(() => {
    const down = (e) => { if (e.code === 'Space' && e.target.tagName !== 'INPUT') { e.preventDefault(); setSpaceHeld(true); } };
    const up   = (e) => { if (e.code === 'Space') setSpaceHeld(false); };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  // node drag
  useEffect(() => {
    if (!dragging) return;
    const onMove = (e) => {
      const rect = canvasRef.current?.getBoundingClientRect();
      if (!rect) return;
      const x = (e.clientX - rect.left - panRef.current.x) / zoom - offsetRef.current.x;
      const y = (e.clientY - rect.top  - panRef.current.y) / zoom - offsetRef.current.y;
      setNodes(prev => prev.map(n => n.id === dragging ? { ...n, x: Math.max(10, x), y: Math.max(10, y) } : n));
    };
    const onUp = () => setDragging(null);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }, [dragging, zoom]);

  // canvas pan
  useEffect(() => {
    if (!isPanning) return;
    const onMove = (e) => {
      setPan({ x: panStartRef.current.px + e.clientX - panStartRef.current.mx, y: panStartRef.current.py + e.clientY - panStartRef.current.my });
    };
    const onUp = () => setIsPanning(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }, [isPanning]);

  // scroll zoom
  useEffect(() => {
    const el = canvasRef.current;
    if (!el || viewMode !== 'canvas') return;
    const onWheel = (e) => { e.preventDefault(); setZoom(z => Math.max(0.3, Math.min(3, z - e.deltaY * 0.001))); };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [viewMode]);

  const onCanvasMouseDown = (e) => {
    if (spaceHeld || e.button === 1) {
      e.preventDefault();
      panStartRef.current = { mx: e.clientX, my: e.clientY, px: panRef.current.x, py: panRef.current.y };
      setIsPanning(true);
    }
  };

  const onNodeMouseDown = (e, id) => {
    if (spaceHeld) return;
    e.stopPropagation();
    const rect = canvasRef.current.getBoundingClientRect();
    const node = nodes.find(n => n.id === id);
    offsetRef.current = { x: (e.clientX - rect.left - panRef.current.x) / zoom - node.x, y: (e.clientY - rect.top - panRef.current.y) / zoom - node.y };
    setDragging(id);
    setSelected(id);
  };

  const addNode = () => {
    if (!form.name.trim()) return;
    setNodes(prev => [...prev, { id: nextId.current++, name: form.name.trim(), title: form.title.trim() || 'Employee', team: form.team.trim() || 'General', reportsTo: form.reportsTo ? parseInt(form.reportsTo) : null, x: 100 + Math.random() * 400, y: 80 + Math.random() * 300 }]);
    setForm({ name: '', title: '', team: '', reportsTo: '' });
  };

  const deleteNode = (id) => {
    setNodes(prev => prev.filter(n => n.id !== id).map(n => ({ ...n, reportsTo: n.reportsTo === id ? null : n.reportsTo })));
    if (selected === id) setSelected(null);
  };

  const resetView = () => { setZoom(1); setPan({ x: 0, y: 0 }); };

  const buildPrompt = () => {
    const lines = nodes.map(n => {
      const parent = nodes.find(p => p.id === n.reportsTo);
      const reports = nodes.filter(c => c.reportsTo === n.id);
      return `- ${n.name} (${n.title}): reports to ${parent?.name || 'nobody'}, direct reports: ${reports.length} (${reports.map(r => r.name).join(', ') || 'none'})`;
    }).join('\n');
    return `Analyze this ${orgType} org structure (~${orgSize} employees, ${nodes.length} roles defined):\n\n${lines}\n\nRespond ONLY with valid JSON, no markdown:\n{"overall_score":<1-10>,"status":"healthy|warning|critical","summary":"<2 sentences>","weak_points":[{"title":"<short>","severity":"low|medium|high|critical","description":"<why it matters>","fix":"<concrete suggestion>"}],"strengths":["<string>"]}`;
  };

  const analyze = async () => {
    if (nodes.length < 2) return;
    setAnalyzing(true); setAnalysis(null);
    try {
      const res  = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: 'claude-sonnet-4-20250514', max_tokens: 1000, messages: [{ role: 'user', content: buildPrompt() }] }) });
      const data = await res.json();
      setAnalysis(JSON.parse((data.content?.[0]?.text || '').replace(/```json|```/g, '').trim()));
    } catch { setAnalysis({ error: true }); }
    setAnalyzing(false);
  };

  const connections = nodes.filter(n => n.reportsTo !== null).map(n => {
    const parent = nodes.find(p => p.id === n.reportsTo);
    if (!parent) return null;
    const x1 = parent.x, y1 = parent.y + 22, x2 = n.x, y2 = n.y - 22, mid = (y1 + y2) / 2;
    return <path key={`${parent.id}-${n.id}`} d={`M${x1},${y1} C${x1},${mid} ${x2},${mid} ${x2},${y2}`} stroke={C.border} strokeWidth="1.5" fill="none" strokeDasharray="5 3" opacity="0.9" />;
  });

  const inp = (extra = {}) => ({ style: { width: '100%', background: C.surface, border: `1px solid ${C.border}`, color: C.text, padding: '7px 9px', borderRadius: 5, fontSize: 11, fontFamily: 'inherit', boxSizing: 'border-box', outline: 'none', ...extra } });
  const tbtn = (active) => ({ style: { background: active ? C.accent : 'transparent', border: `1px solid ${active ? C.accent : C.border}`, color: active ? '#fff' : C.muted, padding: '5px 12px', borderRadius: 5, cursor: 'pointer', fontSize: 10, fontFamily: 'inherit', letterSpacing: 1 } });

  const NodeView = () => {
    const getLevel = (id, visited = new Set()) => {
      if (visited.has(id)) return 0; visited.add(id);
      const node = nodes.find(n => n.id === id);
      return !node || !node.reportsTo ? 0 : 1 + getLevel(node.reportsTo, visited);
    };
    const levels = Object.fromEntries(nodes.map(n => [n.id, getLevel(n.id)]));
    const sorted = [...nodes].sort((a, b) => levels[a.id] - levels[b.id]);
    const palette = ['#6366f1','#22c55e','#eab308','#f97316','#ef4444','#06b6d4','#a855f7'];
    return (
      <div style={{ padding: 20, overflowY: 'auto', height: '100%', boxSizing: 'border-box' }}>
        <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 16 }}>NODE VIEW · {nodes.length} ROLES</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
          {sorted.map(n => {
            const parent     = nodes.find(p => p.id === n.reportsTo);
            const directReps = nodes.filter(c => c.reportsTo === n.id);
            const isRoot     = !n.reportsTo;
            const color      = palette[levels[n.id] % palette.length];
            return (
              <div key={n.id} onClick={() => setSelected(n.id)} style={{ padding: 14, background: C.surface, borderRadius: 8, border: `1px solid ${selected === n.id ? color : C.border}`, cursor: 'pointer', position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 2, background: color, opacity: 0.7 }} />
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: '50%', background: color + '22', border: `1px solid ${color}50`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600, color, flexShrink: 0 }}>{initials(n.name)}</div>
                  <div style={{ overflow: 'hidden' }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: C.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.name}</div>
                    <div style={{ fontSize: 9, color: C.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.title}</div>
                  </div>
                </div>
                <div style={{ fontSize: 9, color: C.muted, lineHeight: 1.9, borderTop: `1px solid ${C.border}`, paddingTop: 8 }}>
                  <div>Level <span style={{ color: C.text }}>{levels[n.id]}</span>{isRoot ? <span style={{ color, marginLeft: 6 }}>· ROOT</span> : ''}</div>
                  <div>Reports to <span style={{ color: C.text }}>{parent?.name || '—'}</span></div>
                  <div>Manages <span style={{ color: C.text }}>{directReps.length}</span>{directReps.length > 0 && <span style={{ color: C.muted }}> · {directReps.map(r => r.name).join(', ')}</span>}</div>
                </div>
                <button onClick={e => { e.stopPropagation(); deleteNode(n.id); }} style={{ position: 'absolute', top: 8, right: 8, background: 'none', border: 'none', color: C.muted, cursor: 'pointer', fontSize: 14, lineHeight: 1, padding: 2 }}>×</button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const canvasCursor = isPanning ? 'grabbing' : spaceHeld ? 'grab' : dragging ? 'grabbing' : 'default';

  return (
    <div style={{ fontFamily: "'IBM Plex Mono','Courier New',monospace", background: C.bg, height: '100vh', color: C.text, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* Header */}
      <div style={{ padding: '10px 18px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
          <span style={{ fontSize: 15, fontWeight: 600, letterSpacing: 2 }}>STRUCTURA</span>
          <span style={{ fontSize: 9, color: C.muted, letterSpacing: 1 }}>ORG HEALTH ANALYZER</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', gap: 4, background: C.surface, padding: 3, borderRadius: 6, border: `1px solid ${C.border}` }}>
            <button {...tbtn(viewMode === 'canvas')} onClick={() => setViewMode('canvas')}>⬡ CANVAS</button>
            <button {...tbtn(viewMode === 'nodes')}  onClick={() => setViewMode('nodes')}>⊞ NODES</button>
          </div>
          <button onClick={analyze} disabled={analyzing || nodes.length < 2} style={{ background: analyzing ? C.border : C.accent, color: '#fff', border: 'none', padding: '7px 16px', borderRadius: 5, cursor: nodes.length < 2 || analyzing ? 'not-allowed' : 'pointer', fontSize: 10, fontFamily: 'inherit', letterSpacing: 2, opacity: nodes.length < 2 ? 0.4 : 1 }}>
            {analyzing ? 'SCANNING...' : 'ANALYZE →'}
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

        {/* Left panel */}
        <div style={{ width: 205, borderRight: `1px solid ${C.border}`, padding: 13, overflowY: 'auto', flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 13 }}>
          <div>
            <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 6 }}>ORG TYPE</div>
            <select value={orgType} onChange={e => setOrgType(e.target.value)} {...inp()}>
              <option value="startup">Startup</option><option value="SME">SME</option>
              <option value="corporation">Corporation</option><option value="nonprofit">Nonprofit</option>
              <option value="government_dept">Gov. Department</option>
            </select>
          </div>
          <div>
            <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 6 }}>TEAM SIZE</div>
            <select value={orgSize} onChange={e => setOrgSize(e.target.value)} {...inp()}>
              <option value="5-10">5 – 10</option><option value="10-50">10 – 50</option>
              <option value="50-200">50 – 200</option><option value="200-500">200 – 500</option>
            </select>
          </div>
          <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 13 }}>
            <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 8 }}>ADD ROLE</div>
            <input placeholder="Name"         value={form.name}  onChange={e => setForm(p => ({ ...p, name: e.target.value }))}  onKeyDown={e => e.key === 'Enter' && addNode()} {...inp({ marginBottom: 7 })} />
            <input placeholder="Title / Role" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} onKeyDown={e => e.key === 'Enter' && addNode()} {...inp({ marginBottom: 7 })} />
            <select value={form.team} onChange={e => setForm(p => ({ ...p, team: e.target.value }))} {...inp({ marginBottom: 7 })}>
              <option value="">Team / Department</option>
              {['Executive','Engineering','Product','Design','Marketing','Sales','Finance','HR','Legal','Operations','Security','Support','Research'].map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <select value={form.reportsTo} onChange={e => setForm(p => ({ ...p, reportsTo: e.target.value }))} {...inp({ marginBottom: 10 })}>
              <option value="">Reports to — none</option>
              {nodes.map(n => <option key={n.id} value={n.id}>{n.name}</option>)}
            </select>
            <button onClick={addNode} style={{ width: '100%', background: 'transparent', border: `1px solid ${C.accent}`, color: C.accent, padding: 7, borderRadius: 5, cursor: 'pointer', fontSize: 11, fontFamily: 'inherit', letterSpacing: 1 }}>+ ADD NODE</button>
          </div>
          <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 13 }}>
            <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 8 }}>NODES · {nodes.length}</div>
            {nodes.map(n => (
              <div key={n.id} onClick={() => setSelected(n.id)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '5px 7px', marginBottom: 3, borderRadius: 4, background: selected === n.id ? C.border : 'transparent', cursor: 'pointer', border: `1px solid ${selected === n.id ? C.accent + '50' : 'transparent'}` }}>
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ fontSize: 11, color: C.text,  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.name}</div>
                  <div style={{ fontSize: 9,  color: C.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.title}</div>
                </div>
                <button onClick={e => { e.stopPropagation(); deleteNode(n.id); }} style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', fontSize: 16, padding: '0 2px', lineHeight: 1, flexShrink: 0 }}>×</button>
              </div>
            ))}
          </div>
        </div>

        {/* Centre */}
        <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
          {viewMode === 'canvas' ? (
            <div ref={canvasRef} onMouseDown={onCanvasMouseDown} style={{ width: '100%', height: '100%', position: 'relative', overflow: 'hidden', cursor: canvasCursor, userSelect: 'none' }}>
              {/* grid */}
              <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0.1, pointerEvents: 'none' }}>
                <defs><pattern id="g" width="36" height="36" patternUnits="userSpaceOnUse"><path d="M 36 0 L 0 0 0 36" fill="none" stroke={C.muted} strokeWidth="0.5" /></pattern></defs>
                <rect width="100%" height="100%" fill="url(#g)" />
              </svg>

              {/* pan+zoom layer */}
              <div style={{ position: 'absolute', inset: 0, transform: `translate(${pan.x}px,${pan.y}px) scale(${zoom})`, transformOrigin: 'top left', width: `${100 / zoom}%`, height: `${100 / zoom}%` }}>
                <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                  {connections}
                </svg>
                {nodes.map(n => {
                  const directReports = nodes.filter(c => c.reportsTo === n.id).length;
                  const isRoot = !n.reportsTo;
                  return (
                    <div key={n.id} onMouseDown={e => onNodeMouseDown(e, n.id)} style={{ position: 'absolute', left: n.x - 64, top: n.y - 24, width: 128, padding: '8px 10px', background: selected === n.id ? '#16162a' : C.surface, border: `1px solid ${selected === n.id ? C.accent : isRoot ? C.accent + '60' : C.border}`, borderRadius: 6, cursor: spaceHeld ? 'grab' : 'grab', userSelect: 'none', zIndex: dragging === n.id ? 10 : 1, boxShadow: isRoot ? `0 0 20px ${C.accent}20` : 'none' }}>
                      {isRoot && <div style={{ position: 'absolute', top: -1, right: 8, fontSize: 8, color: C.accent, letterSpacing: 1 }}>ROOT</div>}
                      <div style={{ fontSize: 11, fontWeight: 600, color: isRoot ? C.accent : C.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.name}</div>
                      <div style={{ fontSize: 9, color: C.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.title}</div>
                      {n.team && <div style={{ display: 'inline-block', marginTop: 4, fontSize: 8, color: C.accent, background: C.accent + '18', border: `1px solid ${C.accent}40`, borderRadius: 3, padding: '1px 5px', letterSpacing: 0.5 }}>{n.team}</div>}
                      {directReports > 0 && <div style={{ fontSize: 8, color: C.muted, marginTop: 2 }}>↳ {directReports} report{directReports > 1 ? 's' : ''}</div>}
                    </div>
                  );
                })}
                {nodes.length === 1 && (
                  <div style={{ position: 'absolute', top: '45%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center', color: C.muted, fontSize: 11, pointerEvents: 'none', lineHeight: 2.2 }}>
                    <div>add roles using the left panel</div>
                    <div style={{ fontSize: 9 }}>hold <span style={{ color: C.text, background: C.border, padding: '1px 5px', borderRadius: 3 }}>Space</span> + drag to pan · scroll to zoom</div>
                  </div>
                )}
              </div>

              {/* space hint badge */}
              {spaceHeld && (
                <div style={{ position: 'absolute', top: 12, left: '50%', transform: 'translateX(-50%)', background: C.accent + 'dd', color: '#fff', fontSize: 9, letterSpacing: 2, padding: '4px 12px', borderRadius: 20, pointerEvents: 'none' }}>
                  PAN MODE
                </div>
              )}

              {/* zoom + pan controls */}
              <div style={{ position: 'absolute', bottom: 14, left: '50%', transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: 6, background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, padding: '5px 10px' }}>
                <button onClick={() => setZoom(z => Math.max(0.3, z - 0.15))} style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: '0 4px', fontFamily: 'inherit' }}>−</button>
                <span style={{ fontSize: 10, color: C.muted, minWidth: 36, textAlign: 'center' }}>{Math.round(zoom * 100)}%</span>
                <button onClick={() => setZoom(z => Math.min(3,  z + 0.15))} style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', fontSize: 16, lineHeight: 1, padding: '0 4px', fontFamily: 'inherit' }}>+</button>
                <div style={{ width: 1, height: 14, background: C.border }} />
                <button onClick={resetView} style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', fontSize: 9, letterSpacing: 1, fontFamily: 'inherit', padding: '0 2px' }}>RESET</button>
              </div>

              {/* pan hint — bottom right */}
              <div style={{ position: 'absolute', bottom: 14, right: 14, fontSize: 9, color: C.muted, pointerEvents: 'none' }}>
                hold <span style={{ color: C.text, background: C.border, padding: '1px 4px', borderRadius: 3 }}>Space</span> + drag to pan
              </div>
            </div>
          ) : <NodeView /> }
        </div>

        {/* Right panel */}
        <div style={{ width: analysisOpen ? 265 : 38, borderLeft: `1px solid ${C.border}`, flexShrink: 0, transition: 'width 0.2s ease', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '10px 12px', borderBottom: `1px solid ${C.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, gap: 6 }}>
            {analysisOpen && <span style={{ fontSize: 9, color: C.muted, letterSpacing: 2, whiteSpace: 'nowrap' }}>ANALYSIS RESULTS</span>}
            <button onClick={() => setAnalysisOpen(o => !o)} title={analysisOpen ? 'Minimize' : 'Expand'} style={{ background: 'none', border: `1px solid ${C.border}`, color: C.muted, cursor: 'pointer', borderRadius: 4, padding: '3px 7px', fontSize: 11, fontFamily: 'inherit', flexShrink: 0, lineHeight: 1 }}>
              {analysisOpen ? '→' : '←'}
            </button>
          </div>
          {analysisOpen && (
            <div style={{ padding: 13, overflowY: 'auto', flex: 1 }}>
              {!analysis && !analyzing && (
                <div style={{ color: C.muted, fontSize: 10, lineHeight: 1.8 }}>
                  <div style={{ marginBottom: 12 }}>build your org chart, then click ANALYZE →</div>
                  <div style={{ padding: 10, background: C.surface, borderRadius: 6, border: `1px solid ${C.border}`, lineHeight: 2 }}>
                    <div style={{ color: C.text, marginBottom: 4, fontSize: 9, letterSpacing: 1 }}>WHAT GETS CHECKED</div>
                    {['Power concentration','Span of control','Chain of command','Succession gaps','Info bottlenecks','Audit weaknesses'].map(t => <div key={t}>· {t}</div>)}
                  </div>
                </div>
              )}
              {analyzing && (
                <div style={{ textAlign: 'center', marginTop: 60, color: C.muted, fontSize: 11, lineHeight: 2.2 }}>
                  <div style={{ fontSize: 20, marginBottom: 8 }}>⟳</div>
                  <div>scanning structure</div>
                  <div style={{ fontSize: 9 }}>identifying weak points...</div>
                </div>
              )}
              {analysis?.error && <div style={{ color: C.red, fontSize: 11, padding: 10, background: C.surface, borderRadius: 6, border: `1px solid ${C.red}30` }}>analysis failed — check API and retry.</div>}
              {analysis && !analysis.error && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ padding: '12px 10px', background: C.surface, borderRadius: 6, border: `1px solid ${C.border}`, textAlign: 'center' }}>
                    <div style={{ fontSize: 36, fontWeight: 600, color: scoreColor(analysis.overall_score), lineHeight: 1 }}>{analysis.overall_score}<span style={{ fontSize: 14, color: C.muted }}>/10</span></div>
                    <div style={{ fontSize: 9, color: statusColor(analysis.status), letterSpacing: 2, marginTop: 6 }}>● {analysis.status?.toUpperCase()}</div>
                  </div>
                  <div style={{ fontSize: 10, color: C.muted, lineHeight: 1.7, borderLeft: `2px solid ${C.border}`, paddingLeft: 10 }}>{analysis.summary}</div>
                  {analysis.weak_points?.length > 0 && (
                    <div>
                      <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 8 }}>WEAK POINTS · {analysis.weak_points.length}</div>
                      {analysis.weak_points.map((wp, i) => (
                        <div key={i} style={{ marginBottom: 8, padding: 10, background: C.surface, borderRadius: 6, borderLeft: `3px solid ${severityColor(wp.severity)}` }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                            <span style={{ fontSize: 11, fontWeight: 600, color: C.text }}>{wp.title}</span>
                            <span style={{ fontSize: 8, color: severityColor(wp.severity), letterSpacing: 1 }}>{wp.severity?.toUpperCase()}</span>
                          </div>
                          <div style={{ fontSize: 10, color: C.muted, lineHeight: 1.6, marginBottom: 6 }}>{wp.description}</div>
                          <div style={{ fontSize: 10, color: C.accent, lineHeight: 1.5 }}>→ {wp.fix}</div>
                        </div>
                      ))}
                    </div>
                  )}
                  {analysis.strengths?.length > 0 && (
                    <div>
                      <div style={{ fontSize: 9, color: C.muted, letterSpacing: 2, marginBottom: 8 }}>STRENGTHS</div>
                      {analysis.strengths.map((s, i) => <div key={i} style={{ fontSize: 10, color: C.green, lineHeight: 1.6, marginBottom: 4 }}>✓ {s}</div>)}
                    </div>
                  )}
                  <button onClick={analyze} style={{ background: 'transparent', border: `1px solid ${C.border}`, color: C.muted, padding: 7, borderRadius: 5, cursor: 'pointer', fontSize: 10, fontFamily: 'inherit', letterSpacing: 1 }}>RE-ANALYZE</button>
                </div>
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
