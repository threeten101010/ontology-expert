import { create } from 'zustand';
import type { 
  ObjectType, 
  LinkType, 
  ObjectInstance, 
  QueryCondition, 
  QueryResult,
  Ontology
} from '../types/ontology';
import { saveSnapshotDb, deleteSnapshotDb } from '../services/schemaDb';

export interface SchemaSnapshot {
  id: string;
  timestamp: number;
  label: string;
  ontology: Ontology;
}

interface SelectionState {
  // Navigation / Selection
  selectedObjectType: ObjectType | null;
  selectedLinkType: LinkType | null;
  selectedInstance: ObjectInstance | null;
  selectedAttribute: { objectTypeId: string; propertyName: string } | null;
  selectedAttributes: { objectTypeId: string; propertyName: string }[];
  graphMode: 'entity' | 'attribute';
  activePath: string[]; // List of IDs in the selection chain
  hoveredNodeId: string | null;
  hoveredNodeType: 'objectType' | 'instance' | 'attribute' | null;

  // Search & Highlights
  searchQuery: string;
  highlightedNodes: string[];

  // Filtering & Query Builder State
  queryTargetType: string;
  queryConditions: QueryCondition[];
  queryHasRelation: boolean;
  queryRelationLinkType: string;
  queryRelationTargetType: string;
  queryRelationConditions: QueryCondition[];
  queryResult: QueryResult | null;
  isQuerying: boolean;

  // Schema Snapshots (Time-travel / Evolution)
  schemaSnapshots: SchemaSnapshot[];

  // Actions
  setSelectedObjectType: (type: ObjectType | null) => void;
  setSelectedLinkType: (type: LinkType | null) => void;
  setSelectedInstance: (instance: ObjectInstance | null) => void;
  setSelectedAttribute: (attr: { objectTypeId: string; propertyName: string } | null) => void;
  toggleSelectedAttribute: (attr: { objectTypeId: string; propertyName: string }) => void;
  clearSelectedAttributes: () => void;
  setGraphMode: (mode: 'entity' | 'attribute') => void;
  setActivePath: (path: string[]) => void;
  setHoveredNode: (id: string | null, type: 'objectType' | 'instance' | 'attribute' | null) => void;
  setSearchQuery: (query: string) => void;
  setHighlightedNodes: (nodes: string[]) => void;

  // Query Actions
  setQueryTargetType: (typeId: string) => void;
  setQueryConditions: (conditions: QueryCondition[]) => void;
  setQueryHasRelation: (hasRel: boolean) => void;
  setQueryRelationLinkType: (linkTypeId: string) => void;
  setQueryRelationTargetType: (typeId: string) => void;
  setQueryRelationConditions: (conditions: QueryCondition[]) => void;
  setQueryResult: (result: QueryResult | null) => void;
  setIsQuerying: (isQuerying: boolean) => void;

  // Snapshot Actions
  addSchemaSnapshot: (label: string, ontology: Ontology) => void;
  deleteSchemaSnapshot: (id: string) => void;
  setSchemaSnapshots: (snapshots: SchemaSnapshot[]) => void;

  // Master resets
  resetSelection: () => void;
  resetQuery: () => void;
}

