import React, { useState, useEffect } from 'react';
import * as Icons from 'lucide-react';
import type { Ontology, SemanticUniverse, ObjectInstance, LinkInstance, QueryResult, QueryCondition } from '../types/ontology';

interface DataUniverseProps {
  ontology: Ontology;
  universe: SemanticUniverse;
  onUpdateUniverse: (universe: SemanticUniverse) => void;
  onAddAuditLog: (log: string) => void;
  onHighlightNodes: (nodeIds: string[]) => void;
  onSelectNode: (id: string | null, type: 'objectType' | 'instance' | null) => void;
}

export const DataUniverse: React.FC<DataUniverseProps> = ({
  ontology,
  universe,
  onUpdateUniverse,
  onAddAuditLog,
  onHighlightNodes,
  onSelectNode,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'query' | 'records' | 'links'>('query');

  // Selected object type for records tab
  const [selectedObjTypeId, setSelectedObjTypeId] = useState<string>(ontology.objectTypes[0]?.id || '');

  // Custom Record Form State
  const [newRecordId, setNewRecordId] = useState('');
  const [newRecordProps, setNewRecordProps] = useState<Record<string, string>>({});

  // Custom Link Form State
  const [selectedLinkTypeId, setSelectedLinkTypeId] = useState<string>(ontology.linkTypes[0]?.id || '');
  const [linkSourceInstId, setLinkSourceInstId] = useState('');
  const [linkTargetInstId, setLinkTargetInstId] = useState('');

  // Structured Query State
  const [queryTargetType, setQueryTargetType] = useState<string>(ontology.objectTypes[0]?.id || '');
  const [queryConditions, setQueryConditions] = useState<QueryCondition[]>([]);
  const [queryHasRelation, setQueryHasRelation] = useState(false);
  const [queryRelationLinkType, setQueryRelationLinkType] = useState('');
  const [queryRelationTargetType, setQueryRelationTargetType] = useState('');
  const [queryRelationConditions, setQueryRelationConditions] = useState<QueryCondition[]>([]);

  // Natural Language Query State
  const [nlQueryInput, setNlQueryInput] = useState('');

  // Query Output Results
  const [queryResult, setQueryResult] = useState<QueryResult | null>(null);

  // Sync types on ontology changes
  useEffect(() => {
    if (ontology.objectTypes.length > 0) {
      if (!selectedObjTypeId) setSelectedObjTypeId(ontology.objectTypes[0].id);
      if (!queryTargetType) setQueryTargetType(ontology.objectTypes[0].id);
    }
    if (ontology.linkTypes.length > 0 && !selectedLinkTypeId) {
      setSelectedLinkTypeId(ontology.linkTypes[0].id);
    }
  }, [ontology]);

  // Set default form property values when Object Type changes in Records
  useEffect(() => {
    const objType = ontology.objectTypes.find((t) => t.id === selectedObjTypeId);
    if (objType) {
      const defaults: Record<string, string> = {};
      objType.properties.forEach((p) => {
        if (p.name !== 'id') {
          defaults[p.name] = p.type === 'number' ? '0' : p.type === 'boolean' ? 'false' : '';
        }
      });
      setNewRecordProps(defaults);
      setNewRecordId('');
    }
  }, [selectedObjTypeId, ontology]);

  // Add condition to query
  const addQueryCondition = (isRelation: boolean) => {
    const targetType = isRelation ? queryRelationTargetType : queryTargetType;
    const objType = ontology.objectTypes.find((t) => t.id === targetType);
    if (!objType || objType.properties.length === 0) return;

    const firstProp = objType.properties[0].name;
    const newCond: QueryCondition = {
      property: firstProp,
      operator: 'equals',
      value: '',
    };

    if (isRelation) {
      setQueryRelationConditions([...queryRelationConditions, newCond]);
    } else {
      setQueryConditions([...queryConditions, newCond]);
    }
  };

  const removeQueryCondition = (idx: number, isRelation: boolean) => {
    if (isRelation) {
      setQueryRelationConditions(queryRelationConditions.filter((_, i) => i !== idx));
    } else {
      setQueryConditions(queryConditions.filter((_, i) => i !== idx));
    }
  };

  const updateConditionValue = (idx: number, isRelation: boolean, field: keyof QueryCondition, val: any) => {
    const updater = (prev: QueryCondition[]) => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: val };
      return next;
    };

    if (isRelation) {
      setQueryRelationConditions(updater);
    } else {
      setQueryConditions(updater);
    }
  };

  // Compile Natural Language to Structured Query (Simulated)
  const compileAndRunNlQuery = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nlQueryInput.trim()) return;

    onAddAuditLog(`QUERY_PARSER: Compiling Natural Language Query "${nlQueryInput}"...`);
    const qLower = nlQueryInput.toLowerCase();

    // Default setup
    let targetType = ontology.objectTypes[0]?.id || '';
    let conditions: QueryCondition[] = [];
    let hasRelation = false;
    let relLinkType = '';
    let relTargetType = '';
    let relConditions: QueryCondition[] = [];

    // Analyze target entities
    if (qLower.includes('asset') || qLower.includes('drone') || qLower.includes('ugv') || qLower.includes('tower')) {
      targetType = 'asset';
      if (qLower.includes('low battery') || qLower.includes('battery low')) {
        conditions.push({ property: 'batteryLevel', operator: 'less_than', value: '50' });
      }
      if (qLower.includes('active') || qLower.includes('patrol')) {
        conditions.push({ property: 'status', operator: 'equals', value: 'PATROL' });
      } else if (qLower.includes('intercept')) {
        conditions.push({ property: 'status', operator: 'equals', value: 'INTERCEPT' });
      } else if (qLower.includes('idle')) {
        conditions.push({ property: 'status', operator: 'equals', value: 'IDLE' });
      }

      if (qLower.includes('tracking') || qLower.includes('hostile') || qLower.includes('target')) {
        hasRelation = true;
        relLinkType = 'asset_detects_target';
        relTargetType = 'target';
        if (qLower.includes('hostile')) {
          relConditions.push({ property: 'classification', operator: 'equals', value: 'HOSTILE' });
        } else if (qLower.includes('suspect')) {
          relConditions.push({ property: 'classification', operator: 'equals', value: 'SUSPECT' });
        }
      }
    } else if (qLower.includes('order') || qLower.includes('purchase')) {
      targetType = 'order';
      if (qLower.includes('delayed')) {
        conditions.push({ property: 'status', operator: 'equals', value: 'DELAYED' });
      } else if (qLower.includes('shipped')) {
        conditions.push({ property: 'status', operator: 'equals', value: 'SHIPPED' });
      } else if (qLower.includes('pending')) {
        conditions.push({ property: 'status', operator: 'equals', value: 'PENDING' });
      }

      if (qLower.includes('warehouse') || qLower.includes('fulfilled')) {
        hasRelation = true;
        relLinkType = 'order_fulfilled_by_warehouse';
        relTargetType = 'warehouse';
        if (qLower.includes('west')) {
          relConditions.push({ property: 'id', operator: 'equals', value: 'WH-WEST-COAST' });
        } else if (qLower.includes('eu') || qLower.includes('rotterdam')) {
          relConditions.push({ property: 'id', operator: 'equals', value: 'WH-EU-EAST' });
        }
      }
    } else if (qLower.includes('sensor') || qLower.includes('iot')) {
      targetType = 'sensor';
      if (qLower.includes('alarm')) {
        conditions.push({ property: 'status', operator: 'equals', value: 'ALARM' });
      } else if (qLower.includes('online')) {
        conditions.push({ property: 'status', operator: 'equals', value: 'ONLINE' });
      }

      if (qLower.includes('building') || qLower.includes('plaza')) {
        hasRelation = true;
        relLinkType = 'building_contains_sensor';
        relTargetType = 'building';
        if (qLower.includes('one world') || qLower.includes('plaza')) {
          relConditions.push({ property: 'id', operator: 'equals', value: 'BLDG-ONE' });
        }
      }
    } else if (qLower.includes('customer')) {
      targetType = 'customer';
      if (qLower.includes('platinum')) {
        conditions.push({ property: 'tier', operator: 'equals', value: 'PLATINUM' });
      } else if (qLower.includes('gold')) {
        conditions.push({ property: 'tier', operator: 'equals', value: 'GOLD' });
      }
    }

    // Apply compiled parameters to form
    setQueryTargetType(targetType);
    setQueryConditions(conditions);
    setQueryHasRelation(hasRelation);
    setQueryRelationLinkType(relLinkType);
    setQueryRelationTargetType(relTargetType);
    setQueryRelationConditions(relConditions);

    // Trigger execution
    runQuery(targetType, conditions, hasRelation, relLinkType, relTargetType, relConditions);
  };

  // Run Semantic Query over the Universe
  const runQuery = (
    tgtType: string = queryTargetType,
    conds: QueryCondition[] = queryConditions,
    hasRel: boolean = queryHasRelation,
    relLink: string = queryRelationLinkType,
    relTgtType: string = queryRelationTargetType,
    relConds: QueryCondition[] = queryRelationConditions
  ) => {
    const startTime = performance.now();

    // 1. Scan and filter target instances
    let matchedObjects = universe.objects.filter((obj) => obj.typeId === tgtType);

    matchedObjects = matchedObjects.filter((obj) => {
      return conds.every((c) => {
        const val = obj.properties[c.property];
        if (val === undefined) return false;

        const targetVal = isNaN(Number(c.value)) ? c.value : Number(c.value);
        const actualVal = isNaN(Number(val)) ? val : Number(val);

        if (c.operator === 'equals') return String(actualVal).toLowerCase() === String(targetVal).toLowerCase();
        if (c.operator === 'contains') return String(actualVal).toLowerCase().includes(String(targetVal).toLowerCase());
        if (c.operator === 'greater_than') return Number(actualVal) > Number(targetVal);
        if (c.operator === 'less_than') return Number(actualVal) < Number(targetVal);
        return false;
      });
    });

    let matchingLinks: LinkInstance[] = [];
    let connectedObjects: ObjectInstance[] = [];

    // 2. Traversal & Relational filtering
    if (hasRel && relLink) {
      const finalMatchedObjects: ObjectInstance[] = [];

      matchedObjects.forEach((obj) => {
        // Find links of this type connecting this object
        const activeLinks = universe.links.filter((l) => {
          if (l.typeId !== relLink) return false;
          // Could be source or target depending on orientation
          return l.sourceInstanceId === obj.id || l.targetInstanceId === obj.id;
        });

        let hasValidConnection = false;

        activeLinks.forEach((link) => {
          // Identify the connected node ID
          const connectedId = link.sourceInstanceId === obj.id ? link.targetInstanceId : link.sourceInstanceId;
          const connectedObj = universe.objects.find((o) => o.id === connectedId && o.typeId === relTgtType);

          if (connectedObj) {
            // Validate connected node conditions
            const matchRelConds = relConds.every((c) => {
              const val = connectedObj.properties[c.property];
              if (val === undefined) return false;

              const targetVal = isNaN(Number(c.value)) ? c.value : Number(c.value);
              const actualVal = isNaN(Number(val)) ? val : Number(val);

              if (c.operator === 'equals') return String(actualVal).toLowerCase() === String(targetVal).toLowerCase();
              if (c.operator === 'contains') return String(actualVal).toLowerCase().includes(String(targetVal).toLowerCase());
              if (c.operator === 'greater_than') return Number(actualVal) > Number(targetVal);
              if (c.operator === 'less_than') return Number(actualVal) < Number(targetVal);
              return false;
            });

            if (matchRelConds) {
              hasValidConnection = true;
              if (!matchingLinks.some((l) => l.id === link.id)) {
                matchingLinks.push(link);
              }
              if (!connectedObjects.some((o) => o.id === connectedObj.id)) {
                connectedObjects.push(connectedObj);
              }
            }
          }
        });

        if (hasValidConnection) {
          finalMatchedObjects.push(obj);
        }
      });

      matchedObjects = finalMatchedObjects;
    }

    const endTime = performance.now();
    const duration = parseFloat((endTime - startTime).toFixed(3));

    const results: QueryResult = {
      matchingObjects: matchedObjects,
      matchingLinks: matchingLinks,
      connectedObjects: connectedObjects,
      timeTakenMs: duration,
    };

    setQueryResult(results);

    // Highlight all matching nodes on the graph!
    const nodeIdsToHighlight = [
      ...matchedObjects.map((o) => o.id),
      ...connectedObjects.map((o) => o.id),
    ];
    onHighlightNodes(nodeIdsToHighlight);

    onAddAuditLog(
      `QUERY_ENGINE: Scanned semantic universe in ${duration}ms. Matched ${matchedObjects.length} origin instances, and ${connectedObjects.length} linked nodes.`
    );
  };

  // Clear query results
  const clearQueryResults = () => {
    setQueryResult(null);
    onHighlightNodes([]);
  };

  // Add new Object Instance
  const handleAddRecord = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRecordId) return;
    const finalId = newRecordId.trim().toUpperCase().replace(/\s+/g, '-');

    if (universe.objects.some((o) => o.id === finalId)) {
      alert('Record Primary Key ID already exists!');
      return;
    }

    // Convert types based on property types
    const objType = ontology.objectTypes.find((t) => t.id === selectedObjTypeId);
    if (!objType) return;

    const parsedProps: Record<string, any> = {
      id: finalId,
      name: newRecordProps.name || finalId,
    };

    objType.properties.forEach((p) => {
      if (p.name !== 'id') {
        const valStr = newRecordProps[p.name];
        if (p.type === 'number') {
          parsedProps[p.name] = Number(valStr) || 0;
        } else if (p.type === 'boolean') {
          parsedProps[p.name] = valStr === 'true';
        } else {
          parsedProps[p.name] = valStr;
        }
      }
    });

    const newInst: ObjectInstance = {
      id: finalId,
      typeId: selectedObjTypeId,
      properties: parsedProps,
    };

    onUpdateUniverse({
      ...universe,
      objects: [...universe.objects, newInst],
    });

    onAddAuditLog(`DATA_WRITE: Instantiated new record [${newInst.id}] of Type [${selectedObjTypeId}]`);

    // Reset Form
    setNewRecordId('');
    setSelectedObjTypeId(selectedObjTypeId); // Re-trigger default loads
  };

  // Delete Record Instance
  const handleDeleteRecord = (id: string) => {
    onUpdateUniverse({
      ...universe,
      objects: universe.objects.filter((o) => o.id !== id),
      links: universe.links.filter((l) => l.sourceInstanceId !== id && l.targetInstanceId !== id),
    });
    onAddAuditLog(`DATA_WRITE: Deleted record [${id}] and removed all connected link associations`);
  };

  // Create semantic Link between two instances
  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkSourceInstId || !linkTargetInstId || !selectedLinkTypeId) return;

    const newLink: LinkInstance = {
      id: `L-${Date.now()}`,
      typeId: selectedLinkTypeId,
      sourceInstanceId: linkSourceInstId,
      targetInstanceId: linkTargetInstId,
    };

    onUpdateUniverse({
      ...universe,
      links: [...universe.links, newLink],
    });

    onAddAuditLog(`DATA_WRITE: Bound relationship link [${linkSourceInstId}] → [${selectedLinkTypeId}] → [${linkTargetInstId}]`);

    setLinkSourceInstId('');
    setLinkTargetInstId('');
  };



  // Handle selected relationship sync
  const activeLinkDef = ontology.linkTypes.find((l) => l.id === selectedLinkTypeId);
  const possibleSources = universe.objects.filter((o) => o.typeId === activeLinkDef?.sourceTypeId);
  const possibleTargets = universe.objects.filter((o) => o.typeId === activeLinkDef?.targetTypeId);

  return (
    <div className="flex flex-col h-full bg-[#0a0f1d] text-slate-200">
      {/* Navbar Sub-tab selection */}
      <div className="flex bg-[#0f172a] p-1.5 border-b border-slate-800 gap-1.5">
        <button
          onClick={() => {
            setActiveSubTab('query');
            clearQueryResults();
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
            activeSubTab === 'query'
              ? 'bg-emerald-600 text-slate-950 shadow-md shadow-emerald-900/20'
              : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
          }`}
        >
          <Icons.SearchCode className="w-4 h-4" />
          Semantic Query Run
        </button>
        <button
          onClick={() => {
            setActiveSubTab('records');
            clearQueryResults();
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
            activeSubTab === 'records'
              ? 'bg-emerald-600 text-slate-950 shadow-md shadow-emerald-900/20'
              : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
          }`}
        >
          <Icons.Database className="w-4 h-4" />
          Manage Data Records
        </button>
        <button
          onClick={() => {
            setActiveSubTab('links');
            clearQueryResults();
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
            activeSubTab === 'links'
              ? 'bg-emerald-600 text-slate-950 shadow-md shadow-emerald-900/20'
              : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
          }`}
        >
          <Icons.Link className="w-4 h-4" />
          Establish Semantic Link
        </button>
      </div>

      {/* Area Body */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {activeSubTab === 'query' && (
          /* SEMANTIC QUERY WORKSPACE */
          <div className="space-y-6">
            {/* NL Query bar */}
            <form onSubmit={compileAndRunNlQuery} className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center gap-2">
                <Icons.Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
                <span className="text-[10px] font-mono font-bold tracking-wider text-slate-400 uppercase">
                  Natural Language Query Compiler
                </span>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Find active drones with low battery tracking hostile targets"
                  className="flex-1 bg-[#0a0f1d] border border-slate-800 focus:border-emerald-500 focus:outline-none rounded-lg px-3 py-1.5 text-xs text-slate-200 font-mono"
                  value={nlQueryInput}
                  onChange={(e) => setNlQueryInput(e.target.value)}
                />
                <button
                  type="submit"
                  className="bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all"
                >
                  Compile & Run
                </button>
              </div>
            </form>

            {/* Structured Query Interface */}
            <div className="space-y-4 border-t border-slate-900 pt-4">
              <span className="text-xs font-mono font-bold tracking-wider text-slate-400 uppercase block">
                Structured Traversal Builder
              </span>

              {/* Target Entity select */}
              <div className="grid grid-cols-3 items-center gap-3">
                <span className="text-xs text-slate-400 font-bold">Origin Entity Type:</span>
                <select
                  className="col-span-2 bg-slate-950 border border-slate-800 focus:border-emerald-500 focus:outline-none rounded-lg px-2.5 py-1.5 text-xs text-slate-200 font-mono"
                  value={queryTargetType}
                  onChange={(e) => {
                    setQueryTargetType(e.target.value);
                    setQueryConditions([]);
                  }}
                >
                  {ontology.objectTypes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label} ({t.id})
                    </option>
                  ))}
                </select>
              </div>

              {/* Primary object conditions */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between border-b border-slate-900 pb-1">
                  <span className="text-[10px] font-mono text-slate-500 font-bold uppercase">Properties Filters</span>
                  <button
                    onClick={() => addQueryCondition(false)}
                    className="flex items-center gap-0.5 text-emerald-400 hover:text-emerald-300 text-[10px] font-bold font-mono"
                  >
                    <Icons.Plus className="w-3 h-3" /> Add Filter
                  </button>
                </div>

                {queryConditions.map((cond, idx) => {
                  const objType = ontology.objectTypes.find((t) => t.id === queryTargetType);
                  return (
                    <div key={idx} className="flex gap-2 items-center bg-slate-950/60 p-2 border border-slate-900 rounded-lg">
                      <select
                        className="bg-[#0a0f1d] border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 font-mono"
                        value={cond.property}
                        onChange={(e) => updateConditionValue(idx, false, 'property', e.target.value)}
                      >
                        {objType?.properties.map((p) => (
                          <option key={p.name} value={p.name}>
                            {p.name}
                          </option>
                        ))}
                      </select>

                      <select
                        className="bg-[#0a0f1d] border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 font-mono"
                        value={cond.operator}
                        onChange={(e) => updateConditionValue(idx, false, 'operator', e.target.value as any)}
                      >
                        <option value="equals">==</option>
                        <option value="contains">CONTAINS</option>
                        <option value="greater_than">&gt;</option>
                        <option value="less_than">&lt;</option>
                      </select>

                      <input
                        type="text"
                        className="flex-1 bg-[#0a0f1d] border border-slate-800 rounded px-2 py-1 text-xs text-slate-200 font-mono"
                        placeholder="value..."
                        value={cond.value}
                        onChange={(e) => updateConditionValue(idx, false, 'value', e.target.value)}
                      />

                      <button
                        onClick={() => removeQueryCondition(idx, false)}
                        className="text-rose-500 hover:text-rose-400 p-1"
                      >
                        <Icons.Minus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* TRAVERSAL LINK SECTION */}
              <div className="space-y-3 pt-2 border-t border-slate-900">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    className="rounded border-slate-800 bg-slate-950 text-emerald-600 focus:ring-0 focus:ring-offset-0 w-4 h-4"
                    checked={queryHasRelation}
                    onChange={(e) => {
                      setQueryHasRelation(e.target.checked);
                      if (e.target.checked && ontology.linkTypes.length > 0) {
                        const link = ontology.linkTypes[0];
                        setQueryRelationLinkType(link.id);
                        setQueryRelationTargetType(link.targetTypeId);
                        setQueryRelationConditions([]);
                      }
                    }}
                  />
                  <span className="text-xs text-slate-300 font-bold font-mono">Traverse Semantic Link Relational Filter</span>
                </label>

                {queryHasRelation && (
                  <div className="bg-slate-950/40 border border-slate-900 rounded-xl p-3.5 space-y-3 animate-fade-in">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[9px] font-mono font-bold text-slate-500 uppercase block">Link Type Path</label>
                        <select
                          className="w-full bg-[#0a0f1d] border border-slate-800 focus:outline-none rounded px-2.5 py-1 text-xs text-slate-200 font-mono"
                          value={queryRelationLinkType}
                          onChange={(e) => {
                            setQueryRelationLinkType(e.target.value);
                            const l = ontology.linkTypes.find((x) => x.id === e.target.value);
                            if (l) {
                              setQueryRelationTargetType(l.targetTypeId);
                              setQueryRelationConditions([]);
                            }
                          }}
                        >
                          {ontology.linkTypes.map((l) => (
                            <option key={l.id} value={l.id}>
                              {l.label} ({l.id})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="text-[9px] font-mono font-bold text-slate-500 uppercase block">Connected Node Type</label>
                        <input
                          type="text"
                          disabled
                          className="w-full bg-slate-900 border border-slate-800 rounded px-2.5 py-1 text-xs text-slate-400 font-mono"
                          value={queryRelationTargetType}
                        />
                      </div>
                    </div>

                    {/* Relation sub-conditions */}
                    <div className="space-y-2 bg-[#0a0f1d] border border-slate-900/60 p-2.5 rounded-lg">
                      <div className="flex items-center justify-between border-b border-slate-900 pb-1">
                        <span className="text-[9px] font-mono text-slate-500 font-bold uppercase">Connected Object Filters</span>
                        <button
                          type="button"
                          onClick={() => addQueryCondition(true)}
                          className="flex items-center gap-0.5 text-emerald-400 hover:text-emerald-300 text-[9px] font-bold font-mono"
                        >
                          <Icons.Plus className="w-3 h-3" /> Add Filter
                        </button>
                      </div>

                      {queryRelationConditions.map((cond, idx) => {
                        const objType = ontology.objectTypes.find((t) => t.id === queryRelationTargetType);
                        return (
                          <div key={idx} className="flex gap-1.5 items-center">
                            <select
                              className="bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 text-[10px] text-slate-200 font-mono"
                              value={cond.property}
                              onChange={(e) => updateConditionValue(idx, true, 'property', e.target.value)}
                            >
                              {objType?.properties.map((p) => (
                                <option key={p.name} value={p.name}>
                                  {p.name}
                                </option>
                              ))}
                            </select>

                            <select
                              className="bg-slate-950 border border-slate-800 rounded px-1.5 py-0.5 text-[10px] text-slate-200 font-mono"
                              value={cond.operator}
                              onChange={(e) => updateConditionValue(idx, true, 'operator', e.target.value as any)}
                            >
                              <option value="equals">==</option>
                              <option value="contains">CONTAINS</option>
                              <option value="greater_than">&gt;</option>
                              <option value="less_than">&lt;</option>
                            </select>

                            <input
                              type="text"
                              className="flex-1 bg-slate-950 border border-slate-800 rounded px-2 py-0.5 text-[10px] text-slate-200 font-mono"
                              placeholder="value..."
                              value={cond.value}
                              onChange={(e) => updateConditionValue(idx, true, 'value', e.target.value)}
                            />

                            <button
                              onClick={() => removeQueryCondition(idx, true)}
                              className="text-rose-500 hover:text-rose-400 p-0.5"
                            >
                              <Icons.Minus className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => runQuery()}
                  className="flex-1 flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-slate-950 font-bold py-2 rounded-xl text-xs font-mono transition-colors shadow-lg shadow-emerald-900/10"
                >
                  <Icons.Play className="w-4 h-4 fill-current" />
                  Execute Semantic Query
                </button>
                {queryResult && (
                  <button
                    onClick={clearQueryResults}
                    className="bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 px-3 rounded-xl text-xs font-mono font-bold transition-all"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* QUERY RESULTS OUTPUT AREA */}
            {queryResult && (
              <div className="space-y-3.5 border-t border-slate-900 pt-4 animate-fade-in">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-emerald-400">
                    <Icons.CheckCircle className="w-4 h-4" />
                    <span className="text-xs font-mono font-bold uppercase tracking-wider">
                      Query Execution Complete
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500">
                    Elapsed: <span className="text-emerald-400 font-bold">{queryResult.timeTakenMs}ms</span>
                  </span>
                </div>

                {queryResult.matchingObjects.length === 0 ? (
                  <div className="bg-slate-950/40 border border-slate-900 rounded-xl p-6 text-center">
                    <Icons.Search className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                    <p className="text-xs text-slate-500 font-mono">No matching records found in the semantic universe.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <span className="text-[10px] font-mono font-bold text-slate-500 uppercase block">
                      Returned Nodes ({queryResult.matchingObjects.length})
                    </span>

                    <div className="bg-slate-950/70 border border-slate-900 rounded-xl overflow-hidden divide-y divide-slate-900 max-h-56 overflow-y-auto custom-scrollbar">
                      {queryResult.matchingObjects.map((obj) => (
                        <div
                          key={obj.id}
                          onClick={() => onSelectNode(obj.id, 'instance')}
                          className="flex items-center justify-between p-3 hover:bg-slate-900/40 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5">
                            <Icons.Package className="w-4 h-4 text-emerald-400" />
                            <div>
                              <span className="text-xs font-bold text-slate-200 block">
                                {obj.properties.name || obj.id}
                              </span>
                              <span className="text-[9px] font-mono text-slate-500 block">
                                ID: {obj.id}
                              </span>
                            </div>
                          </div>

                          <div className="text-right">
                            {obj.properties.status && (
                              <span className="text-[9px] font-mono bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-emerald-400 font-bold uppercase">
                                {obj.properties.status}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeSubTab === 'records' && (
          /* MANAGING DATA RECORDS */
          <div className="space-y-5 animate-fade-in">
            {/* Pick Object type filter */}
            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                Target Database Entity
              </label>
              <select
                className="w-full bg-slate-950 border border-slate-800 focus:outline-none focus:border-emerald-500 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono"
                value={selectedObjTypeId}
                onChange={(e) => setSelectedObjTypeId(e.target.value)}
              >
                {ontology.objectTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label} ({t.id})
                  </option>
                ))}
              </select>
            </div>

            {/* List Active Records */}
            {(() => {
              const activeRecords = universe.objects.filter((o) => o.typeId === selectedObjTypeId);
              const objType = ontology.objectTypes.find((t) => t.id === selectedObjTypeId);
              if (!objType) return null;

              return (
                <div className="space-y-4 pt-1">
                  <div className="flex items-center justify-between border-b border-slate-900 pb-1.5">
                    <span className="text-[10px] font-mono font-bold tracking-wider text-slate-400 uppercase">
                      Current Database Records ({activeRecords.length})
                    </span>
                  </div>

                  {activeRecords.length === 0 ? (
                    <div className="bg-slate-950/40 border border-slate-900 rounded-xl p-4 text-center">
                      <p className="text-xs text-slate-500 font-mono">No records instantiated in database.</p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar">
                      {activeRecords.map((rec) => (
                        <div
                          key={rec.id}
                          onClick={() => onSelectNode(rec.id, 'instance')}
                          className="flex items-center justify-between bg-slate-950/70 hover:bg-slate-900/50 border border-slate-900 rounded-xl p-3 cursor-pointer transition-all"
                        >
                          <div>
                            <span className="text-xs font-bold text-slate-200 block">{rec.properties.name || rec.id}</span>
                            <span className="text-[9px] font-mono text-slate-500 block">PRIMARY KEY: {rec.id}</span>
                          </div>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteRecord(rec.id);
                            }}
                            className="p-1 hover:bg-rose-950/30 rounded-md text-rose-500 transition-colors"
                            title="Delete Record"
                          >
                            <Icons.Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Add New Record Form */}
                  <form onSubmit={handleAddRecord} className="border-t border-slate-900 pt-4 space-y-3">
                    <span className="text-[10px] font-mono font-bold tracking-wider text-slate-400 uppercase block">
                      Instantiate Record Schema
                    </span>

                    <div className="space-y-1">
                      <label className="text-[9px] font-mono font-bold text-slate-500 uppercase block">
                        Record Primary ID (Unique)
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. ACC-PLAT-01"
                        className="w-full bg-[#0a0f1d] border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
                        value={newRecordId}
                        onChange={(e) => setNewRecordId(e.target.value)}
                      />
                    </div>

                    {/* Dynamic properties values fields */}
                    {objType.properties.map((p) => {
                      if (p.name === 'id') return null; // Already entered above
                      return (
                        <div key={p.name} className="space-y-1">
                          <label className="text-[9px] font-mono font-bold text-slate-500 uppercase block">
                            {p.name} {p.required && <span className="text-rose-500">*</span>}
                          </label>

                          {p.type === 'boolean' ? (
                            <select
                              className="w-full bg-[#0a0f1d] border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
                              value={newRecordProps[p.name] || 'false'}
                              onChange={(e) =>
                                setNewRecordProps({ ...newRecordProps, [p.name]: e.target.value })
                              }
                            >
                              <option value="true">TRUE</option>
                              <option value="false">FALSE</option>
                            </select>
                          ) : (
                            <input
                              type={p.type === 'number' ? 'number' : 'text'}
                              required={p.required}
                              placeholder={p.description || `Enter ${p.name}`}
                              className="w-full bg-[#0a0f1d] border border-slate-800 rounded px-2.5 py-1.5 text-xs text-slate-200 font-mono focus:outline-none focus:border-emerald-500"
                              value={newRecordProps[p.name] || ''}
                              onChange={(e) =>
                                setNewRecordProps({ ...newRecordProps, [p.name]: e.target.value })
                              }
                            />
                          )}
                        </div>
                      );
                    })}

                    <button
                      type="submit"
                      className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-slate-950 font-bold py-2 rounded-xl text-xs font-mono transition-colors"
                    >
                      <Icons.PlusCircle className="w-4 h-4 fill-current" />
                      Save Record to DB
                    </button>
                  </form>
                </div>
              );
            })()}
          </div>
        )}

        {activeSubTab === 'links' && (
          /* DRAWING RELATIONSHIP LINKS */
          <form onSubmit={handleAddLink} className="space-y-5 animate-fade-in">
            <span className="text-[10px] font-mono font-bold tracking-wider text-slate-400 uppercase block border-b border-slate-900 pb-1.5">
              Instantiate Relationship Link
            </span>

            {/* Select Link Type */}
            <div className="space-y-1">
              <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                Link Relation Type
              </label>
              <select
                className="w-full bg-slate-950 border border-slate-800 focus:outline-none focus:border-emerald-500 rounded-lg px-3 py-2 text-xs text-slate-200 font-mono"
                value={selectedLinkTypeId}
                onChange={(e) => {
                  setSelectedLinkTypeId(e.target.value);
                  setLinkSourceInstId('');
                  setLinkTargetInstId('');
                }}
              >
                {ontology.linkTypes.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label} ({l.id})
                  </option>
                ))}
              </select>
            </div>

            {activeLinkDef ? (
              <div className="space-y-3.5 bg-slate-950/40 border border-slate-900 p-3.5 rounded-xl">
                <div className="flex items-center justify-between text-xs font-mono font-semibold text-slate-400">
                  <span>Source Type: <span className="text-emerald-400">{activeLinkDef.sourceTypeId}</span></span>
                  <span>Target Type: <span className="text-emerald-400">{activeLinkDef.targetTypeId}</span></span>
                </div>
                {activeLinkDef.description && (
                  <p className="text-[10px] text-slate-500 italic font-sans leading-snug">{activeLinkDef.description}</p>
                )}
              </div>
            ) : null}

            {/* Pick source and target instances */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[9px] font-mono font-bold text-slate-500 uppercase block">Source Node</label>
                <select
                  required
                  className="w-full bg-[#0a0f1d] border border-slate-800 focus:outline-none focus:border-emerald-500 rounded px-2 py-1.5 text-xs text-slate-200 font-mono"
                  value={linkSourceInstId}
                  onChange={(e) => setLinkSourceInstId(e.target.value)}
                >
                  <option value="">Select Origin</option>
                  {possibleSources.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.properties.name || o.id}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-mono font-bold text-slate-500 uppercase block">Target Node</label>
                <select
                  required
                  className="w-full bg-[#0a0f1d] border border-slate-800 focus:outline-none focus:border-emerald-500 rounded px-2 py-1.5 text-xs text-slate-200 font-mono"
                  value={linkTargetInstId}
                  onChange={(e) => setLinkTargetInstId(e.target.value)}
                >
                  <option value="">Select Target</option>
                  {possibleTargets.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.properties.name || o.id}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={!linkSourceInstId || !linkTargetInstId}
              className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 font-bold py-2.5 rounded-xl text-xs font-mono transition-colors shadow-lg shadow-emerald-900/10"
            >
              <Icons.Link2 className="w-4 h-4" />
              Bind Semantic Relationship
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
