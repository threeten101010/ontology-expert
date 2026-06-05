import { useState, useEffect } from 'react';
import * as Icons from 'lucide-react';
import { TEMPLATES } from './data/templates';
import type { OntologyTemplate } from './data/templates';
import type { Ontology, SemanticUniverse } from './types/ontology';
import { OntologyGraph } from './components/OntologyGraph';
import { OntologyEditor } from './components/OntologyEditor';
import { AiAssistant } from './components/AiAssistant';
import { DataUniverse } from './components/DataUniverse';
import { Dashboard } from './components/Dashboard';
import { SchemaEvolutionTimeline } from './components/SchemaEvolutionTimeline';

export default function App() {
  // Global Workspace State
  const [activeTemplate, setActiveTemplate] = useState<OntologyTemplate>(TEMPLATES[0]);
  const [ontology, setOntology] = useState<Ontology>(TEMPLATES[0].ontology);
  const [universe, setUniverse] = useState<SemanticUniverse>(TEMPLATES[0].universe);

  // Layout View State
  const [viewMode, setViewMode] = useState<'schema' | 'instance' | 'dashboard'>('schema');
  const [leftTab, setLeftTab] = useState<'ai' | 'schema-tree' | 'evolution'>('schema-tree');
  
  // Selection and Search state
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedNodeType, setSelectedNodeType] = useState<'objectType' | 'instance' | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [highlightedNodes, setHighlightedNodes] = useState<string[]>([]);

  // Logs stream state
  const [auditLogs, setAuditLogs] = useState<string[]>([
    'SYSTEM: Initializing Semantic Core v4.12.0...',
    'SECURITY: Sandboxed in developer local environment (DEV_MODE).',
    'DATABASE: In-memory Graph Database online.',
    'TEMPLATE: Loaded default "Lattice Tactical Defense" schema and telemetry tracks.',
  ]);

  // Load new template template
  const handleTemplateChange = (templateId: string) => {
    if (templateId === 'custom-blank') {
      const blankOntology: Ontology = { objectTypes: [], linkTypes: [], actionTypes: [] };
      const blankUniverse: SemanticUniverse = { objects: [], links: [] };
      setOntology(blankOntology);
      setUniverse(blankUniverse);
      setSelectedNodeId(null);
      setSelectedNodeType(null);
      setHighlightedNodes([]);
      addAuditLog('WORKSPACE_RESET: Cleared active schema and database. custom blank mode enabled.');
      // Create a mock template shell
      setActiveTemplate({
        id: 'custom-blank',
        name: 'Custom Blank Workspace',
        description: 'Empty canvas to build custom schema schemas and semantic universes.',
        category: 'Enterprise',
        ontology: blankOntology,
        universe: blankUniverse,
      });
      return;
    }

    const t = TEMPLATES.find((x) => x.id === templateId);
    if (t) {
      setActiveTemplate(t);
      setOntology(t.ontology);
      setUniverse(t.universe);
      setSelectedNodeId(null);
      setSelectedNodeType(null);
      setHighlightedNodes([]);
      addAuditLog(`TEMPLATE: Loaded environment template "${t.name}" into workspace`);
    }
  };

  const addAuditLog = (logMessage: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setAuditLogs((prev) => [`[${timestamp}] ${logMessage}`, ...prev]);
  };

  const clearAuditLogs = () => {
    setAuditLogs([]);
  };

  // Selection broker
  const handleSelectNode = (id: string | null, type: 'objectType' | 'instance' | null) => {
    setSelectedNodeId(id);
    setSelectedNodeType(type);
    if (id) {
      addAuditLog(`INSPECT: Selected node [${id}] of system type [${type || 'unknown'}]`);
    }
  };

  // Sync highlighting to search term
  useEffect(() => {
    if (searchQuery.length > 1) {
      const lowerQuery = searchQuery.toLowerCase();
      let matches: string[] = [];

      if (viewMode === 'schema') {
        matches = ontology.objectTypes
          .filter((t) => t.label.toLowerCase().includes(lowerQuery) || t.id.toLowerCase().includes(lowerQuery))
          .map((t) => t.id);
      } else {
        matches = universe.objects
          .filter(
            (o) =>
              o.id.toLowerCase().includes(lowerQuery) ||
              (o.properties.name && o.properties.name.toLowerCase().includes(lowerQuery))
          )
          .map((o) => o.id);
      }
      setHighlightedNodes(matches);
    } else {
      setHighlightedNodes([]);
    }
  }, [searchQuery, viewMode, ontology, universe]);

  // Sync left sidebar tab on view mode changes
  useEffect(() => {
    if (viewMode === 'instance') {
      setLeftTab('schema-tree'); // Used for query engine in instance mode
    }
  }, [viewMode]);

  // Helper to draw nice Lucide icons
  const getIcon = (name: string, className: string = 'w-4 h-4') => {
    const IconComponent = (Icons as any)[name] || Icons.HelpCircle;
    return <IconComponent className={className} />;
  };

  return (
    <div className="flex flex-col h-screen bg-[#05070f] font-sans text-slate-200 overflow-hidden select-none">
      
      {/* TACTICAL HEADER NAVBAR */}
      <header className="h-14 border-b border-slate-800/80 bg-[#070b16] px-4 flex items-center justify-between z-20">
        
        {/* Left Brand Area */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600/10 border border-blue-500/30 text-blue-400 shadow-lg shadow-blue-900/10">
            <Icons.Orbit className="w-5 h-5 animate-spin" style={{ animationDuration: '8s' }} />
            <div className="absolute w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold tracking-widest font-mono text-slate-200 flex items-center gap-1.5">
              SEMANTIC CORE <span className="text-[9px] text-blue-500 bg-blue-950/60 border border-blue-900/40 px-1.5 py-0.5 rounded font-bold">V4</span>
            </h1>
            <span className="text-[9px] text-slate-500 font-mono tracking-tight block -mt-0.5 select-none">
              Ontology Data Architect Studio
            </span>
          </div>
        </div>

        {/* Center Navigation Views Toggle */}
        <div className="flex bg-[#0a0f1d] border border-slate-800 p-1 rounded-xl gap-1">
          <button
            onClick={() => setViewMode('schema')}
            className={`flex-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
              viewMode === 'schema'
                ? 'bg-blue-600 text-slate-950 shadow-md shadow-blue-900/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icons.Layers className="w-3.5 h-3.5 inline mr-1" />
            Schema Space
          </button>
          <button
            onClick={() => setViewMode('instance')}
            className={`flex-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
              viewMode === 'instance'
                ? 'bg-emerald-600 text-slate-950 shadow-md shadow-emerald-900/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icons.Database className="w-3.5 h-3.5 inline mr-1" />
            Instance Universe
          </button>
          <button
            onClick={() => setViewMode('dashboard')}
            className={`flex-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
              viewMode === 'dashboard'
                ? 'bg-indigo-600 text-slate-950 shadow-md shadow-indigo-900/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icons.BarChart3 className="w-3.5 h-3.5 inline mr-1" />
            Dashboard Telemetry
          </button>
        </div>

        {/* Right Controls & Search */}
        <div className="flex items-center gap-3">
          
          {/* Template Selector dropdown */}
          <div className="flex items-center gap-2">
            <Icons.Files className="w-4 h-4 text-slate-500" />
            <select
              className="bg-[#0a0f1d] border border-slate-800 focus:outline-none focus:border-blue-500 rounded-lg px-2.5 py-1.5 text-xs text-slate-300 font-mono"
              value={activeTemplate.id}
              onChange={(e) => handleTemplateChange(e.target.value)}
            >
              {TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
              <option value="custom-blank">Custom Blank Canvas</option>
            </select>
          </div>

          {/* Search bar (only visible when not in dashboard) */}
          {viewMode !== 'dashboard' && (
            <div className="relative flex items-center">
              <Icons.Search className="absolute left-2.5 w-3.5 h-3.5 text-slate-500" />
              <input
                type="text"
                className="bg-[#0a0f1d] border border-slate-800 hover:border-slate-750 focus:border-blue-500 focus:outline-none rounded-lg pl-8 pr-3 py-1.5 text-xs font-mono text-slate-300 w-44 transition-all"
                placeholder={viewMode === 'schema' ? 'Search schemas...' : 'Search records...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 text-slate-500 hover:text-slate-300"
                >
                  <Icons.X className="w-3 h-3" />
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      {/* CORE WORKSPACE CONTENT SHELL */}
      <div className="flex flex-1 h-[calc(100vh-3.5rem)] overflow-hidden">
        
        {/* LEFT SIDEBAR (AI assistant / Schema Tree Selector / Snapshots) */}
        {viewMode !== 'dashboard' && (
          <aside className="w-80 border-r border-slate-850 flex flex-col bg-[#070b14] shrink-0">
            {viewMode === 'schema' ? (
              /* TAB NAVIGATION FOR SCHEMA LEFT BAR */
              <>
                <div className="flex border-b border-slate-850 p-2 gap-2 bg-[#090e1a]/80">
                  <button
                    onClick={() => setLeftTab('schema-tree')}
                    className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10px] font-mono font-bold transition-all ${
                      leftTab === 'schema-tree'
                        ? 'bg-blue-600/10 border border-blue-500/30 text-blue-400 font-bold'
                        : 'border border-transparent text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Icons.FolderTree className="w-3 h-3" />
                    Model Tree
                  </button>
                  <button
                    onClick={() => setLeftTab('ai')}
                    className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10px] font-mono font-bold transition-all ${
                      leftTab === 'ai'
                        ? 'bg-blue-600/10 border border-blue-500/30 text-blue-400 font-bold'
                        : 'border border-transparent text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Icons.Bot className="w-3 h-3" />
                    AI Architect
                  </button>
                  <button
                    onClick={() => setLeftTab('evolution')}
                    className={`flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-[10px] font-mono font-bold transition-all ${
                      leftTab === 'evolution'
                        ? 'bg-blue-600/10 border border-blue-500/30 text-blue-400 font-bold'
                        : 'border border-transparent text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <Icons.History className="w-3 h-3" />
                    Evolution
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar">
                  {leftTab === 'schema-tree' ? (
                    /* SCHEMA TREE COMPONENT */
                    <div className="p-4 space-y-4">
                      {/* Description Card */}
                      <div className="bg-[#0f172a]/20 border border-slate-850 rounded-xl p-3.5 space-y-1.5">
                        <span className="text-[10px] font-mono font-bold text-blue-400 uppercase tracking-widest block">
                          Active Blueprint
                        </span>
                        <h4 className="text-xs font-bold font-sans text-slate-200">{activeTemplate.name}</h4>
                        <p className="text-[10px] text-slate-400 leading-normal font-sans">
                          {activeTemplate.description}
                        </p>
                      </div>

                      {/* Schema Nodes Tree */}
                      <div className="space-y-4 pt-1">
                        <div className="space-y-2">
                          <span className="text-[10px] font-mono font-bold tracking-widest text-slate-500 uppercase block select-none">
                            Object Entity Types ({ontology.objectTypes.length})
                          </span>
                          <div className="space-y-1.5">
                            {ontology.objectTypes.map((t) => (
                              <div
                                key={t.id}
                                onClick={() => handleSelectNode(t.id, 'objectType')}
                                className={`flex items-center justify-between p-2.5 rounded-xl border transition-all cursor-pointer ${
                                  selectedNodeId === t.id && selectedNodeType === 'objectType'
                                    ? 'bg-blue-600/15 border-blue-500 text-blue-400 shadow-inner'
                                    : 'bg-slate-950/50 border-slate-900 hover:border-slate-850 hover:bg-slate-900/30 text-slate-300'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  {getIcon(t.icon, 'w-4 h-4 text-slate-400')}
                                  <span className="text-xs font-bold font-sans">{t.label}</span>
                                </div>
                                <span className="text-[9px] font-mono bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded text-slate-400">
                                  {t.properties.length} Props
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="space-y-2 pt-1.5">
                          <span className="text-[10px] font-mono font-bold tracking-widest text-slate-500 uppercase block select-none">
                            Link Relationships ({ontology.linkTypes.length})
                          </span>
                          <div className="space-y-1.5">
                            {ontology.linkTypes.map((l) => (
                              <div
                                key={l.id}
                                className="flex flex-col p-2.5 bg-slate-950/40 border border-slate-900 rounded-xl text-xs"
                              >
                                <span className="font-bold text-slate-300 font-sans">{l.label}</span>
                                <div className="flex items-center justify-between text-[9px] font-mono text-slate-500 mt-1 select-none">
                                  <span className="text-blue-500">{l.sourceTypeId}</span>
                                  <Icons.ChevronRight className="w-2.5 h-2.5" />
                                  <span className="text-blue-500">{l.targetTypeId}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : leftTab === 'ai' ? (
                    /* AI ONTOLOGY ASSISTANT */
                    <AiAssistant
                      ontology={ontology}
                      onUpdateOntology={setOntology}
                      onAddAuditLog={addAuditLog}
                    />
                  ) : (
                    /* SCHEMA SNAPSHOT EVOLUTION TIMELINE */
                    <SchemaEvolutionTimeline
                      currentOntology={ontology}
                      onRestoreOntology={setOntology}
                      onAddAuditLog={addAuditLog}
                    />
                  )}
                </div>
              </>
            ) : (
              /* INSTANCE MODE LEFT PANEL (Database query universe) */
              <DataUniverse
                ontology={ontology}
                universe={universe}
                onUpdateUniverse={setUniverse}
                onAddAuditLog={addAuditLog}
                onHighlightNodes={setHighlightedNodes}
                onSelectNode={handleSelectNode}
              />
            )}
          </aside>
        )}

        {/* MAIN VISUAL CANVAS SCREEN */}
        <main className="flex-1 h-full overflow-hidden relative">
          {viewMode === 'dashboard' ? (
            /* TELEMETRY ANALYTICS DASHBOARD */
            <div className="w-full h-full overflow-y-auto p-6 bg-[#070b15] custom-scrollbar">
              <Dashboard
                templateId={activeTemplate.id}
                ontology={ontology}
                universe={universe}
                auditLogs={auditLogs}
                onClearLogs={clearAuditLogs}
              />
            </div>
          ) : (
            /* LIVE INTERACTIVE GRAPH WORKSPACE */
            <OntologyGraph
              viewMode={viewMode}
              ontology={ontology}
              universe={universe}
              selectedNodeId={selectedNodeId}
              onSelectNode={handleSelectNode}
              searchQuery={searchQuery}
              highlightedNodes={highlightedNodes}
            />
          )}
        </main>

        {/* RIGHT SIDEBAR (Inspect Properties / Schema Editors / Actions dispatchers) */}
        {viewMode !== 'dashboard' && (
          <aside className="w-80 border-l border-slate-850 shrink-0 bg-[#070b14]">
            <OntologyEditor
              viewMode={viewMode}
              ontology={ontology}
              universe={universe}
              selectedId={selectedNodeId}
              selectedType={selectedNodeType}
              onUpdateOntology={setOntology}
              onUpdateUniverse={setUniverse}
              onSelectNode={handleSelectNode}
              onAddAuditLog={addAuditLog}
            />
          </aside>
        )}

      </div>
    </div>
  );
}