export const useOntologyStore = create<SelectionState>((set) => ({
  // Initial States
  selectedObjectType: null,
  selectedLinkType: null,
  selectedInstance: null,
  selectedAttribute: null,
  selectedAttributes: [],
  graphMode: 'entity',
  activePath: [],
  hoveredNodeId: null,
  hoveredNodeType: null,
  searchQuery: '',
  highlightedNodes: [],
  
  queryTargetType: '',
  queryConditions: [],
  queryHasRelation: false,
  queryRelationLinkType: '',
  queryRelationTargetType: '',
  queryRelationConditions: [],
  queryResult: null,
  isQuerying: false,

  schemaSnapshots: [],

  // Setters & Actions
  setSelectedObjectType: (type) => set({ 
    selectedObjectType: type,
    selectedLinkType: null,
    selectedInstance: null,
    selectedAttribute: null,
    selectedAttributes: [],
    activePath: type ? [type.id] : []
  }),
  setSelectedLinkType: (type) => set({ 
    selectedObjectType: null,
    selectedLinkType: type,
    selectedInstance: null,
    selectedAttribute: null,
    selectedAttributes: [],
    activePath: type ? [type.id] : []
  }),
  setSelectedInstance: (instance) => set({ 
    selectedObjectType: null,
    selectedLinkType: null,
    selectedInstance: instance,
    selectedAttribute: null,
    selectedAttributes: [],
    activePath: instance ? [instance.id] : []
  }),
  setSelectedAttribute: (attr) => set({
    selectedObjectType: null,
    selectedLinkType: null,
    selectedInstance: null,
    selectedAttribute: attr,
    selectedAttributes: attr ? [attr] : [],
    activePath: attr ? [attr.objectTypeId, `${attr.objectTypeId}.${attr.propertyName}`] : []
  }),
  toggleSelectedAttribute: (attr) => set((state) => {
    const exists = state.selectedAttributes.some(
      (a) => a.objectTypeId === attr.objectTypeId && a.propertyName === attr.propertyName
    );
    const updated = exists
      ? state.selectedAttributes.filter(
          (a) => !(a.objectTypeId === attr.objectTypeId && a.propertyName === attr.propertyName)
        )
      : [...state.selectedAttributes, attr];
    
    return {
      selectedObjectType: null,
      selectedLinkType: null,
      selectedInstance: null,
      selectedAttribute: updated.length === 1 ? updated[0] : null,
      selectedAttributes: updated,
      activePath: updated.map((a) => `${a.objectTypeId}.${a.propertyName}`)
    };
  }),
  clearSelectedAttributes: () => set({ selectedAttributes: [], selectedAttribute: null }),
  setGraphMode: (mode) => set({ graphMode: mode }),
  setActivePath: (path) => set({ activePath: path }),
  setHoveredNode: (id, type) => set({ hoveredNodeId: id, hoveredNodeType: type }),
  setSearchQuery: (query) => set({ searchQuery: query }),
  setHighlightedNodes: (nodes) => set({ highlightedNodes: nodes }),

  setQueryTargetType: (typeId) => set({ queryTargetType: typeId, queryConditions: [] }),
  setQueryConditions: (conditions) => set({ queryConditions: conditions }),
  setQueryHasRelation: (hasRel) => set({ queryHasRelation: hasRel }),
  setQueryRelationLinkType: (linkTypeId) => set({ queryRelationLinkType: linkTypeId }),
  setQueryRelationTargetType: (typeId) => set({ queryRelationTargetType: typeId, queryRelationConditions: [] }),
  setQueryRelationConditions: (conditions) => set({ queryRelationConditions: conditions }),
  setQueryResult: (result) => set({ queryResult: result }),
  setIsQuerying: (isQuerying) => set({ isQuerying }),

  addSchemaSnapshot: (label, ontology) => set((state) => {
    const newSnapshot: SchemaSnapshot = {
      id: Math.random().toString(36).substring(2, 9),
      timestamp: Date.now(),
      label,
      ontology: JSON.parse(JSON.stringify(ontology)) // deep copy
    };
    saveSnapshotDb(newSnapshot).catch((err) =>
      console.error('Failed to save snapshot to IndexedDB:', err)
    );
    return {
      schemaSnapshots: [newSnapshot, ...state.schemaSnapshots]
    };
  }),
  deleteSchemaSnapshot: (id) => set((state) => {
    deleteSnapshotDb(id).catch((err) =>
      console.error('Failed to delete snapshot from IndexedDB:', err)
    );
    return {
      schemaSnapshots: state.schemaSnapshots.filter((s) => s.id !== id)
    };
  }),
  setSchemaSnapshots: (snapshots) => set({ schemaSnapshots: snapshots }),

  resetSelection: () => set({
    selectedObjectType: null,
    selectedLinkType: null,
    selectedInstance: null,
    selectedAttribute: null,
    selectedAttributes: [],
    activePath: []
  }),
  resetQuery: () => set({
    queryConditions: [],
    queryHasRelation: false,
    queryRelationLinkType: '',
    queryRelationTargetType: '',
    queryRelationConditions: [],
    queryResult: null,
    isQuerying: false
  })
}));
