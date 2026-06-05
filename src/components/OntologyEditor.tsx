import React, { useState } from 'react';
import * as Icons from 'lucide-react';
import type { Ontology, ObjectType, LinkType, ActionType, PropertyType, PropertyDataType, Cardinality, SemanticUniverse, ObjectInstance } from '../types/ontology';
import { useOntologyStore } from '../store/ontologyStore';
import { AttributeInspector } from './AttributeInspector';

interface OntologyEditorProps {
  viewMode: 'schema' | 'instance';
  ontology: Ontology;
  universe: SemanticUniverse;
  selectedId: string | null;
  selectedType: 'objectType' | 'instance' | null;
  onUpdateOntology: (ontology: Ontology) => void;
  onUpdateUniverse: (universe: SemanticUniverse) => void;
  onSelectNode: (id: string | null, type: 'objectType' | 'instance' | null) => void;
  onAddAuditLog: (log: string) => void;
}

export const OntologyEditor: React.FC<OntologyEditorProps> = ({
  viewMode,
  ontology,
  universe,
  selectedId,
  selectedType,
  onUpdateOntology,
  onUpdateUniverse,
  onSelectNode,
  onAddAuditLog,
}) => {
  const [activeTab, setActiveTab] = useState<'objects' | 'links' | 'actions'>('objects');
  const selectedAttribute = useOntologyStore((state) => state.selectedAttribute);
  const selectedAttributes = useOntologyStore((state) => state.selectedAttributes);
  const setSelectedAttribute = useOntologyStore((state) => state.setSelectedAttribute);
  const clearSelectedAttributes = useOntologyStore((state) => state.clearSelectedAttributes);


  // New Object Type form state
  const [newObjId, setNewObjId] = useState('');
  const [newObjLabel, setNewObjLabel] = useState('');
  const [newObjDesc, setNewObjDesc] = useState('');
  const [newObjIcon, setNewObjIcon] = useState('Box');
  const [newObjProps, setNewObjProps] = useState<PropertyType[]>([
    { name: 'id', type: 'string', required: true, description: 'Unique identifier' },
    { name: 'name', type: 'string', required: true, description: 'Display name' },
  ]);

  // Temporary Property form state
  const [tempPropName, setTempPropName] = useState('');
  const [tempPropType, setTempPropType] = useState<PropertyDataType>('string');
  const [tempPropDesc, setTempPropDesc] = useState('');
  const [tempPropReq, setTempPropReq] = useState(false);

  // New Link Type form state
  const [newLinkId, setNewLinkId] = useState('');
  const [newLinkLabel, setNewLinkLabel] = useState('');
  const [newLinkSrc, setNewLinkSrc] = useState('');
  const [newLinkTgt, setNewLinkTgt] = useState('');
  const [newLinkCard, setNewLinkCard] = useState<Cardinality>('one-to-many');
  const [newLinkDesc, setNewLinkDesc] = useState('');

  // New Action Type form state
  const [newActId, setNewActId] = useState('');
  const [newActLabel, setNewActLabel] = useState('');
  const [newActDesc, setNewActDesc] = useState('');
  const [newActTarget, setNewActTarget] = useState('');
  const [newActLogic, setNewActLogic] = useState('');
  const [newActParams, setNewActParams] = useState<{ name: string; type: 'string' | 'number' | 'boolean'; required: boolean; description: string }[]>([]);

  // Action execution parameter inputs state
  const [actionParamInputs, setActionParamInputs] = useState<Record<string, string>>({});

  // Helper: Icons list for selector
  const AVAILABLE_ICONS = ['Shield', 'Target', 'Activity', 'User', 'Building', 'Radio', 'Wrench', 'ShoppingCart', 'Package', 'Home', 'Plane', 'Database', 'MapPin', 'Cpu', 'Layers'];

  // Add property to new object form
  const addPropToNewObj = () => {
    if (!tempPropName.trim()) return;
    if (newObjProps.some((p) => p.name === tempPropName)) return;

    setNewObjProps([
      ...newObjProps,
      {
        name: tempPropName.trim().replace(/\s+/g, '_'),
        type: tempPropType,
        required: tempPropReq,
        description: tempPropDesc,
      },
    ]);
    setTempPropName('');
    setTempPropDesc('');
    setTempPropReq(false);
  };

  // Remove property from new object form
  const removePropFromNewObj = (name: string) => {
    if (name === 'id') return; // Cannot delete primary key
    setNewObjProps(newObjProps.filter((p) => p.name !== name));
  };

  // Save new Object Type
  const saveObjectType = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newObjId || !newObjLabel) return;
    const finalId = newObjId.toLowerCase().trim().replace(/\s+/g, '_');

    if (ontology.objectTypes.some((t) => t.id === finalId)) {
      alert('Object Type ID already exists!');
      return;
    }

    const newType: ObjectType = {
      id: finalId,
      label: newObjLabel,
      description: newObjDesc,
      icon: newObjIcon,
      primaryKey: 'id',
      properties: newObjProps,
    };

    onUpdateOntology({
      ...ontology,
      objectTypes: [...ontology.objectTypes, newType],
    });

    onAddAuditLog(`ONTOLOGY_SCHEMA: Registered new Object Type "${newType.label}" [${newType.id}]`);

    // Reset Form
    setNewObjId('');
    setNewObjLabel('');
    setNewObjDesc('');
    setNewObjIcon('Box');
    setNewObjProps([
      { name: 'id', type: 'string', required: true, description: 'Unique identifier' },
      { name: 'name', type: 'string', required: true, description: 'Display name' },
    ]);
  };

  // Save new Link Type
  const saveLinkType = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLinkId || !newLinkLabel || !newLinkSrc || !newLinkTgt) return;
    const finalId = newLinkId.toLowerCase().trim().replace(/\s+/g, '_');

    if (ontology.linkTypes.some((l) => l.id === finalId)) {
      alert('Link Type ID already exists!');
      return;
    }

    const newLink: LinkType = {
      id: finalId,
      label: newLinkLabel,
      sourceTypeId: newLinkSrc,
      targetTypeId: newLinkTgt,
      cardinality: newLinkCard,
      description: newLinkDesc,
    };

    onUpdateOntology({
      ...ontology,
      linkTypes: [...ontology.linkTypes, newLink],
    });

    onAddAuditLog(`ONTOLOGY_SCHEMA: Created semantic Link Type "${newLink.label}" connecting [${newLink.sourceTypeId}] → [${newLink.targetTypeId}]`);

    // Reset Form
    setNewLinkId('');
    setNewLinkLabel('');
    setNewLinkCard('one-to-many');
    setNewLinkDesc('');
  };

  // Save new Action Type
  const saveActionType = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActId || !newActLabel || !newActTarget) return;
    const finalId = newActId.toLowerCase().trim().replace(/\s+/g, '_');

    const newAction: ActionType = {
      id: finalId,
      label: newActLabel,
      description: newActDesc,
      affectedObjectTypeId: newActTarget,
      parameters: newActParams,
      logic: newActLogic || 'Executes custom operational workflow',
    };

    onUpdateOntology({
      ...ontology,
      actionTypes: [...ontology.actionTypes, newAction],
    });

    onAddAuditLog(`ONTOLOGY_SCHEMA: Configured Action Type "${newAction.label}" targeting Object Type [${newAction.affectedObjectTypeId}]`);

    // Reset Form
    setNewActId('');
    setNewActLabel('');
    setNewActDesc('');
    setNewActLogic('');
    setNewActParams([]);
  };

  // Delete Object Type
  const deleteObjectType = (id: string) => {
    onUpdateOntology({
      ...ontology,
      objectTypes: ontology.objectTypes.filter((t) => t.id !== id),
      linkTypes: ontology.linkTypes.filter((l) => l.sourceTypeId !== id && l.targetTypeId !== id),
      actionTypes: ontology.actionTypes.filter((a) => a.affectedObjectTypeId !== id),
    });
    onSelectNode(null, null);
    onAddAuditLog(`ONTOLOGY_SCHEMA: Deleted Object Type [${id}] and all associated links/actions`);
  };

  // Execute action on selected instance
  const handleExecuteAction = (action: ActionType, instance: ObjectInstance) => {
    onAddAuditLog(`ACTION_TRIGGER: Initiating Action "${action.label}" on instance [${instance.id}]`);

    // Create a copy of the instance properties
    const updatedProperties = { ...instance.properties };

    // Lattice simulation logic depending on the action id
    if (action.id === 'assign_patrol_path') {
      const lat = parseFloat(actionParamInputs.targetLatitude) || 32.715;
      const lon = parseFloat(actionParamInputs.targetLongitude) || -117.16;
      updatedProperties.latitude = lat;
      updatedProperties.longitude = lon;
      updatedProperties.status = 'PATROL';
      onAddAuditLog(`TELEMETRY_WRITEBACK: Re-routed ${instance.id} patrol vectors to Lat: ${lat}, Lon: ${lon}. Status set to PATROL.`);
    } else if (action.id === 'interdict_target') {
      const tId = actionParamInputs.targetId || 'TGT-HOSTILE-99';
      updatedProperties.status = 'INTERCEPT';

      // Check if target exists
      const targetExists = universe.objects.some((o) => o.id === tId);
      if (targetExists) {
        // Create link
        const newLinkInst = {
          id: `L-${Date.now()}`,
          typeId: 'asset_tracks_target',
          sourceInstanceId: instance.id,
          targetInstanceId: tId,
        };
        onUpdateUniverse({
          ...universe,
          links: [...universe.links, newLinkInst],
        });
        onAddAuditLog(`LINK_ESTABLISHED: Link "tracks target" created between [${instance.id}] and [${tId}]`);
      }
      onAddAuditLog(`TELEMETRY_WRITEBACK: Assigned Intercept Tasking to ${instance.id}. Locking tracker onto target [${tId}].`);
    } else if (action.id === 'neutralize_threat') {
      updatedProperties.status = 'NEUTRALIZED';
      onAddAuditLog(`TELEMETRY_WRITEBACK: Threat Vector Resolved. Status updated to NEUTRALIZED via: ${actionParamInputs.resolutionMethod || 'Jammed'}.`);
    } else if (action.id === 'submit_customer_order') {
      // Simulate ordering
      onAddAuditLog(`ERP_TRANSACTION: Order placed for Customer [${actionParamInputs.customerId}] valued at $${actionParamInputs.orderValue}. Status: PENDING.`);
    } else if (action.id === 'route_to_warehouse') {
      updatedProperties.status = 'SHIPPED';
      // Create fulfillment link if possible
      const wId = actionParamInputs.warehouseId || 'WH-WEST-COAST';
      const newLinkInst = {
        id: `L-${Date.now()}`,
        typeId: 'order_fulfilled_by_warehouse',
        sourceInstanceId: instance.id,
        targetInstanceId: wId,
      };
      onUpdateUniverse({
        ...universe,
        links: [...universe.links, newLinkInst],
      });
      onAddAuditLog(`ERP_LOGISTICS: Dispatched order picking ticket to Warehouse [${wId}]. Status: SHIPPED.`);
    } else if (action.id === 'flag_delayed_order') {
      updatedProperties.status = 'DELAYED';
      onAddAuditLog(`ERP_ALERT: Delay exception flagged on Order. Issue: "${actionParamInputs.reason || 'Logistics congestion'}".`);
    } else {
      // Generic mock fallback based on parameters
      Object.keys(actionParamInputs).forEach((pName) => {
        if (pName in updatedProperties) {
          updatedProperties[pName] = actionParamInputs[pName];
        }
      });
      onAddAuditLog(`ACTION_COMPLETED: Action completed successfully. Properties synced.`);
    }

    // Apply update back to the universe
    const updatedObjects = universe.objects.map((obj) => {
      if (obj.id === instance.id) {
        return { ...obj, properties: updatedProperties };
      }
      return obj;
    });

    onUpdateUniverse({
      ...universe,
      objects: updatedObjects,
    });

    // Reset params
    setActionParamInputs({});
  };

  // Helper to draw nice Lucide icons
  const getIcon = (name: string, className: string = 'w-4 h-4') => {
    const IconComponent = (Icons as any)[name] || Icons.HelpCircle;
    return <IconComponent className={className} />;
  };

  return (
    <div className="flex flex-col h-full bg-[#0a0f1d] border-l border-slate-800 text-slate-200">
      {/* Panel Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#0f172a] border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Icons.Sliders className="w-5 h-5 text-blue-500" />
          <h2 className="text-sm font-bold uppercase tracking-wider font-mono">
            {selectedAttributes.length > 0
              ? selectedAttributes.length > 1
                ? 'Multi-Attribute Join'
                : 'Dimension Telemetry'
              : viewMode === 'schema'
              ? 'Ontology Schema Studio'
              : 'Instance Property Inspector'}
          </h2>
        </div>
        {(selectedId || selectedAttributes.length > 0) && (
          <button
            onClick={() => {
              onSelectNode(null, null);
              setSelectedAttribute(null);
              clearSelectedAttributes();
            }}
            className="p-1 hover:bg-slate-800 rounded-md text-slate-400 hover:text-slate-200"
            title="Deselect"
          >
            <Icons.X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Content Inspector logic */}
      <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        {selectedAttributes.length > 0 ? (
          <AttributeInspector
            selectedAttribute={selectedAttribute}
            selectedAttributes={selectedAttributes}
            ontology={ontology}
            universe={universe}
            onAddAuditLog={onAddAuditLog}
          />
        ) : selectedId && selectedType === 'objectType' && viewMode === 'schema' ? (
          /* OBJECT SCHEMA DETAILS VIEW */
          (() => {
            const objType = ontology.objectTypes.find((t) => t.id === selectedId);
            if (!objType) return <p className="text-slate-500">Error finding Object Type.</p>;

            return (
              <div className="space-y-5 animate-fade-in">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2.5 bg-blue-950/40 border border-blue-800/30 rounded-lg text-blue-400">
                      {getIcon(objType.icon, 'w-6 h-6')}
                    </div>
                    <div>
                      <span className="text-[9px] font-mono bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-blue-400 uppercase font-semibold">
                        Object Schema
                      </span>
                      <h3 className="text-lg font-bold font-sans tracking-tight">{objType.label}</h3>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteObjectType(objType.id)}
                    className="p-2 text-rose-500 hover:bg-rose-950/30 border border-transparent hover:border-rose-900/30 rounded-lg transition-all"
                    title="Delete Object Type"
                  >
                    <Icons.Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="bg-slate-950/60 border border-slate-800/60 rounded-xl p-3.5 space-y-2">
                  <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 font-bold block">
                    Description
                  </span>
                  <p className="text-xs text-slate-300 leading-relaxed font-sans">
                    {objType.description || 'No description provided.'}
                  </p>
                  <div className="pt-2 text-[10px] font-mono text-slate-400 flex items-center gap-1.5 border-t border-slate-900 mt-2">
                    <span className="font-bold text-slate-500">SYSTEM ID:</span>
                    <span className="text-blue-400 font-semibold">{objType.id}</span>
                  </div>
                </div>

                {/* PROPERTIES LIST */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-900 pb-1.5">
                    <span className="text-xs font-mono font-bold tracking-wider text-slate-400 uppercase">
                      Declared Properties ({objType.properties.length})
                    </span>
                  </div>

                  <div className="space-y-2">
                    {objType.properties.map((prop) => (
                      <div
                        key={prop.name}
                        className="flex flex-col bg-[#0f172a]/60 border border-slate-900 rounded-lg p-2.5 hover:border-slate-800 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-mono font-bold text-slate-200">
                            {prop.name}
                            {prop.required && <span className="text-rose-500 ml-0.5">*</span>}
                          </span>
                          <span className="text-[9px] font-mono bg-slate-900 px-1.5 py-0.5 rounded text-blue-400 border border-slate-800 uppercase font-semibold">
                            {prop.type}
                          </span>
                        </div>
                        {prop.description && (
                          <p className="text-[10px] text-slate-400 mt-1 font-sans leading-normal">
                            {prop.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()
        ) : selectedId && selectedType === 'instance' && viewMode === 'instance' ? (
          /* INSTANCE DETAILS & ACTIONS VIEW */
          (() => {
            const inst = universe.objects.find((o) => o.id === selectedId);
            if (!inst) return <p className="text-slate-500">Error finding instance.</p>;
            const objType = ontology.objectTypes.find((t) => t.id === inst.typeId);

            // Find actions that target this specific object type
            const availableActions = ontology.actionTypes.filter(
              (a) => a.affectedObjectTypeId === inst.typeId
            );

            return (
              <div className="space-y-5 animate-fade-in">
                {/* Instance Header */}
                <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
                  <div className="p-3 bg-emerald-950/40 border border-emerald-800/30 rounded-xl text-emerald-400 shadow-lg shadow-emerald-950/20">
                    {getIcon(objType?.icon || 'Package', 'w-6 h-6')}
                  </div>
                  <div>
                    <span className="text-[9px] font-mono bg-emerald-950/30 border border-emerald-800/20 px-2 py-0.5 rounded text-emerald-400 uppercase font-bold tracking-wider">
                      {objType?.label || inst.typeId} Instance
                    </span>
                    <h3 className="text-lg font-bold font-mono tracking-tight text-emerald-400">
                      {inst.properties.name || inst.id}
                    </h3>
                  </div>
                </div>

                {/* Properties Inspector Grid */}
                <div className="space-y-3">
                  <span className="text-xs font-mono font-bold tracking-wider text-slate-400 uppercase block">
                    Property Store
                  </span>
                  <div className="bg-[#0b0f1d] border border-slate-900 rounded-xl overflow-hidden divide-y divide-slate-900">
                    {Object.entries(inst.properties).map(([pKey, pVal]) => {
                      const propDef = objType?.properties.find((p) => p.name === pKey);
                      return (
                        <div key={pKey} className="flex items-start justify-between p-3 hover:bg-slate-900/40 transition-colors">
                          <div className="max-w-[45%]">
                            <span className="text-xs font-mono font-bold text-slate-300 block">{pKey}</span>
                            {propDef?.description && (
                              <span className="text-[9px] text-slate-500 block leading-tight mt-0.5">
                                {propDef.description}
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-mono font-bold text-emerald-400 bg-slate-950 px-2 py-1 rounded border border-slate-800/60 max-w-[50%] truncate">
                            {typeof pVal === 'object' ? JSON.stringify(pVal) : String(pVal)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* OPERATIONS & ACTION CHAINS (The core Anduril/Palantir execution loop) */}
                <div className="space-y-4 pt-3 border-t border-slate-900">
                  <div className="flex items-center gap-1.5">
                    <Icons.Zap className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-mono font-bold tracking-wider text-slate-400 uppercase">
                      Operational Action Types ({availableActions.length})
                    </span>
                  </div>

                  {availableActions.length === 0 ? (
                    <div className="bg-slate-950/40 border border-slate-900 rounded-xl p-4 text-center">
                      <p className="text-xs text-slate-500 font-mono">No Actions bound to this Object Type</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {availableActions.map((action) => (
                        <div
                          key={action.id}
                          className="bg-slate-950/70 border border-slate-800 rounded-xl p-3.5 space-y-3"
                        >
                          <div>
                            <span className="text-xs font-bold text-slate-200 block">{action.label}</span>
                            <span className="text-[10px] text-slate-400 block leading-normal mt-0.5 font-sans">
                              {action.description}
                            </span>
                          </div>

                          {/* Action Parameters Form */}
                          {action.parameters.length > 0 && (
                            <div className="space-y-2 bg-[#0a0f1d] border border-slate-900 p-2.5 rounded-lg">
                              {action.parameters.map((param) => (
                                <div key={param.name} className="space-y-1">
                                  <label className="text-[9px] font-mono font-bold text-slate-400 block">
                                    {param.name} {param.required && <span className="text-rose-500">*</span>}
                                  </label>
                                  <input
                                    type={param.type === 'number' ? 'number' : 'text'}
                                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-emerald-500 focus:outline-none rounded px-2 py-1 text-xs text-slate-200 font-mono"
                                    placeholder={param.description || `Enter ${param.name}`}
                                    value={actionParamInputs[param.name] || ''}
                                    onChange={(e) =>
                                      setActionParamInputs({
                                        ...actionParamInputs,
                                        [param.name]: e.target.value,
                                      })
                                    }
                                  />
                                </div>
                              ))}
                            </div>
                          )}

                          <button
                            onClick={() => handleExecuteAction(action, inst)}
                            className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs transition-colors font-mono"
                          >
                            <Icons.Play className="w-3.5 h-3.5 fill-current" />
                            Dispatch Action Chain
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()
        ) : (
          /* DEFAULT FORM CREATOR SPACE */
          <div className="space-y-6">
            {/* SCHEMA SUB-NAVIGATION */}
            <div className="flex bg-[#0f172a] p-1 rounded-lg border border-slate-800">
              <button
                onClick={() => setActiveTab('objects')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-mono font-bold transition-all ${
                  activeTab === 'objects'
                    ? 'bg-blue-600 text-slate-950 shadow-md shadow-blue-900/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icons.Layers className="w-3.5 h-3.5" />
                Object Types
              </button>
              <button
                onClick={() => setActiveTab('links')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-mono font-bold transition-all ${
                  activeTab === 'links'
                    ? 'bg-blue-600 text-slate-950 shadow-md shadow-blue-900/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icons.GitBranch className="w-3.5 h-3.5" />
                Link Types
              </button>
              <button
                onClick={() => setActiveTab('actions')}
                className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-md text-xs font-mono font-bold transition-all ${
                  activeTab === 'actions'
                    ? 'bg-blue-600 text-slate-950 shadow-md shadow-blue-900/20'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icons.Zap className="w-3.5 h-3.5" />
                Action Types
              </button>
            </div>

            {activeTab === 'objects' && (
              /* CREATE OBJECT TYPE FORM */
              <form onSubmit={saveObjectType} className="space-y-4 animate-fade-in">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                    Object System ID
                  </label>
                  <input
                    type="text"
                    required
                    pattern="[a-zA-Z0-9_]+"
                    placeholder="e.g. defense_drone"
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-500 focus:outline-none rounded-lg px-3 py-2 text-xs text-slate-200 font-mono"
                    value={newObjId}
                    onChange={(e) => setNewObjId(e.target.value)}
                  />
                  <p className="text-[9px] text-slate-500 font-mono">Alphanumeric characters and underscores only.</p>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                    Display Label
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Defense Drone"
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-500 focus:outline-none rounded-lg px-3 py-2 text-xs text-slate-200"
                    value={newObjLabel}
                    onChange={(e) => setNewObjLabel(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                    Icon Symbol
                  </label>
                  <div className="grid grid-cols-5 gap-1 bg-slate-950 p-2 rounded-lg border border-slate-800">
                    {AVAILABLE_ICONS.map((iconName) => (
                      <button
                        key={iconName}
                        type="button"
                        onClick={() => setNewObjIcon(iconName)}
                        className={`p-2 flex items-center justify-center rounded-md border transition-all ${
                          newObjIcon === iconName
                            ? 'bg-blue-600/20 border-blue-500 text-blue-400'
                            : 'border-transparent text-slate-400 hover:bg-slate-900 hover:text-slate-200'
                        }`}
                      >
                        {getIcon(iconName, 'w-4 h-4')}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Brief architectural description..."
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-500 focus:outline-none rounded-lg px-3 py-2 text-xs text-slate-200 font-sans"
                    value={newObjDesc}
                    onChange={(e) => setNewObjDesc(e.target.value)}
                  />
                </div>

                {/* PROPERTIES LIST BUILDER */}
                <div className="space-y-2 border-t border-slate-900 pt-3">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                    Schema Properties Editor
                  </span>

                  <div className="space-y-1.5 mb-3 max-h-40 overflow-y-auto custom-scrollbar">
                    {newObjProps.map((p) => (
                      <div
                        key={p.name}
                        className="flex items-center justify-between bg-slate-950 px-2.5 py-1.5 border border-slate-900 rounded-md text-[11px] font-mono"
                      >
                        <span className="text-slate-300 font-bold">
                          {p.name}
                          {p.required && <span className="text-rose-500">*</span>}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="text-blue-500 uppercase">{p.type}</span>
                          {p.name !== 'id' && (
                            <button
                              type="button"
                              onClick={() => removePropFromNewObj(p.name)}
                              className="text-rose-500 hover:text-rose-400"
                            >
                              <Icons.MinusCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add Property Fields */}
                  <div className="bg-slate-950/40 border border-slate-900 rounded-lg p-2.5 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="property_name"
                        className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-200 font-mono focus:outline-none focus:border-blue-500"
                        value={tempPropName}
                        onChange={(e) => setTempPropName(e.target.value)}
                      />
                      <select
                        className="bg-slate-950 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-200 focus:outline-none focus:border-blue-500 font-mono"
                        value={tempPropType}
                        onChange={(e) => setTempPropType(e.target.value as PropertyDataType)}
                      >
                        <option value="string">STRING</option>
                        <option value="number">NUMBER</option>
                        <option value="boolean">BOOLEAN</option>
                        <option value="date">DATE</option>
                      </select>
                    </div>
                    <div className="flex items-center justify-between">
                      <label className="flex items-center gap-1.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          className="rounded border-slate-800 bg-slate-950 text-blue-600 focus:ring-0 focus:ring-offset-0 w-3 h-3"
                          checked={tempPropReq}
                          onChange={(e) => setTempPropReq(e.target.checked)}
                        />
                        <span className="text-[10px] text-slate-400 font-mono">Required Property</span>
                      </label>
                      <button
                        type="button"
                        onClick={addPropToNewObj}
                        className="flex items-center gap-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-2 py-1 rounded text-[10px] font-mono font-bold transition-all"
                      >
                        <Icons.Plus className="w-3 h-3" /> Add Prop
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-slate-950 font-bold px-3 py-2.5 rounded-xl text-xs transition-colors font-mono"
                >
                  <Icons.Save className="w-4 h-4 fill-current" /> Save Object Schema
                </button>
              </form>
            )}

            {activeTab === 'links' && (
              /* CREATE LINK TYPE FORM */
              <form onSubmit={saveLinkType} className="space-y-4 animate-fade-in">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                    Link System ID
                  </label>
                  <input
                    type="text"
                    required
                    pattern="[a-zA-Z0-9_]+"
                    placeholder="e.g. triggers_ticket"
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-500 focus:outline-none rounded-lg px-3 py-2 text-xs text-slate-200 font-mono"
                    value={newLinkId}
                    onChange={(e) => setNewLinkId(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                    Link Verb / Label
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. triggers ticket"
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-500 focus:outline-none rounded-lg px-3 py-2 text-xs text-slate-200"
                    value={newLinkLabel}
                    onChange={(e) => setNewLinkLabel(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                      Source Node
                    </label>
                    <select
                      required
                      className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 focus:outline-none rounded-lg px-3 py-2 text-xs text-slate-200 font-mono"
                      value={newLinkSrc}
                      onChange={(e) => setNewLinkSrc(e.target.value)}
                    >
                      <option value="">Select Source</option>
                      {ontology.objectTypes.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                      Target Node
                    </label>
                    <select
                      required
                      className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 focus:outline-none rounded-lg px-3 py-2 text-xs text-slate-200 font-mono"
                      value={newLinkTgt}
                      onChange={(e) => setNewLinkTgt(e.target.value)}
                    >
                      <option value="">Select Target</option>
                      {ontology.objectTypes.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                    Cardinality Link
                  </label>
                  <select
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 focus:outline-none rounded-lg px-3 py-2 text-xs text-slate-200 font-mono"
                    value={newLinkCard}
                    onChange={(e) => setNewLinkCard(e.target.value as Cardinality)}
                  >
                    <option value="one-to-one">One-to-One (1:1)</option>
                    <option value="one-to-many">One-to-Many (1:N)</option>
                    <option value="many-to-many">Many-to-Many (N:M)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                    Relationship Description
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Describe this structural relationship..."
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-500 focus:outline-none rounded-lg px-3 py-2 text-xs text-slate-200 font-sans"
                    value={newLinkDesc}
                    onChange={(e) => setNewLinkDesc(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-slate-950 font-bold px-3 py-2.5 rounded-xl text-xs transition-colors font-mono"
                >
                  <Icons.GitBranch className="w-4 h-4 fill-current" /> Save Link Relationship
                </button>
              </form>
            )}

            {activeTab === 'actions' && (
              /* CREATE ACTION TYPE FORM */
              <form onSubmit={saveActionType} className="space-y-4 animate-fade-in">
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                    Action System ID
                  </label>
                  <input
                    type="text"
                    required
                    pattern="[a-zA-Z0-9_]+"
                    placeholder="e.g. power_off_device"
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-500 focus:outline-none rounded-lg px-3 py-2 text-xs text-slate-200 font-mono"
                    value={newActId}
                    onChange={(e) => setNewActId(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                    Action Title Label
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Remote Power Off"
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-500 focus:outline-none rounded-lg px-3 py-2 text-xs text-slate-200"
                    value={newActLabel}
                    onChange={(e) => setNewActLabel(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                    Target Object Type (Affected)
                  </label>
                  <select
                    required
                    className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 focus:outline-none rounded-lg px-3 py-2 text-xs text-slate-200 font-mono"
                    value={newActTarget}
                    onChange={(e) => setNewActTarget(e.target.value)}
                  >
                    <option value="">Select target</option>
                    {ontology.objectTypes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                    Action Description
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Describe what this operational action executes..."
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-500 focus:outline-none rounded-lg px-3 py-2 text-xs text-slate-200 font-sans"
                    value={newActDesc}
                    onChange={(e) => setNewActDesc(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase tracking-wider text-slate-400 font-bold block">
                    Operational Execution Logic (Mock/Pseudocode)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="e.g. Set device.status = 'OFFLINE', trigger warning alert"
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-500 focus:outline-none rounded-lg px-3 py-2 text-xs text-slate-200 font-mono"
                    value={newActLogic}
                    onChange={(e) => setNewActLogic(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-slate-950 font-bold px-3 py-2.5 rounded-xl text-xs transition-colors font-mono"
                >
                  <Icons.Zap className="w-4 h-4 fill-current animate-pulse" /> Save Action Workflow
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
