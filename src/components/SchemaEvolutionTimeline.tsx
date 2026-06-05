import React, { useState, useEffect } from 'react';
import * as Icons from 'lucide-react';
import { useOntologyStore } from '../store/ontologyStore';
import type { SchemaSnapshot } from '../store/ontologyStore';
import type { Ontology } from '../types/ontology';
import { loadSnapshotsDb } from '../services/schemaDb';

interface SchemaEvolutionTimelineProps {
  currentOntology: Ontology;
  onRestoreOntology: (ontology: Ontology) => void;
  onAddAuditLog: (log: string) => void;
}

interface ObjectTypeDiff {
  added: string[];
  removed: string[];
  modified: {
    id: string;
    label: string;
    propsAdded: string[];
    propsRemoved: string[];
    propsModified: { name: string; oldType: string; newType: string }[];
  }[];
}

interface LinkTypeDiff {
  added: string[];
  removed: string[];
}

export const SchemaEvolutionTimeline: React.FC<SchemaEvolutionTimelineProps> = ({
  currentOntology,
  onRestoreOntology,
  onAddAuditLog,
}) => {
  const [snapshotLabel, setSnapshotLabel] = useState('');
  const [selectedSnapshot, setSelectedSnapshot] = useState<SchemaSnapshot | null>(null);
  
  const schemaSnapshots = useOntologyStore((state) => state.schemaSnapshots);
  const addSchemaSnapshot = useOntologyStore((state) => state.addSchemaSnapshot);
  const deleteSchemaSnapshot = useOntologyStore((state) => state.deleteSchemaSnapshot);
  const setSchemaSnapshots = useOntologyStore((state) => state.setSchemaSnapshots);

  // Initialize and load from IndexedDB
  useEffect(() => {
    loadSnapshotsDb()
      .then((snaps) => {
        setSchemaSnapshots(snaps);
        onAddAuditLog(`INDEXED_DB: Loaded ${snaps.length} schema snapshots from IndexedDB.`);
      })
      .catch((err) => {
        console.error('Failed to load snapshots from IndexedDB:', err);
      });
  }, [setSchemaSnapshots]);

  const handleSaveSnapshot = () => {
    if (!snapshotLabel.trim()) return;
    addSchemaSnapshot(snapshotLabel.trim(), currentOntology);
    onAddAuditLog(`EVOLUTION: Saved schema snapshot "${snapshotLabel.trim()}"`);
    setSnapshotLabel('');
  };

  const handleRestoreSnapshot = (snap: SchemaSnapshot) => {
    if (window.confirm(`Are you sure you want to restore schema snapshot "${snap.label}"? This will overwrite the current workspace schema.`)) {
      onRestoreOntology(snap.ontology);
      onAddAuditLog(`EVOLUTION: Restored schema to snapshot "${snap.label}"`);
    }
  };

  // Schema Diff Logic
  const getDiff = () => {
    if (!selectedSnapshot) return null;
    const oldSchema = selectedSnapshot.ontology;
    const newSchema = currentOntology;

    const objDiff: ObjectTypeDiff = { added: [], removed: [], modified: [] };
    const linkDiff: LinkTypeDiff = { added: [], removed: [] };

    const oldObjIds = oldSchema.objectTypes.map(t => t.id);
    const newObjIds = newSchema.objectTypes.map(t => t.id);

    // Added Object Types
    newSchema.objectTypes.forEach(t => {
      if (!oldObjIds.includes(t.id)) {
        objDiff.added.push(t.label);
      }
    });

    // Removed Object Types
    oldSchema.objectTypes.forEach(t => {
      if (!newObjIds.includes(t.id)) {
        objDiff.removed.push(t.label);
      }
    });

    // Modified Object Types
    newSchema.objectTypes.forEach(newT => {
      const oldT = oldSchema.objectTypes.find(t => t.id === newT.id);
      if (oldT) {
        const propsAdded: string[] = [];
        const propsRemoved: string[] = [];
        const propsModified: { name: string; oldType: string; newType: string }[] = [];

        const oldPropNames = oldT.properties.map(p => p.name);
        const newPropNames = newT.properties.map(p => p.name);

        newT.properties.forEach(newP => {
          if (!oldPropNames.includes(newP.name)) {
            propsAdded.push(newP.name);
          } else {
            const oldP = oldT.properties.find(p => p.name === newP.name);
            if (oldP && oldP.type !== newP.type) {
              propsModified.push({ name: newP.name, oldType: oldP.type, newType: newP.type });
            }
          }
        });

        oldT.properties.forEach(oldP => {
          if (!newPropNames.includes(oldP.name)) {
            propsRemoved.push(oldP.name);
          }
        });

        if (propsAdded.length > 0 || propsRemoved.length > 0 || propsModified.length > 0) {
          objDiff.modified.push({
            id: newT.id,
            label: newT.label,
            propsAdded,
            propsRemoved,
            propsModified
          });
        }
      }
    });

    // Diff Links
    const oldLinkIds = oldSchema.linkTypes.map(l => l.id);
    const newLinkIds = newSchema.linkTypes.map(l => l.id);

    newSchema.linkTypes.forEach(l => {
      if (!oldLinkIds.includes(l.id)) {
        linkDiff.added.push(l.label);
      }
    });

    oldSchema.linkTypes.forEach(l => {
      if (!newLinkIds.includes(l.id)) {
        linkDiff.removed.push(l.label);
      }
    });

    const hasChanges = 
      objDiff.added.length > 0 || 
      objDiff.removed.length > 0 || 
      objDiff.modified.length > 0 ||
      linkDiff.added.length > 0 ||
      linkDiff.removed.length > 0;

    return { objDiff, linkDiff, hasChanges };
  };

  const diffResult = getDiff();

  return (
    <div className="p-4 space-y-5">
      
      {/* Save snapshot input card */}
      <div className="bg-[#0f172a]/20 border border-slate-850 rounded-xl p-3.5 space-y-2.5">
        <span className="text-[10px] font-mono font-bold text-blue-400 uppercase tracking-widest block">
          Snapshot Schema State
        </span>
        <div className="flex items-center gap-2">
          <input
            type="text"
            className="flex-1 bg-[#050914] border border-slate-800 hover:border-slate-750 focus:border-blue-500 focus:outline-none rounded-lg px-2.5 py-1.5 text-xs font-sans text-slate-300 placeholder-slate-500"
            placeholder="Snapshot label (e.g. V1.2)..."
            value={snapshotLabel}
            onChange={(e) => setSnapshotLabel(e.target.value)}
          />
          <button
            onClick={handleSaveSnapshot}
            disabled={!snapshotLabel.trim()}
            className="p-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-900 disabled:text-slate-600 text-slate-950 font-bold rounded-lg text-xs flex items-center justify-center cursor-pointer transition-colors"
            title="Commit snapshot to IndexedDB"
          >
            <Icons.Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Snapshot list timeline */}
      <div className="space-y-3">
        <span className="text-[10px] font-mono font-bold tracking-widest text-slate-500 uppercase block select-none">
          Saved Revisions ({schemaSnapshots.length})
        </span>

        {schemaSnapshots.length === 0 ? (
          <div className="p-4 bg-slate-950/20 border border-slate-900 rounded-xl text-center text-xs text-slate-500 italic font-sans">
            No saved versions. Create one above to enable time-travel.
          </div>
        ) : (
          <div className="space-y-2">
            {schemaSnapshots.map((snap) => {
              const isSelected = selectedSnapshot?.id === snap.id;
              const dateStr = new Date(snap.timestamp).toLocaleString();

              return (
                <div
                  key={snap.id}
                  className={`p-3 bg-slate-950/50 border rounded-xl flex flex-col gap-2.5 transition-all ${
                    isSelected ? 'border-indigo-500 bg-indigo-950/5' : 'border-slate-900 hover:border-slate-800'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h5 className="text-xs font-bold text-slate-200 font-sans">{snap.label}</h5>
                      <span className="text-[9px] text-slate-500 font-mono block mt-0.5">{dateStr}</span>
                    </div>
                    <button
                      onClick={() => deleteSchemaSnapshot(snap.id)}
                      className="p-1 text-slate-500 hover:text-red-400 rounded transition-colors"
                      title="Delete snapshot"
                    >
                      <Icons.Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex gap-2 justify-end">
                    <button
                      onClick={() => setSelectedSnapshot(isSelected ? null : snap)}
                      className={`px-2 py-1 border rounded text-[9px] font-mono font-bold transition-colors ${
                        isSelected 
                          ? 'bg-indigo-600/10 border-indigo-500 text-indigo-400' 
                          : 'border-slate-800 hover:border-slate-700 text-slate-400'
                      }`}
                    >
                      {isSelected ? 'Hide Diff' : 'Compare Schema'}
                    </button>
                    <button
                      onClick={() => handleRestoreSnapshot(snap)}
                      className="px-2 py-1 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 text-[9px] font-mono font-bold text-slate-300 rounded"
                    >
                      Restore Schema
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Schema Comparison Diff View */}
      {selectedSnapshot && diffResult && (
        <div className="bg-[#050812] border border-indigo-950 rounded-xl p-3.5 space-y-3.5 animate-fade-in shadow-xl">
          <div className="flex items-center justify-between border-b border-indigo-950 pb-2">
            <span className="text-[10px] font-mono font-bold text-indigo-400 uppercase tracking-widest">
              Schema Delta Compare
            </span>
            <span className="text-[8px] font-mono bg-indigo-950/80 border border-indigo-900/40 text-indigo-300 px-1.5 py-0.5 rounded">
              Current vs {selectedSnapshot.label}
            </span>
          </div>

          {!diffResult.hasChanges ? (
            <p className="text-[10px] font-sans text-slate-500 italic">No structural schema differences detected.</p>
          ) : (
            <div className="space-y-3 text-[10px] font-mono">
              {/* Added Objects */}
              {diffResult.objDiff.added.length > 0 && (
                <div className="space-y-1">
                  <span className="text-emerald-400 font-bold block">+ Object Types Added:</span>
                  <div className="pl-3 space-y-0.5">
                    {diffResult.objDiff.added.map(label => (
                      <div key={label} className="text-slate-300">✓ {label}</div>
                    ))}
                  </div>
                </div>
              )}

              {/* Removed Objects */}
              {diffResult.objDiff.removed.length > 0 && (
                <div className="space-y-1">
                  <span className="text-rose-400 font-bold block">- Object Types Removed:</span>
                  <div className="pl-3 space-y-0.5">
                    {diffResult.objDiff.removed.map(label => (
                      <div key={label} className="text-slate-400 line-through">✗ {label}</div>
                    ))}
                  </div>
                </div>
              )}

              {/* Modified Objects */}
              {diffResult.objDiff.modified.length > 0 && (
                <div className="space-y-2">
                  <span className="text-amber-400 font-bold block">~ Object Properties Modified:</span>
                  <div className="pl-3 space-y-2">
                    {diffResult.objDiff.modified.map(m => (
                      <div key={m.id} className="space-y-1 bg-slate-950/50 p-2 border border-slate-900 rounded-lg">
                        <span className="text-slate-300 font-bold">{m.label} ({m.id})</span>
                        <div className="pl-2 space-y-0.5 text-[9px]">
                          {m.propsAdded.map(p => (
                            <div key={p} className="text-emerald-400">+ Prop: {p}</div>
                          ))}
                          {m.propsRemoved.map(p => (
                            <div key={p} className="text-rose-400 line-through">- Prop: {p}</div>
                          ))}
                          {m.propsModified.map(p => (
                            <div key={p.name} className="text-amber-400">
                              ~ Type: {p.name} ({p.oldType} → {p.newType})
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Added Links */}
              {diffResult.linkDiff.added.length > 0 && (
                <div className="space-y-1">
                  <span className="text-emerald-400 font-bold block">+ Relationships Added:</span>
                  <div className="pl-3 space-y-0.5">
                    {diffResult.linkDiff.added.map(label => (
                      <div key={label} className="text-slate-300">✓ {label}</div>
                    ))}
                  </div>
                </div>
              )}

              {/* Removed Links */}
              {diffResult.linkDiff.removed.length > 0 && (
                <div className="space-y-1">
                  <span className="text-rose-400 font-bold block">- Relationships Removed:</span>
                  <div className="pl-3 space-y-0.5">
                    {diffResult.linkDiff.removed.map(label => (
                      <div key={label} className="text-slate-400 line-through">✗ {label}</div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

    </div>
  );
};
