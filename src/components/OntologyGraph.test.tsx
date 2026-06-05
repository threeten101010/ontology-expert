import { describe, it, expect, vi } from 'vitest';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { OntologyGraph } from './OntologyGraph';
import type { Ontology, SemanticUniverse } from '../types/ontology';

const mockOntology: Ontology = {
  objectTypes: [
    {
      id: 'asset',
      label: 'Asset',
      description: 'Physical tracking unit',
      icon: 'Plane',
      primaryKey: 'id',
      properties: [
        { name: 'id', type: 'string', required: true, description: 'ID' },
        { name: 'name', type: 'string', required: true, description: 'Name' },
      ],
    },
    {
      id: 'operator',
      label: 'Operator',
      description: 'Human actor',
      icon: 'User',
      primaryKey: 'id',
      properties: [
        { name: 'id', type: 'string', required: true, description: 'ID' },
      ],
    },
  ],
  linkTypes: [
    {
      id: 'operator_controls_asset',
      label: 'controls',
      sourceTypeId: 'operator',
      targetTypeId: 'asset',
      cardinality: 'one-to-many',
      description: 'controls link',
    },
  ],
  actionTypes: [],
};

const mockUniverse: SemanticUniverse = {
  objects: [
    {
      id: 'asset-1',
      typeId: 'asset',
      properties: { id: 'asset-1', name: 'Recon Drone' },
    },
    {
      id: 'operator-1',
      typeId: 'operator',
      properties: { id: 'operator-1', name: 'Alice' },
    },
  ],
  links: [
    {
      id: 'link-1',
      typeId: 'operator_controls_asset',
      sourceInstanceId: 'operator-1',
      targetInstanceId: 'asset-1',
    },
  ],
};

describe('OntologyGraph Component', () => {
  it('renders schema space nodes and links correctly', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const onSelectNode = vi.fn();

    await act(async () => {
      const root = createRoot(container);
      root.render(
        <OntologyGraph
          viewMode="schema"
          ontology={mockOntology}
          universe={mockUniverse}
          selectedNodeId={null}
          onSelectNode={onSelectNode}
          searchQuery=""
          highlightedNodes={[]}
        />
      );
    });

    // Check that canvas-bg and SVG elements exist
    const canvasBg = container.querySelector('#canvas-bg');
    expect(canvasBg).not.toBeNull();

    // Check that nodes are rendered
    const nodeLabels = Array.from(container.querySelectorAll('text')).map(el => el.textContent);
    expect(nodeLabels).toContain('Asset');
    expect(nodeLabels).toContain('Operator');

    // Check that the controls link is rendered
    expect(nodeLabels).toContain('controls');

    document.body.removeChild(container);
  });

  it('renders instance universe nodes and links correctly', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);

    const onSelectNode = vi.fn();

    await act(async () => {
      const root = createRoot(container);
      root.render(
        <OntologyGraph
          viewMode="instance"
          ontology={mockOntology}
          universe={mockUniverse}
          selectedNodeId={null}
          onSelectNode={onSelectNode}
          searchQuery=""
          highlightedNodes={[]}
        />
      );
    });

    // Verify node texts
    const textElements = Array.from(container.querySelectorAll('text')).map(el => el.textContent);
    expect(textElements).toContain('Recon Drone');
    expect(textElements).toContain('Alice');

    // Link label
    expect(textElements).toContain('controls');

    document.body.removeChild(container);
  });
});
