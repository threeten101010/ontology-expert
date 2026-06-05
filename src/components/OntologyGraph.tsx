import React, { useState, useEffect, useRef } from 'react';
import * as Icons from 'lucide-react';
import type { Ontology, SemanticUniverse } from '../types/ontology';
import { useOntologyStore } from '../store/ontologyStore';

interface Position {
  x: number;
  y: number;
}

interface AttributeMapping {
  id: string;
  sourceTypeId: string;
  sourceProp: string;
  targetTypeId: string;
  targetProp: string;
  label: string;
}

export function getAttributeMappings(ontology: Ontology): AttributeMapping[] {
  const mappings: AttributeMapping[] = [];
  
  ontology.linkTypes.forEach((link) => {
    const source = ontology.objectTypes.find(t => t.id === link.sourceTypeId);
    const target = ontology.objectTypes.find(t => t.id === link.targetTypeId);
    if (!source || !target) return;
    
    // Check for same-named properties (excluding 'id')
    source.properties.forEach(sp => {
      target.properties.forEach(tp => {
        if (sp.name === tp.name && sp.name !== 'id') {
          mappings.push({
            id: `${source.id}.${sp.name}_to_${target.id}.${tp.name}`,
            sourceTypeId: source.id,
            sourceProp: sp.name,
            targetTypeId: target.id,
            targetProp: tp.name,
            label: `maps_${sp.name}`
          });
        }
      });
    });
    
    // Check for foreign key style properties (e.g. productId -> id)
    source.properties.forEach(sp => {
      const spLower = sp.name.toLowerCase();
      if (
        spLower === `${target.id.toLowerCase()}id` ||
        spLower === `${target.id.toLowerCase()}_id` ||
        spLower === `${target.id.toLowerCase()}code` ||
        spLower === `${target.id.toLowerCase()}_code`
      ) {
        const targetPk = target.primaryKey || 'id';
        const tp = target.properties.find(p => p.name === targetPk);
        if (tp) {
          mappings.push({
            id: `${source.id}.${sp.name}_to_${target.id}.${tp.name}`,
            sourceTypeId: source.id,
            sourceProp: sp.name,
            targetTypeId: target.id,
            targetProp: tp.name,
            label: 'foreign_key'
          });
        }
      }
    });
  });
  
  return mappings;
}

interface OntologyGraphProps {
  viewMode: 'schema' | 'instance';
  ontology: Ontology;
  universe: SemanticUniverse;
  selectedNodeId: string | null;
  onSelectNode: (id: string | null, type: 'objectType' | 'instance' | null) => void;
  searchQuery: string;
  highlightedNodes: string[];
}

