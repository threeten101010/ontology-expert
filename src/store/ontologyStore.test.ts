import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useOntologyStore } from './ontologyStore';
import type { ObjectType, LinkType, ObjectInstance, Ontology } from '../types/ontology';

vi.mock('../services/schemaDb', () => ({
  saveSnapshotDb: vi.fn().mockResolvedValue(undefined),
  deleteSnapshotDb: vi.fn().mockResolvedValue(undefined),
  loadSnapshotsDb: vi.fn().mockResolvedValue([]),
}));

const mockObjectType: ObjectType = {
  id: 'test_object',
  label: 'Test Object',
  description: 'Test Description',
  icon: 'Activity',
  primaryKey: 'id',
  properties: [
    { name: 'id', type: 'string', required: true, description: 'ID' },
    { name: 'name', type: 'string', required: false, description: 'Name' }
  ]
};

const mockLinkType: LinkType = {
  id: 'test_link',
  label: 'Test Link',
  sourceTypeId: 'test_object',
  targetTypeId: 'test_object_target',
  cardinality: 'one-to-many',
  description: 'Test Link Description'
};

const mockInstance: ObjectInstance = {
  id: 'instance_1',
  typeId: 'test_object',
  properties: { id: 'instance_1', name: 'John Doe' }
};

describe('Ontology Zustand Store', () => {
  beforeEach(() => {
    useOntologyStore.getState().resetSelection();
    useOntologyStore.getState().resetQuery();
  });

  it('should initialize with default empty values', () => {
    const state = useOntologyStore.getState();
    expect(state.selectedObjectType).toBeNull();
    expect(state.selectedLinkType).toBeNull();
    expect(state.selectedInstance).toBeNull();
    expect(state.selectedAttribute).toBeNull();
    expect(state.activePath).toEqual([]);
  });

  it('should select object type and update activePath', () => {
    const store = useOntologyStore.getState();
    store.setSelectedObjectType(mockObjectType);
    
    const updatedState = useOntologyStore.getState();
    expect(updatedState.selectedObjectType).toEqual(mockObjectType);
    expect(updatedState.selectedLinkType).toBeNull();
    expect(updatedState.activePath).toEqual(['test_object']);
  });

  it('should select link type and update activePath', () => {
    const store = useOntologyStore.getState();
    store.setSelectedLinkType(mockLinkType);
    
    const updatedState = useOntologyStore.getState();
    expect(updatedState.selectedLinkType).toEqual(mockLinkType);
    expect(updatedState.selectedObjectType).toBeNull();
    expect(updatedState.activePath).toEqual(['test_link']);
  });

  it('should select instance and update activePath', () => {
    const store = useOntologyStore.getState();
    store.setSelectedInstance(mockInstance);
    
    const updatedState = useOntologyStore.getState();
    expect(updatedState.selectedInstance).toEqual(mockInstance);
    expect(updatedState.activePath).toEqual(['instance_1']);
  });

  it('should select attribute and generate composite activePath', () => {
    const store = useOntologyStore.getState();
    store.setSelectedAttribute({ objectTypeId: 'test_object', propertyName: 'name' });
    
    const updatedState = useOntologyStore.getState();
    expect(updatedState.selectedAttribute).toEqual({ objectTypeId: 'test_object', propertyName: 'name' });
    expect(updatedState.activePath).toEqual(['test_object', 'test_object.name']);
  });

  it('should reset selections correctly', () => {
    const store = useOntologyStore.getState();
    store.setSelectedObjectType(mockObjectType);
    store.resetSelection();
    
    const updatedState = useOntologyStore.getState();
    expect(updatedState.selectedObjectType).toBeNull();
    expect(updatedState.activePath).toEqual([]);
  });

  it('should handle schema snapshots additions and deletions', () => {
    const store = useOntologyStore.getState();
    const mockOntology: Ontology = { objectTypes: [mockObjectType], linkTypes: [], actionTypes: [] };
    
    store.addSchemaSnapshot('Version 1.0', mockOntology);
    let state = useOntologyStore.getState();
    expect(state.schemaSnapshots.length).toBe(1);
    expect(state.schemaSnapshots[0].label).toBe('Version 1.0');
    
    const snapId = state.schemaSnapshots[0].id;
    store.deleteSchemaSnapshot(snapId);
    state = useOntologyStore.getState();
    expect(state.schemaSnapshots.length).toBe(0);
  });
});
