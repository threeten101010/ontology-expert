import React, { useState } from 'react';

interface SvgChartProps {
  type: 'bar' | 'line' | 'scatter';
  data: any[];
  xKey: string;
  yKey: string;
  height?: number;
  colorTheme?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'mixed';
}

export const SvgChart: React.FC<SvgChartProps> = ({
  type,
  data,
  xKey,
  yKey,
  height = 180,
  colorTheme = 'indigo'
}) => {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [hoveredPoint, setHoveredPoint] = useState<any | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center bg-slate-950/20 border border-slate-900 rounded-xl" style={{ height }}>
        <span className="text-[10px] font-mono text-slate-500">No chart telemetry available</span>
      </div>
    );
  }

  // Dimension config
  const paddingLeft = 50;
  const paddingRight = 15;
  const paddingTop = 15;
  const paddingBottom = 30;
  const chartHeight = height - paddingTop - paddingBottom;

  // Themes
  const themeColors = {
    indigo: { stroke: '#6366f1', fill: 'rgba(99, 102, 241, 0.15)', bar: 'url(#grad-indigo)' },
    emerald: { stroke: '#10b981', fill: 'rgba(16, 185, 129, 0.15)', bar: 'url(#grad-emerald)' },
    amber: { stroke: '#f59e0b', fill: 'rgba(245, 158, 11, 0.15)', bar: 'url(#grad-amber)' },
    rose: { stroke: '#f43f5e', fill: 'rgba(244, 63, 94, 0.15)', bar: 'url(#grad-rose)' },
    mixed: { stroke: '#818cf8', fill: 'rgba(129, 140, 248, 0.15)', bar: 'url(#grad-mixed)' }
  };
  const activeColor = themeColors[colorTheme];

  // Render horizontal or vertical bar chart depending on number of points
  if (type === 'bar') {
    const chartWidth = 260; // Approximate responsive width
    const values = data.map((d) => Number(d[yKey] || 0));
    const maxVal = Math.max(...values, 1);
    
    // Sort discrete values by volume for better bars
    const barData = [...data].slice(0, 8); // Top 8 items

    return (
      <div className="bg-[#080d1a] border border-slate-900 rounded-xl p-3 space-y-2 relative shadow-inner">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest">Aggregate distribution</span>
          {hoveredPoint && (
            <span className="text-[9px] font-mono text-indigo-400 font-semibold animate-fade-in">
              {hoveredPoint.label}: {hoveredPoint.value.toLocaleString()}
            </span>
          )}
        </div>
        <svg viewBox={`0 0 320 ${height}`} className="w-full h-auto overflow-visible" style={{ maxHeight: height }}>
          <defs>
            <linearGradient id="grad-indigo" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#4f46e5" />
              <stop offset="100%" stopColor="#818cf8" />
            </linearGradient>
            <linearGradient id="grad-emerald" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#059669" />
              <stop offset="100%" stopColor="#34d399" />
            </linearGradient>
            <linearGradient id="grad-amber" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#d97706" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
            <linearGradient id="grad-rose" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#e11d48" />
              <stop offset="100%" stopColor="#fb7185" />
            </linearGradient>
          </defs>

          {/* Draw Y axis labels & lines */}
          {barData.map((item, idx) => {
            const label = String(item[xKey] || 'Unknown');
            const val = Number(item[yKey] || 0);
            const barWidth = (val / maxVal) * (chartWidth - 40);
            const y = paddingTop + idx * ((chartHeight + 10) / barData.length);
            const isHovered = hoveredIndex === idx;

            return (
              <g 
                key={idx} 
                className="cursor-pointer"
                onMouseEnter={() => {
                  setHoveredIndex(idx);
                  setHoveredPoint({ label, value: val });
                }}
                onMouseLeave={() => {
                  setHoveredIndex(null);
                  setHoveredPoint(null);
                }}
              >
                {/* Text Label */}
                <text
                  x={paddingLeft - 8}
                  y={y + 10}
                  textAnchor="end"
                  fill={isHovered ? '#f1f5f9' : '#94a3b8'}
                  className="text-[9px] font-mono font-bold"
                >
                  {label.length > 8 ? `${label.substring(0, 7)}...` : label}
                </text>

                {/* Background Track */}
                <rect
                  x={paddingLeft}
                  y={y}
                  width={chartWidth - 40}
                  height={14}
                  rx="3"
                  fill="rgba(15, 23, 42, 0.4)"
                  stroke="rgba(30, 41, 59, 0.4)"
                  strokeWidth="1"
                />

                {/* Value Bar */}
                <rect
                  x={paddingLeft}
                  y={y}
                  width={Math.max(barWidth, 2)}
                  height={14}
                  rx="3"
                  fill={isHovered ? '#a5b4fc' : activeColor.bar}
                  className="transition-all duration-300"
                />

                {/* Value Label inside / side */}
                <text
                  x={paddingLeft + Math.max(barWidth, 2) + 6}
                  y={y + 10}
                  fill={isHovered ? '#6366f1' : '#64748b'}
                  className="text-[8px] font-mono font-semibold"
                >
                  {val.toLocaleString()}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  if (type === 'line') {
    const chartWidth = 320;
    const values = data.map((d) => Number(d[yKey] || 0));
    const maxVal = Math.max(...values, 1);
    const minVal = Math.min(...values, 0);
    const range = maxVal - minVal;

    // Build line points
    const points = data.map((item, idx) => {
      const x = paddingLeft + (idx / (data.length - 1)) * (chartWidth - paddingLeft - paddingRight);
      const val = Number(item[yKey] || 0);
      const y = paddingTop + chartHeight - ((val - minVal) / range) * chartHeight;
      return { x, y, val, label: String(item[xKey] || '') };
    });

    const pathD = points.reduce((acc, p, idx) => {
      return idx === 0 ? `M${p.x},${p.y}` : `${acc} L${p.x},${p.y}`;
    }, '');

    const areaD = points.length > 0 
      ? `${pathD} L${points[points.length - 1].x},${paddingTop + chartHeight} L${points[0].x},${paddingTop + chartHeight} Z`
      : '';

    return (
      <div className="bg-[#080d1a] border border-slate-900 rounded-xl p-3 space-y-2 relative shadow-inner">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-mono text-slate-500 uppercase tracking-widest">Time volume trend</span>
          {hoveredPoint && (
            <span className="text-[9px] font-mono text-emerald-400 font-semibold animate-fade-in">
              {hoveredPoint.label}: {hoveredPoint.value.toLocaleString()}
            </span>
          )}
        </div>
        <svg viewBox={`0 0 ${chartWidth} ${height}`} className="w-full h-auto overflow-visible" style={{ maxHeight: height }}>
          <defs>
            <linearGradient id="area-grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={activeColor.stroke} stopOpacity="0.25" />
              <stop offset="100%" stopColor={activeColor.stroke} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
            const y = paddingTop + ratio * chartHeight;
            const gridVal = maxVal - ratio * range;
            return (
              <g key={idx}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={chartWidth - paddingRight}
                  y2={y}
                  stroke="rgba(51, 65, 85, 0.2)"
                  strokeWidth="0.8"
                  strokeDasharray="2,2"
                />
                <text
                  x={paddingLeft - 8}
                  y={y + 3}
                  textAnchor="end"
                  fill="#475569"
                  className="text-[8px] font-mono"
                >
                  {Math.round(gridVal).toLocaleString()}
                </text>
              </g>
            );
          })}

          {/* Area under the line */}
          {areaD && <path d={areaD} fill="url(#area-grad)" />}

          {/* Line path */}
          {pathD && (
            <path
              d={pathD}
              fill="none"
              stroke={activeColor.stroke}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Interactive Dots */}
          {points.map((p, idx) => {
            const isHovered = hoveredIndex === idx;
            return (
              <g key={idx}>
                <circle
                  cx={p.x}
                  cy={p.y}
                  r={isHovered ? 5 : 2}
                  fill={isHovered ? '#ffffff' : activeColor.stroke}
                  stroke={activeColor.stroke}
                  strokeWidth={isHovered ? 2 : 0}
                  className="cursor-pointer transition-all"
                  onMouseEnter={() => {
                    setHoveredIndex(idx);
                    setHoveredPoint({ label: p.label, value: p.val });
                  }}
                  onMouseLeave={() => {
                    setHoveredIndex(null);
                    setHoveredPoint(null);
                  }}
                />
                {/* Draw very brief sparse dates on X-axis */}
                {(idx === 0 || idx === Math.floor(points.length / 2) || idx === points.length - 1) && (
                  <text
                    x={p.x}
                    y={paddingTop + chartHeight + 15}
                    textAnchor="middle"
                    fill="#64748b"
                    className="text-[8px] font-mono"
                  >
                    {p.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  if (type === 'scatter') {
    const chartWidth = 320;
    const xValues = data.map((d) => Number(d[xKey] || 0));
    const yValues = data.map((d) => Number(d[yKey] || 0));
    
    const maxX = Math.max(...xValues, 1);
    const minX = Math.min(...xValues, 0);
    const maxY = Math.max(...yValues, 1);
    const minY = Math.min(...yValues, 0);
    
    const rangeX = maxX - minX;
    const rangeY = maxY - minY;

    // Filter down to points to avoid rendering hundreds of nodes
    const scatterPoints = data.slice(0, 50).map((item) => {
      const xv = Number(item[xKey]);
      const yv = Number(item[yKey]);
      const cx = paddingLeft + ((xv - minX) / rangeX) * (chartWidth - paddingLeft - paddingRight);
      const cy = paddingTop + chartHeight - ((yv - minY) / rangeY) * chartHeight;
      return {
        cx,
        cy,
        xVal: xv,
        yVal: yv,
        brand: String(item.brand || 'Other'),
        model: String(item.model || ''),
        raw: item
      };
    });

    return (
      <div className="bg-[#080d1a] border border-slate-900 rounded-xl p-3 space-y-2 relative shadow-inner">
        <div className="flex items-center justify-between">
          <span className="text-[9px] font-mono text-slate-500 uppercase tracking-wider">Price (SEK) vs Mileage (km)</span>
          {hoveredPoint && (
            <span className="text-[9px] font-mono text-amber-400 font-semibold animate-fade-in">
              {hoveredPoint.label}: {Math.round(hoveredPoint.x).toLocaleString()} km | {Math.round(hoveredPoint.y).toLocaleString()} SEK
            </span>
          )}
        </div>
        <svg viewBox={`0 0 ${chartWidth} ${height}`} className="w-full h-auto overflow-visible" style={{ maxHeight: height }}>
          {/* Grid lines (X and Y axes) */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
            const y = paddingTop + ratio * chartHeight;
            const yLabel = maxY - ratio * rangeY;
            return (
              <g key={`y-${idx}`}>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={chartWidth - paddingRight}
                  y2={y}
                  stroke="rgba(51, 65, 85, 0.2)"
                  strokeWidth="0.8"
                  strokeDasharray="2,2"
                />
                <text
                  x={paddingLeft - 8}
                  y={y + 3}
                  textAnchor="end"
                  fill="#475569"
                  className="text-[8px] font-mono"
                >
                  {Math.round(yLabel / 1000)}k
                </text>
              </g>
            );
          })}

          {/* X Axis Labels */}
          {[0.25, 0.5, 0.75, 1].map((ratio, idx) => {
            const x = paddingLeft + ratio * (chartWidth - paddingLeft - paddingRight);
            const xLabel = minX + ratio * rangeX;
            return (
              <g key={`x-${idx}`}>
                <line
                  x1={x}
                  y1={paddingTop}
                  x2={x}
                  y2={paddingTop + chartHeight}
                  stroke="rgba(51, 65, 85, 0.15)"
                  strokeWidth="0.8"
                  strokeDasharray="2,2"
                />
                <text
                  x={x}
                  y={paddingTop + chartHeight + 12}
                  textAnchor="middle"
                  fill="#475569"
                  className="text-[8px] font-mono"
                >
                  {Math.round(xLabel / 1000)}k km
                </text>
              </g>
            );
          })}

          {/* Scatter Points */}
          {scatterPoints.map((p, idx) => {
            const isHovered = hoveredIndex === idx;
            const dotColor = p.brand.toLowerCase() === 'yamaha' ? '#3b82f6' : 
                             p.brand.toLowerCase() === 'honda' ? '#ef4444' :
                             p.brand.toLowerCase() === 'bmw' ? '#38bdf8' :
                             p.brand.toLowerCase() === 'ktm' ? '#f97316' : '#a855f7';
            return (
              <circle
                key={idx}
                cx={p.cx}
                cy={p.cy}
                r={isHovered ? 6 : 3.5}
                fill={dotColor}
                opacity={isHovered ? 1.0 : 0.75}
                stroke="#ffffff"
                strokeWidth={isHovered ? 1.5 : 0}
                className="cursor-pointer transition-all"
                onMouseEnter={() => {
                  setHoveredIndex(idx);
                  setHoveredPoint({ label: `${p.brand} ${p.model}`, x: p.xVal, y: p.yVal });
                }}
                onMouseLeave={() => {
                  setHoveredIndex(null);
                  setHoveredPoint(null);
                }}
              />
            );
          })}
        </svg>
      </div>
    );
  }

  return null;
};