export const OntologyGraph: React.FC<OntologyGraphProps> = ({
  viewMode,
  ontology,
  universe,
  selectedNodeId,
  onSelectNode,
  searchQuery,
  highlightedNodes,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const graphMode = useOntologyStore((state) => state.graphMode);
  const setGraphMode = useOntologyStore((state) => state.setGraphMode);
  const selectedAttributes = useOntologyStore((state) => state.selectedAttributes);
  const toggleSelectedAttribute = useOntologyStore((state) => state.toggleSelectedAttribute);
  const clearSelectedAttributes = useOntologyStore((state) => state.clearSelectedAttributes);
  const [nodePositions, setNodePositions] = useState<Record<string, Position>>({});
  const [pan, setPan] = useState<Position>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState<number>(1);
  const [isDraggingCanvas, setIsDraggingCanvas] = useState<boolean>(false);
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const dragStart = useRef<Position>({ x: 0, y: 0 });
  const nodeDragOffset = useRef<Position>({ x: 0, y: 0 });

  // Initialize node positions in a nice circle or grid based on nodes available
  useEffect(() => {
    const newPositions: Record<string, Position> = {};
    const center = { x: 400, y: 300 };

    if (viewMode === 'schema') {
      const types = ontology.objectTypes;
      types.forEach((type, index) => {
        // Spread in circle
        const angle = (index / types.length) * 2 * Math.PI;
        const radius = 180;
        newPositions[type.id] = {
          x: center.x + Math.cos(angle) * radius,
          y: center.y + Math.sin(angle) * radius,
        };
      });
    } else {
      const instances = universe.objects;
      // Group instances by type so they cluster together
      const typeGroups: Record<string, string[]> = {};
      instances.forEach((inst) => {
        if (!typeGroups[inst.typeId]) {
          typeGroups[inst.typeId] = [];
        }
        typeGroups[inst.typeId].push(inst.id);
      });

      const typesList = Object.keys(typeGroups);
      typesList.forEach((typeId, tIndex) => {
        const tAngle = (tIndex / typesList.length) * 2 * Math.PI;
        const tRadius = 220;
        const clusterCenter = {
          x: center.x + Math.cos(tAngle) * tRadius,
          y: center.y + Math.sin(tAngle) * tRadius,
        };

        const instIds = typeGroups[typeId];
        instIds.forEach((id, iIndex) => {
          const angle = (iIndex / instIds.length) * 2 * Math.PI;
          const radius = 55;
          newPositions[id] = {
            x: clusterCenter.x + (instIds.length > 1 ? Math.cos(angle) * radius : 0),
            y: clusterCenter.y + (instIds.length > 1 ? Math.sin(angle) * radius : 0),
          };
        });
      });
    }

    setNodePositions(newPositions);
    // Recenter canvas
    setPan({ x: 0, y: 0 });
    setZoom(0.95);
  }, [viewMode, ontology.objectTypes, universe.objects]);

  // Keep existing positions, only add new nodes
  useEffect(() => {
    const center = { x: 400, y: 300 };
    setNodePositions((prev) => {
      const next = { ...prev };
      let updated = false;

      if (viewMode === 'schema') {
        ontology.objectTypes.forEach((type) => {
          if (!next[type.id]) {
            const angle = Math.random() * 2 * Math.PI;
            const radius = 150 + Math.random() * 50;
            next[type.id] = {
              x: center.x + Math.cos(angle) * radius,
              y: center.y + Math.sin(angle) * radius,
            };
            updated = true;
          }
        });
      } else {
        universe.objects.forEach((inst) => {
          if (!next[inst.id]) {
            const angle = Math.random() * 2 * Math.PI;
            const radius = 200 + Math.random() * 80;
            next[inst.id] = {
              x: center.x + Math.cos(angle) * radius,
              y: center.y + Math.sin(angle) * radius,
            };
            updated = true;
          }
        });
      }

      return updated ? next : prev;
    });
  }, [ontology.objectTypes, universe.objects, viewMode]);

  // Handle Zooming (zooms toward the cursor position)
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const zoomFactor = 1.1;
    const nextZoom = e.deltaY < 0 ? zoom * zoomFactor : zoom / zoomFactor;
    const newZoom = Math.max(0.2, Math.min(3, nextZoom));

    const rect = containerRef.current?.getBoundingClientRect();
    if (rect) {
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      // Coordinate on canvas under mouse before zoom
      const canvasX = (mouseX - pan.x) / zoom;
      const canvasY = (mouseY - pan.y) / zoom;

      // Adjust pan to keep canvas coordinate under the mouse
      setPan({
        x: mouseX - canvasX * newZoom,
        y: mouseY - canvasY * newZoom,
      });
      setZoom(newZoom);
    }
  };

  // Dragging Handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as SVGElement;
    if (target.tagName === 'svg' || target.getAttribute('id') === 'canvas-bg') {
      setIsDraggingCanvas(true);
      dragStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDraggingCanvas) {
      setPan({
        x: e.clientX - dragStart.current.x,
        y: e.clientY - dragStart.current.y,
      });
    } else if (draggedNodeId) {
      // Calculate coordinates scaled for zoom and subtract offset to prevent snapping
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        const canvasX = (e.clientX - rect.left - pan.x) / zoom - nodeDragOffset.current.x;
        const canvasY = (e.clientY - rect.top - pan.y) / zoom - nodeDragOffset.current.y;
        setNodePositions((prev) => ({
          ...prev,
          [draggedNodeId]: { x: canvasX, y: canvasY },
        }));
      }
    }
  };

  const handleMouseUp = () => {
    setIsDraggingCanvas(false);
    setDraggedNodeId(null);
  };

  const handleNodeMouseDown = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setDraggedNodeId(id);
    onSelectNode(id, viewMode === 'schema' ? 'objectType' : 'instance');

    // Calculate drag offset to prevent snapping jump on click
    const rect = containerRef.current?.getBoundingClientRect();
    const pos = nodePositions[id];
    if (rect && pos) {
      const mouseCanvasX = (e.clientX - rect.left - pan.x) / zoom;
      const mouseCanvasY = (e.clientY - rect.top - pan.y) / zoom;
      nodeDragOffset.current = {
        x: mouseCanvasX - pos.x,
        y: mouseCanvasY - pos.y,
      };
    }
  };

  // Get dynamic Lucide Icon
  const getIcon = (name: string, className: string = 'w-5 h-5') => {
    const IconComponent = (Icons as any)[name] || Icons.HelpCircle;
    return <IconComponent className={className} />;
  };

  // Compile visual models
  const renderSchemaLinks = () => {
    return ontology.linkTypes.map((link) => {
      const sourcePos = nodePositions[link.sourceTypeId];
      const targetPos = nodePositions[link.targetTypeId];
      if (!sourcePos || !targetPos) return null;

      const isHighlighted =
        hoveredNodeId === link.sourceTypeId ||
        hoveredNodeId === link.targetTypeId ||
        selectedNodeId === link.sourceTypeId ||
        selectedNodeId === link.targetTypeId;

      // Draw curved or straight paths
      const dx = targetPos.x - sourcePos.x;
      const dy = targetPos.y - sourcePos.y;
      const dr = Math.sqrt(dx * dx + dy * dy);

      // Add a slight arc for aesthetics
      const path = `M${sourcePos.x},${sourcePos.y}A${dr},${dr} 0 0,1 ${targetPos.x},${targetPos.y}`;
      const midX = (sourcePos.x + targetPos.x) / 2 + (dy / dr) * 20;
      const midY = (sourcePos.y + targetPos.y) / 2 - (dx / dr) * 20;

      return (
        <g key={link.id} className="transition-all duration-300" style={{ opacity: graphMode === 'attribute' ? 0.15 : 1 }}>
          <path
            d={path}
            fill="none"
            stroke={isHighlighted ? 'url(#glow-link-gradient)' : 'rgba(148, 163, 184, 0.45)'}
            strokeWidth={isHighlighted ? 3 : 1.5}
            strokeDasharray={isHighlighted ? '6,6' : 'none'}
            className={isHighlighted ? 'animate-dash' : ''}
            markerEnd="url(#arrow)"
          />
          <rect
            x={midX - 50}
            y={midY - 10}
            width={100}
            height={20}
            rx={4}
            fill="#0f172a"
            stroke="rgba(148, 163, 184, 0.15)"
            strokeWidth={1}
          />
          <text
            x={midX}
            y={midY + 4}
            textAnchor="middle"
            fill={isHighlighted ? '#60a5fa' : '#94a3b8'}
            fontSize="10"
            fontWeight="500"
            fontFamily="Outfit, Inter, sans-serif"
          >
            {link.label}
          </text>
        </g>
      );
    });
  };

  const renderInstanceLinks = () => {
    return universe.links.map((link) => {
      const sourcePos = nodePositions[link.sourceInstanceId];
      const targetPos = nodePositions[link.targetInstanceId];
      if (!sourcePos || !targetPos) return null;

      const linkType = ontology.linkTypes.find((l) => l.id === link.typeId);
      const isHighlighted =
        hoveredNodeId === link.sourceInstanceId ||
        hoveredNodeId === link.targetInstanceId ||
        selectedNodeId === link.sourceInstanceId ||
        selectedNodeId === link.targetInstanceId ||
        highlightedNodes.includes(link.sourceInstanceId) ||
        highlightedNodes.includes(link.targetInstanceId);

      const dx = targetPos.x - sourcePos.x;
      const dy = targetPos.y - sourcePos.y;
      const dr = Math.sqrt(dx * dx + dy * dy) * 1.2;

      // Arc
      const path = `M${sourcePos.x},${sourcePos.y}A${dr},${dr} 0 0,1 ${targetPos.x},${targetPos.y}`;
      const midX = (sourcePos.x + targetPos.x) / 2 + (dy / (dr/1.2)) * 15;
      const midY = (sourcePos.y + targetPos.y) / 2 - (dx / (dr/1.2)) * 15;

      return (
        <g key={link.id} className="transition-all duration-300">
          <path
            d={path}
            fill="none"
            stroke={isHighlighted ? '#10b981' : 'rgba(148, 163, 184, 0.4)'}
            strokeWidth={isHighlighted ? 3 : 1.5}
            strokeDasharray={isHighlighted ? '5,5' : 'none'}
            className={isHighlighted ? 'animate-dash-fast' : ''}
            markerEnd={isHighlighted ? 'url(#arrow-active)' : 'url(#arrow)'}
          />
          <text
            x={midX}
            y={midY}
            textAnchor="middle"
            fill={isHighlighted ? '#34d399' : '#64748b'}
            fontSize="9"
            fontWeight="bold"
            fontFamily="monospace"
            className="select-none"
          >
            {linkType?.label || 'linked'}
          </text>
        </g>
      );
    });
  };

  const getPropPosition = (typeId: string, _propName: string, index: number, total: number) => {
    const parentPos = nodePositions[typeId] || { x: 400, y: 300 };
    const angle = (index / total) * 2 * Math.PI;
    const radius = 70; // satellite radius
    return {
      x: parentPos.x + Math.cos(angle) * radius,
      y: parentPos.y + Math.sin(angle) * radius,
    };
  };

  const renderAttributeNetwork = () => {
    const mappings = getAttributeMappings(ontology);

    return (
      <g>
        {/* Parent to property lines */}
        {ontology.objectTypes.map((type) => {
          const parentPos = nodePositions[type.id];
          if (!parentPos) return null;

          return type.properties.map((prop, idx) => {
            const propPos = getPropPosition(type.id, prop.name, idx, type.properties.length);
            const isSelected = selectedAttributes.some(
              (a) => a.objectTypeId === type.id && a.propertyName === prop.name
            );
            const isHovered = hoveredNodeId === `${type.id}.${prop.name}`;

            return (
              <line
                key={`line-${type.id}-${prop.name}`}
                x1={parentPos.x}
                y1={parentPos.y}
                x2={propPos.x}
                y2={propPos.y}
                stroke={isSelected ? '#3b82f6' : isHovered ? '#60a5fa' : 'rgba(148, 163, 184, 0.2)'}
                strokeWidth={isSelected ? 1.5 : 1}
                strokeDasharray="3,3"
              />
            );
          });
        })}

        {/* Mapped attribute-to-attribute edges */}
        {mappings.map((m) => {
          const source = ontology.objectTypes.find((t) => t.id === m.sourceTypeId);
          const target = ontology.objectTypes.find((t) => t.id === m.targetTypeId);
          if (!source || !target) return null;

          const sourceIdx = source.properties.findIndex((p) => p.name === m.sourceProp);
          const targetIdx = target.properties.findIndex((p) => p.name === m.targetProp);

          const srcPos = getPropPosition(m.sourceTypeId, m.sourceProp, sourceIdx, source.properties.length);
          const tgtPos = getPropPosition(m.targetTypeId, m.targetProp, targetIdx, target.properties.length);

          const isSrcSelected = selectedAttributes.some(
            (a) => a.objectTypeId === m.sourceTypeId && a.propertyName === m.sourceProp
          );
          const isTgtSelected = selectedAttributes.some(
            (a) => a.objectTypeId === m.targetTypeId && a.propertyName === m.targetProp
          );
          const isEitherSelected = isSrcSelected || isTgtSelected || hoveredNodeId === `${m.sourceTypeId}.${m.sourceProp}` || hoveredNodeId === `${m.targetTypeId}.${m.targetProp}`;
          const isBothSelected = isSrcSelected && isTgtSelected;

          const dx = tgtPos.x - srcPos.x;
          const dy = tgtPos.y - srcPos.y;
          const dr = Math.sqrt(dx * dx + dy * dy);
          const path = `M${srcPos.x},${srcPos.y}A${dr * 1.5},${dr * 1.5} 0 0,1 ${tgtPos.x},${tgtPos.y}`;

          return (
            <path
              key={m.id}
              d={path}
              fill="none"
              stroke={isBothSelected ? '#a855f7' : isEitherSelected ? '#818cf8' : 'rgba(129, 140, 248, 0.35)'}
              strokeWidth={isBothSelected ? 4 : isEitherSelected ? 2.5 : 1.2}
              strokeDasharray={isBothSelected ? 'none' : isEitherSelected ? '4,4' : 'none'}
              className={isEitherSelected ? 'animate-dash-fast' : ''}
              markerEnd={isEitherSelected ? 'url(#arrow-active)' : 'url(#arrow)'}
            />
          );
        })}

        {/* Property satellite circles */}
        {ontology.objectTypes.map((type) => {
          return type.properties.map((prop, idx) => {
            const propPos = getPropPosition(type.id, prop.name, idx, type.properties.length);
            const propId = `${type.id}.${prop.name}`;
            const isSelected = selectedAttributes.some(
              (a) => a.objectTypeId === type.id && a.propertyName === prop.name
            );
            const isHovered = hoveredNodeId === propId;

            let typeColor = 'stroke-slate-500 fill-[#0f172a]';
            if (prop.type === 'number') {
              typeColor = isSelected ? 'stroke-amber-400 fill-[#1c160c]' : 'stroke-amber-600/70 fill-[#0f172a]';
            } else if (prop.type === 'date') {
              typeColor = isSelected ? 'stroke-indigo-400 fill-[#15121c]' : 'stroke-indigo-600/70 fill-[#0f172a]';
            } else if (prop.type === 'boolean') {
              typeColor = isSelected ? 'stroke-emerald-400 fill-[#0c1c14]' : 'stroke-emerald-600/70 fill-[#0f172a]';
            } else {
              typeColor = isSelected ? 'stroke-blue-400 fill-[#0c1524]' : 'stroke-blue-600/70 fill-[#0f172a]';
            }

            return (
              <g
                key={propId}
                transform={`translate(${propPos.x}, ${propPos.y})`}
                className="cursor-pointer"
                onMouseDown={(e) => {
                  e.stopPropagation();
                  toggleSelectedAttribute({ objectTypeId: type.id, propertyName: prop.name });
                  onSelectNode(null, null); // Clear main node selection
                }}
                onMouseEnter={() => setHoveredNodeId(propId)}
                onMouseLeave={() => setHoveredNodeId(null)}
              >
                {(isSelected || isHovered) && (
                  <circle r="14" className="animate-pulse fill-none stroke-indigo-500/35 stroke-1" />
                )}
                
                <circle
                  r="9"
                  className={`transition-all duration-200 ${typeColor} stroke-2`}
                />

                <text
                  y="-14"
                  textAnchor="middle"
                  className={`text-[9px] font-mono tracking-tight select-none transition-colors ${
                    isSelected ? 'fill-indigo-300 font-bold' : 'fill-slate-400 font-medium'
                  }`}
                  style={{ pointerEvents: 'none' }}
                >
                  {prop.name}
                </text>

                {(isSelected || isHovered) && (
                  <text
                    y="20"
                    textAnchor="middle"
                    className="text-[7px] font-mono fill-slate-500 uppercase select-none"
                    style={{ pointerEvents: 'none' }}
                  >
                    {prop.type}
                  </text>
                )}
              </g>
            );
          });
        })}
      </g>
    );
  };

  const resetViewport = () => {
    setPan({ x: 0, y: 0 });
    setZoom(0.95);
  };

  const getTargetHighlightClass = (id: string) => {
    const isSearched = searchQuery.length > 0 && id.toLowerCase().includes(searchQuery.toLowerCase());
    const isSelected = selectedNodeId === id;
    const isQueryMatch = highlightedNodes.includes(id);

    if (isSelected) return 'ring-stroke-selected';
    if (isQueryMatch) return 'ring-stroke-query';
    if (isSearched) return 'ring-stroke-search';
    return '';
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full bg-[#0a0f1d] overflow-hidden cursor-grab active:cursor-grabbing select-none"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      style={{
        backgroundImage: 'radial-gradient(rgba(15, 23, 42, 0.8) 1px, transparent 0)',
        backgroundSize: '24px 24px',
      }}
    >
      {/* Canvas Grid lines */}
      <div className="absolute inset-0 pointer-events-none opacity-20" style={{
        backgroundImage: 'linear-gradient(to right, #1e293b 1px, transparent 1px), linear-gradient(to bottom, #1e293b 1px, transparent 1px)',
        backgroundSize: '120px 120px',
      }} />

      {/* SVG canvas */}
      <svg className="w-full h-full">
        {/* Invisible canvas background rect to capture pan gestures anywhere */}
        <rect id="canvas-bg" width="100%" height="100%" fill="transparent" />
        <defs>
          {/* Arrow markers */}
          <marker id="arrow" viewBox="0 0 10 10" refX="22" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="#64748b" />
          </marker>
          <marker id="arrow-active" viewBox="0 0 10 10" refX="22" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill="#10b981" />
          </marker>
          {/* Gradients */}
          <linearGradient id="glow-link-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3b82f6" />
            <stop offset="100%" stopColor="#60a5fa" />
          </linearGradient>
          {/* Shadows */}
          <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#000000" floodOpacity="0.4" />
          </filter>
          <filter id="node-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* Links rendering */}
          {viewMode === 'schema' ? renderSchemaLinks() : renderInstanceLinks()}

          {/* Nodes rendering */}
          {viewMode === 'schema'
            ? ontology.objectTypes.map((type) => {
                const pos = nodePositions[type.id];
                if (!pos) return null;
                const isSelected = selectedNodeId === type.id;
                const isHovered = hoveredNodeId === type.id;
                const searchClass = getTargetHighlightClass(type.id);

                const isAttributeMode = graphMode === 'attribute';

                return (
                  <g
                    key={type.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onMouseDown={(e) => !isAttributeMode && handleNodeMouseDown(e, type.id)}
                    onMouseEnter={() => !isAttributeMode && setHoveredNodeId(type.id)}
                    onMouseLeave={() => !isAttributeMode && setHoveredNodeId(null)}
                    className={isAttributeMode ? 'pointer-events-none' : 'cursor-pointer'}
                    filter="url(#shadow)"
                    style={{ opacity: isAttributeMode ? 0.35 : 1, transition: 'all 0.3s' }}
                  >
                    {/* Glowing outer halo */}
                    {(isSelected || isHovered) && !isAttributeMode && (
                      <>
                        <circle
                          r="32"
                          className={`animate-pulse fill-none stroke-2 ${
                            isSelected ? 'stroke-blue-500/50' : 'stroke-slate-500/30'
                          }`}
                        />
                        {/* Interactive rotating outer tactical ring */}
                        <circle
                          r="37"
                          className={`fill-none stroke-1 ${
                            isSelected ? 'stroke-blue-500/40 animate-spin-slow' : 'stroke-slate-500/20 animate-spin-slow-reverse'
                          }`}
                          strokeDasharray="4 6"
                        />
                      </>
                    )}

                    {/* Main Node body */}
                    <circle
                      r={isAttributeMode ? 16 : 24}
                      className={`transition-all duration-200 ${
                        isSelected && !isAttributeMode
                          ? 'fill-[#1e293b] stroke-blue-400 stroke-2'
                          : 'fill-[#1e293b] stroke-slate-500 hover:stroke-slate-300 hover:fill-[#2d3748] stroke-[1.5]'
                      } ${searchClass ? 'stroke-2 border-glowing' : ''}`}
                      style={{
                        stroke: searchClass === 'ring-stroke-search' ? '#f59e0b' : undefined,
                      }}
                    />

                    {/* Icon wrapper */}
                    <g transform={isAttributeMode ? "translate(-7, -7)" : "translate(-10, -10)"} className={isSelected && !isAttributeMode ? 'text-blue-400' : 'text-slate-400'}>
                      {getIcon(type.icon, isAttributeMode ? "w-3.5 h-3.5" : "w-5 h-5")}
                    </g>

                    {/* Labels */}
                    <text
                      y={isAttributeMode ? "28" : "40"}
                      textAnchor="middle"
                      className={`text-xs font-semibold select-none font-sans transition-colors duration-200 ${
                        isSelected && !isAttributeMode ? 'fill-blue-400' : 'fill-slate-200'
                      }`}
                      style={{ fontSize: isAttributeMode ? "10px" : "12px" }}
                    >
                      {type.label}
                    </text>
                    {!isAttributeMode && (
                      <text
                        y="54"
                        textAnchor="middle"
                        className="text-[9px] fill-slate-400 select-none font-sans"
                      >
                        {type.properties.length} Props
                      </text>
                    )}
                  </g>
                );
              })
            : universe.objects.map((inst) => {
                const pos = nodePositions[inst.id];
                if (!pos) return null;
                const isSelected = selectedNodeId === inst.id;
                const isHovered = hoveredNodeId === inst.id;
                const objType = ontology.objectTypes.find((t) => t.id === inst.typeId);
                const searchClass = getTargetHighlightClass(inst.id);

                // Highlight queries or conditions
                const isQueryMatch = highlightedNodes.includes(inst.id);

                let fillNode = 'fill-[#1e293b]';
                let strokeNode = 'stroke-slate-500 hover:stroke-slate-300 stroke-[1.5]';
                let textCol = 'fill-slate-300';
                
                if (isSelected) {
                  fillNode = 'fill-[#064e3b]';
                  strokeNode = 'stroke-[#10b981] stroke-2';
                  textCol = 'fill-[#10b981]';
                } else if (isQueryMatch) {
                  fillNode = 'fill-[#064e3b]/50';
                  strokeNode = 'stroke-[#34d399] stroke-2';
                  textCol = 'fill-[#34d399]';
                }

                // Custom coloring based on classification or status if applicable
                const classification = inst.properties.classification || inst.properties.status;
                let statusColorIndicator = null;
                if (classification === 'HOSTILE' || classification === 'CRITICAL' || classification === 'DELAYED') {
                  statusColorIndicator = '#ef4444'; // Red
                } else if (classification === 'PATROL' || classification === 'SHIPPED' || classification === 'ONLINE' || classification === 'TRACKING') {
                  statusColorIndicator = '#10b981'; // Green
                } else if (classification === 'SUSPECT' || classification === 'PENDING' || classification === 'ALARM' || classification === 'HIGH') {
                  statusColorIndicator = '#f59e0b'; // Amber
                }

                return (
                  <g
                    key={inst.id}
                    transform={`translate(${pos.x}, ${pos.y})`}
                    onMouseDown={(e) => handleNodeMouseDown(e, inst.id)}
                    onMouseEnter={() => setHoveredNodeId(inst.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    className="cursor-pointer"
                    filter="url(#shadow)"
                  >
                    {/* Outer glowing halo */}
                    {(isSelected || isHovered || isQueryMatch) && (
                      <>
                        <circle
                          r="28"
                          className={`animate-pulse fill-none stroke-2 ${
                            isSelected ? 'stroke-emerald-500/50' : isQueryMatch ? 'stroke-emerald-400/40' : 'stroke-slate-500/20'
                          }`}
                        />
                        {/* Interactive rotating outer tactical ring */}
                        <circle
                          r="33"
                          className={`fill-none stroke-1 ${
                            isSelected ? 'stroke-emerald-500/40 animate-spin-slow' : isQueryMatch ? 'stroke-emerald-400/30 animate-spin-slow' : 'stroke-slate-500/20 animate-spin-slow-reverse'
                          }`}
                          strokeDasharray="3 5"
                        />
                      </>
                    )}

                    <circle
                      r="20"
                      className={`transition-all duration-200 ${fillNode} ${strokeNode} stroke-1`}
                      style={{
                        stroke: searchClass === 'ring-stroke-search' ? '#f59e0b' : undefined,
                      }}
                    />

                    {/* Status dot indicator (highly tactical look) */}
                    {statusColorIndicator && (
                      <circle cx="14" cy="-14" r="5" fill={statusColorIndicator} stroke="#0f172a" strokeWidth={1.5} className="animate-ping" style={{ transformOrigin: '14px -14px' }} />
                    )}
                    {statusColorIndicator && (
                      <circle cx="14" cy="-14" r="4" fill={statusColorIndicator} stroke="#0f172a" strokeWidth={1} />
                    )}

                    {/* Icon */}
                    <g transform="translate(-8, -8)" className={isSelected ? 'text-emerald-400' : 'text-slate-400'}>
                      {getIcon(objType?.icon || 'Package', 'w-4 h-4')}
                    </g>

                    {/* Label */}
                    <text
                      y="32"
                      textAnchor="middle"
                      className={`text-[10px] font-bold font-mono tracking-tight select-none ${textCol}`}
                    >
                      {inst.properties.name || inst.id}
                    </text>
                    <text
                      y="42"
                      textAnchor="middle"
                      className="text-[8px] fill-slate-400 select-none font-mono"
                    >
                      {objType?.label || inst.typeId}
                    </text>
                  </g>
                );
              })}
          {viewMode === 'schema' && graphMode === 'attribute' && renderAttributeNetwork()}
        </g>
      </svg>

      {/* Floating Canvas UI Controls */}
      <div className="absolute bottom-6 left-6 flex items-center gap-2 bg-[#0c1324]/90 border border-slate-800 rounded-lg p-1.5 backdrop-blur-md shadow-2xl z-10">
        <button
          onClick={() => setZoom((z) => Math.min(3, z * 1.2))}
          className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-md transition-colors"
          title="Zoom In"
        >
          <Icons.ZoomIn className="w-4 h-4" />
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(0.2, z / 1.2))}
          className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-md transition-colors"
          title="Zoom Out"
        >
          <Icons.ZoomOut className="w-4 h-4" />
        </button>
        <button
          onClick={resetViewport}
          className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-md transition-colors"
          title="Recenter Viewport"
        >
          <Icons.RefreshCw className="w-4 h-4" />
        </button>
        <div className="h-4 w-px bg-slate-800 mx-1" />
        <span className="text-[10px] font-mono text-slate-400 px-1 select-none">
          {Math.round(zoom * 100)}%
        </span>
      </div>

      {/* Mode Indicator Overlay */}
      <div className="absolute top-6 left-6 pointer-events-none select-none z-10">
        <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 rounded-full px-3.5 py-1.5 backdrop-blur-sm shadow-xl">
          <div className={`w-2 h-2 rounded-full ${viewMode === 'schema' ? 'bg-blue-500 animate-pulse' : 'bg-emerald-500 animate-pulse'}`} />
          <span className="text-[10px] tracking-widest font-bold uppercase text-slate-300 font-mono">
            {viewMode === 'schema' ? 'Schema Model Space' : 'Semantic Instance Universe'}
          </span>
        </div>
      </div>

      {/* Graph Mode Selector Overlay (Entity Model vs Attribute Network) */}
      {viewMode === 'schema' && (
        <div className="absolute top-6 right-6 flex items-center bg-[#070b14]/90 border border-slate-800 rounded-xl p-1 backdrop-blur-md shadow-2xl z-10">
          <button
            onClick={() => {
              setGraphMode('entity');
              clearSelectedAttributes();
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
              graphMode === 'entity'
                ? 'bg-blue-600/20 border border-blue-500/30 text-blue-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icons.Layers className="w-3.5 h-3.5" />
            Entity Model
          </button>
          <button
            onClick={() => {
              setGraphMode('attribute');
              onSelectNode(null, null); // Clear entity selection
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
              graphMode === 'attribute'
                ? 'bg-indigo-600/20 border border-indigo-500/30 text-indigo-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icons.Workflow className="w-3.5 h-3.5" />
            Attribute Network
          </button>
        </div>
      )}
    </div>
  );
};
