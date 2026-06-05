import React, { useState, useEffect } from 'react';
import * as Icons from 'lucide-react';
import type { Ontology, SemanticUniverse } from '../types/ontology';
import { runSQLQuery } from '../services/duckdb';
import { SvgChart } from './SvgChart';

interface AttributeInspectorProps {
  selectedAttribute: { objectTypeId: string; propertyName: string } | null;
  selectedAttributes?: { objectTypeId: string; propertyName: string }[];
  ontology: Ontology;
  universe: SemanticUniverse;
  onAddAuditLog: (log: string) => void;
}

export const AttributeInspector: React.FC<AttributeInspectorProps> = ({
  selectedAttribute,
  selectedAttributes = [],
  ontology: _ontology,
  universe,
  onAddAuditLog,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any[]>([]);
  const [sql, setSQL] = useState('');
  const [isMemoryFallback, setIsMemoryFallback] = useState(false);
  const [showSQL, setShowSQL] = useState(false);
  
  // Pivot and chart states
  const [viewType, setViewType] = useState<'flat' | 'pivot'>('pivot');
  const [pivotMetric, setPivotMetric] = useState<'volume' | 'avg_price'>('volume');

  const activeAttrs = selectedAttributes.length > 0 ? selectedAttributes : (selectedAttribute ? [selectedAttribute] : []);

  // Helper to format values
  const formatValue = (val: any, colName: string) => {
    if (val === null || val === undefined) return '-';
    if (typeof val === 'number') {
      if (colName.includes('price') || colName.includes('sek') || colName.includes('Amount')) {
        return `${Math.round(val).toLocaleString()} SEK`;
      }
      if (colName.includes('mileage') || colName.includes('km')) {
        return `${Math.round(val).toLocaleString()} km`;
      }
      return val.toLocaleString();
    }
    return String(val);
  };

  // Generate SQL query / Join blueprint
  useEffect(() => {
    if (activeAttrs.length === 0) return;

    const table = "scraped.listings_analytics";
    let generatedQuery = '';

    if (activeAttrs.length === 1) {
      const { objectTypeId, propertyName } = activeAttrs[0];
      
      if (objectTypeId === 'motorcycle' || objectTypeId === 'sweden_geography') {
        if (propertyName === 'brand') {
          generatedQuery = `SELECT brand, COUNT(*) as volume, ROUND(AVG(price_sek)) as avg_price, ROUND(AVG(mileage_km)) as avg_mileage FROM ${table} GROUP BY brand ORDER BY volume DESC LIMIT 10;`;
        } else if (propertyName === 'model') {
          generatedQuery = `SELECT brand, model, COUNT(*) as volume, ROUND(AVG(price_sek)) as avg_price FROM ${table} GROUP BY brand, model ORDER BY volume DESC LIMIT 15;`;
        } else if (propertyName === 'price_sek') {
          generatedQuery = `SELECT brand, COUNT(*) as volume, MIN(price_sek) as min_price, MAX(price_sek) as max_price, ROUND(AVG(price_sek)) as avg_price FROM ${table} GROUP BY brand ORDER BY volume DESC LIMIT 10;`;
        } else if (propertyName === 'mileage_km') {
          generatedQuery = `SELECT brand, COUNT(*) as volume, MIN(mileage_km) as min_mileage, MAX(mileage_km) as max_mileage, ROUND(AVG(mileage_km)) as avg_mileage FROM ${table} GROUP BY brand ORDER BY volume DESC LIMIT 10;`;
        } else if (propertyName === 'model_year') {
          generatedQuery = `SELECT model_year, COUNT(*) as volume, ROUND(AVG(price_sek)) as avg_price, ROUND(AVG(mileage_km)) as avg_mileage FROM ${table} GROUP BY model_year ORDER BY model_year DESC LIMIT 15;`;
        } else if (propertyName === 'location' || propertyName === 'kommun' || propertyName === 'region') {
          generatedQuery = `SELECT ${propertyName}, COUNT(*) as volume, ROUND(AVG(price_sek)) as avg_price FROM ${table} GROUP BY ${propertyName} ORDER BY volume DESC LIMIT 15;`;
        } else if (propertyName === 'country' || propertyName === 'status') {
          generatedQuery = `SELECT ${propertyName}, COUNT(*) as volume, ROUND(AVG(price_sek)) as avg_price FROM ${table} GROUP BY ${propertyName} ORDER BY volume DESC;`;
        } else if (propertyName === 'published_at') {
          generatedQuery = `SELECT CAST(published_at AS DATE) as date_published, COUNT(*) as volume, ROUND(AVG(price_sek)) as avg_price FROM ${table} GROUP BY date_published ORDER BY date_published DESC LIMIT 15;`;
        } else {
          generatedQuery = `SELECT ${propertyName}, COUNT(*) as volume, ROUND(AVG(price_sek)) as avg_price FROM ${table} GROUP BY ${propertyName} ORDER BY volume DESC LIMIT 10;`;
        }
      } else if (objectTypeId === 'listing_category') {
        generatedQuery = `SELECT 'Motorcycles' as category, COUNT(*) as volume, ROUND(AVG(price_sek)) as avg_price FROM ${table};`;
      } else if (objectTypeId === 'marketplace') {
        generatedQuery = `SELECT 'Blocket' as marketplace, COUNT(*) as total_listings, ROUND(AVG(price_sek)) as average_price FROM ${table};`;
      } else {
        generatedQuery = `SELECT ${propertyName}, COUNT(*) as volume FROM scraped.${objectTypeId} GROUP BY ${propertyName} LIMIT 10;`;
      }
    } else {
      // Multi-attribute Join compilation (TC-007)
      const typeIds = Array.from(new Set(activeAttrs.map(a => a.objectTypeId)));
      
      const primaryType = typeIds.includes('motorcycle') ? 'motorcycle' : typeIds[0];
      const otherTypes = typeIds.filter(t => t !== primaryType);
      
      const getTable = (tId: string) => {
        if (tId === 'motorcycle') return 'scraped.listings_analytics';
        if (tId === 'sweden_geography') return 'scraped.sweden_geography';
        return `scraped.${tId}`;
      };

      const getAlias = (tId: string) => {
        if (tId === 'motorcycle') return 'm';
        if (tId === 'sweden_geography') return 'g';
        return tId[0];
      };

      const selectCols = activeAttrs.map(a => {
        const alias = getAlias(a.objectTypeId);
        return `${alias}.${a.propertyName} AS ${a.objectTypeId}_${a.propertyName}`;
      });

      const groupCols = activeAttrs.map(a => {
        const alias = getAlias(a.objectTypeId);
        return `${alias}.${a.propertyName}`;
      });

      let joinSql = `SELECT \n  ${selectCols.join(',\n  ')},\n  COUNT(*) as volume`;
      
      if (typeIds.includes('motorcycle')) {
        joinSql += `,\n  ROUND(AVG(m.price_sek)) as avg_price`;
      }
      
      joinSql += `\nFROM ${getTable(primaryType)} ${getAlias(primaryType)}`;
      
      otherTypes.forEach(t => {
        const alias = getAlias(t);
        const tbl = getTable(t);
        if (t === 'sweden_geography' && primaryType === 'motorcycle') {
          joinSql += `\nJOIN ${tbl} ${alias} ON m.location = g.location`;
        } else {
          joinSql += `\nJOIN ${tbl} ${alias} ON ${getAlias(primaryType)}.id = ${alias}.id`;
        }
      });

      joinSql += `\nGROUP BY \n  ${groupCols.join(',\n  ')}`;
      joinSql += `\nORDER BY volume DESC\nLIMIT 20;`;
      
      generatedQuery = joinSql;
    }

    setSQL(generatedQuery);
  }, [selectedAttribute, selectedAttributes]);

  // Execute Query
  useEffect(() => {
    if (!sql) return;

    let active = true;
    const execute = async () => {
      setLoading(true);
      setError(null);
      setIsMemoryFallback(false);
      onAddAuditLog(`QUERY_ENGINE: Dispatching attribute analysis SQL...`);

      try {
        const rows = await runSQLQuery(sql);
        if (active) {
          setData(rows);
          onAddAuditLog(`QUERY_ENGINE: Attribute analysis returned ${rows.length} rows from DuckDB.`);
        }
      } catch (err: any) {
        console.warn('DuckDB query failed, falling back to in-memory aggregation:', err);
        if (active) {
          setIsMemoryFallback(true);
          try {
            // Traverse semantic universe links for multi-dimensional aggregation
            const typeIds = activeAttrs.map(a => a.objectTypeId);
            const primaryType = typeIds.includes('motorcycle') ? 'motorcycle' : activeAttrs[0].objectTypeId;
            
            const primaryObjects = universe.objects.filter(o => o.typeId === primaryType);
            const counts: Record<string, { volume: number; sumPrice: number; priceCount: number; keyValues: Record<string, any> }> = {};

            primaryObjects.forEach(obj => {
              const resolvedValues: Record<string, any> = {};
              
              activeAttrs.forEach(attr => {
                const aliasKey = `${attr.objectTypeId}_${attr.propertyName}`;
                if (attr.objectTypeId === primaryType) {
                  resolvedValues[aliasKey] = obj.properties[attr.propertyName] ?? 'Unknown';
                } else {
                  const connected = universe.objects.find(other => {
                    if (other.typeId !== attr.objectTypeId) return false;
                    return universe.links.some(l => 
                      (l.sourceInstanceId === obj.id && l.targetInstanceId === other.id) ||
                      (l.targetInstanceId === obj.id && l.sourceInstanceId === other.id)
                    );
                  });
                  resolvedValues[aliasKey] = connected ? (connected.properties[attr.propertyName] ?? 'Unknown') : 'Unknown';
                }
              });

              const compoundKey = activeAttrs.map(attr => resolvedValues[`${attr.objectTypeId}_${attr.propertyName}`]).join('|||');
              const price = Number(obj.properties.price_sek || obj.properties.price || obj.properties.totalAmount || 0);

              if (!counts[compoundKey]) {
                counts[compoundKey] = {
                  volume: 0,
                  sumPrice: 0,
                  priceCount: 0,
                  keyValues: resolvedValues
                };
              }

              counts[compoundKey].volume += 1;
              if (price) {
                counts[compoundKey].sumPrice += price;
                counts[compoundKey].priceCount += 1;
              }
            });

            const rows = Object.values(counts).map(d => {
              const row: Record<string, any> = { ...d.keyValues, volume: d.volume };
              if (d.priceCount > 0) {
                row.avg_price = d.sumPrice / d.priceCount;
              }
              return row;
            }).sort((a, b) => b.volume - a.volume);

            setData(rows);
            onAddAuditLog(`QUERY_ENGINE: Memory fallback active. Grouped ${primaryObjects.length} instances.`);
          } catch (memErr) {
            setError('Could not query database or parse in-memory fallback.');
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    execute();

    return () => {
      active = false;
    };
  }, [sql, universe]);

  const columns = data.length > 0 ? Object.keys(data[0]) : [];

  // Determine chart types
  const renderVisualChart = () => {
    if (activeAttrs.length === 0 || data.length === 0) return null;
    
    // Single Attribute Charting (TC-006)
    if (activeAttrs.length === 1) {
      const { propertyName } = activeAttrs[0];
      
      if (propertyName === 'published_at') {
        return (
          <SvgChart
            type="line"
            data={data}
            xKey="date_published"
            yKey="volume"
            colorTheme="emerald"
          />
        );
      }
      
      if (propertyName === 'price_sek' || propertyName === 'mileage_km') {
        // Run a scatter query for price vs mileage
        const [scatterData, setScatterData] = useState<any[]>([]);
        useEffect(() => {
          runSQLQuery("SELECT mileage_km, price_sek, brand, model FROM scraped.listings_analytics WHERE mileage_km IS NOT NULL AND price_sek IS NOT NULL LIMIT 45;")
            .then(res => setScatterData(res))
            .catch(() => {});
        }, []);

        return (
          <SvgChart
            type="scatter"
            data={scatterData}
            xKey="mileage_km"
            yKey="price_sek"
            colorTheme="amber"
          />
        );
      }

      // Default discrete bar chart
      return (
        <SvgChart
          type="bar"
          data={data}
          xKey={propertyName}
          yKey="volume"
          colorTheme="indigo"
        />
      );
    }

    return null;
  };

  const renderPivotTable = () => {
    if (activeAttrs.length !== 2 || data.length === 0) return null;
    const rowProp = `${activeAttrs[0].objectTypeId}_${activeAttrs[0].propertyName}`;
    const colProp = `${activeAttrs[1].objectTypeId}_${activeAttrs[1].propertyName}`;

    const uniqueRows = Array.from(new Set(data.map(r => r[rowProp]).filter(Boolean)));
    const uniqueCols = Array.from(new Set(data.map(r => r[colProp]).filter(Boolean)));

    return (
      <div className="border border-slate-850 rounded-xl overflow-hidden shadow-2xl animate-fade-in bg-slate-950/20">
        <div className="bg-[#0b101c] px-3 py-2 border-b border-slate-850 flex items-center justify-between text-[10px]">
          <span className="font-mono text-slate-400 uppercase tracking-wider font-bold">2D Pivot Matrix</span>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500 font-mono">Metric:</span>
            <select 
              value={pivotMetric} 
              onChange={(e) => setPivotMetric(e.target.value as 'volume' | 'avg_price')}
              className="bg-slate-950 border border-slate-800 text-[10px] font-mono text-indigo-400 rounded px-1.5 py-0.5 focus:outline-none focus:border-indigo-600"
            >
              <option value="volume">Listings Volume</option>
              {columns.includes('avg_price') && <option value="avg_price">Average Price</option>}
            </select>
          </div>
        </div>
        <div className="overflow-x-auto max-h-[300px] custom-scrollbar">
          <table className="w-full text-[9px] font-mono text-left border-collapse">
            <thead>
              <tr className="bg-slate-900/80 border-b border-slate-800 text-slate-400">
                <th className="px-3 py-2 font-bold uppercase border-r border-slate-850 bg-slate-950/40">
                  {activeAttrs[0].propertyName} \ {activeAttrs[1].propertyName}
                </th>
                {uniqueCols.map(colVal => (
                  <th key={String(colVal)} className="px-3 py-2 font-bold uppercase text-center min-w-[70px]">
                    {String(colVal)}
                  </th>
                ))}
                <th className="px-3 py-2 font-bold uppercase text-center border-l border-slate-850 bg-slate-950/20">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/60 bg-[#070b14]/50">
              {uniqueRows.map(rowVal => {
                let rowTotal = 0;
                return (
                  <tr key={String(rowVal)} className="hover:bg-slate-800/10">
                    <td className="px-3 py-2 font-bold text-slate-300 border-r border-slate-850 bg-slate-950/20">
                      {String(rowVal)}
                    </td>
                    {uniqueCols.map(colVal => {
                      const match = data.find(r => r[rowProp] === rowVal && r[colProp] === colVal);
                      const cellVal = match ? match[pivotMetric] : 0;
                      if (pivotMetric === 'volume') rowTotal += Number(cellVal || 0);
                      return (
                        <td key={String(colVal)} className="px-3 py-2 text-center text-slate-400 font-semibold">
                          {match ? formatValue(cellVal, pivotMetric) : '-'}
                        </td>
                      );
                    })}
                    <td className="px-3 py-2 text-center font-bold text-indigo-400 border-l border-slate-850 bg-slate-950/20">
                      {pivotMetric === 'volume' ? rowTotal.toLocaleString() : '-'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5 animate-fade-in">
      
      {/* Header Info */}
      <div className="flex items-start gap-2.5">
        <div className="p-2.5 bg-indigo-950/40 border border-indigo-800/30 rounded-lg text-indigo-400">
          <Icons.Sliders className="w-5 h-5" />
        </div>
        <div>
          <span className="text-[9px] font-mono bg-indigo-950/60 border border-indigo-900/40 px-2 py-0.5 rounded text-indigo-400 uppercase font-semibold">
            {activeAttrs.length > 1 ? `Multi Join Node (${activeAttrs.length})` : 'Dimension Node'}
          </span>
          <h3 className="text-sm font-bold font-sans tracking-tight text-indigo-300">
            {activeAttrs.length > 1 
              ? activeAttrs.map(a => `${a.objectTypeId}.${a.propertyName}`).join(' ⨝ ')
              : `${activeAttrs[0]?.objectTypeId} > ${activeAttrs[0]?.propertyName}`
            }
          </h3>
          <span className="text-[9px] text-slate-500 font-mono">
            Mode: {activeAttrs.length > 1 ? 'Relational SQL JOIN' : 'Single Column Group By'}
          </span>
        </div>
      </div>

      {/* Visual Join Graph indicator (TC-007) */}
      {activeAttrs.length > 1 && (
        <div className="bg-[#0b101c] border border-slate-900 rounded-xl p-3 space-y-2 animate-fade-in">
          <span className="text-[9px] font-mono font-bold text-purple-400 uppercase tracking-widest block">
            Visual Relational Join Graph
          </span>
          <div className="flex items-center gap-1.5 flex-wrap">
            {activeAttrs.map((attr, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <Icons.Link className="w-3.5 h-3.5 text-purple-500 animate-pulse" />}
                <div className="bg-slate-950 border border-slate-850 px-2.5 py-1 rounded-lg flex flex-col items-center">
                  <span className="text-[10px] text-slate-300 font-bold font-mono">{attr.objectTypeId}</span>
                  <span className="text-[8px] text-slate-500 font-mono">{attr.propertyName}</span>
                </div>
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* Charts Panel (TC-006) */}
      {activeAttrs.length === 1 && renderVisualChart()}

      {/* SQL Code Box */}
      <div className="border border-slate-880 rounded-xl overflow-hidden bg-slate-950/80">
        <button
          onClick={() => setShowSQL(!showSQL)}
          className="w-full flex items-center justify-between px-3 py-2 text-xs font-mono text-slate-400 hover:text-slate-200 border-b border-slate-900 bg-slate-950/60"
        >
          <span className="flex items-center gap-1.5 font-bold">
            <Icons.Database className="w-3.5 h-3.5 text-indigo-500" />
            {activeAttrs.length > 1 ? 'Relational JOIN SQL Query' : 'Active Query Blueprint'}
          </span>
          {showSQL ? <Icons.ChevronUp className="w-3.5 h-3.5" /> : <Icons.ChevronDown className="w-3.5 h-3.5" />}
        </button>
        {showSQL && (
          <div className="p-3 bg-[#050811] text-[9px] font-mono text-emerald-400 overflow-x-auto select-text leading-normal max-h-36 custom-scrollbar whitespace-pre-wrap">
            {sql}
          </div>
        )}
      </div>

      {/* Results Box */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 uppercase tracking-wider">
          <span>Relational Dimensional Grid</span>
          {isMemoryFallback ? (
            <span className="text-amber-500 font-bold flex items-center gap-1">
              <Icons.ShieldAlert className="w-3 h-3 animate-pulse" /> Memory Cache
            </span>
          ) : (
            <span className="text-emerald-400 font-bold flex items-center gap-1">
              <Icons.Activity className="w-3 h-3" /> Live DuckDB
            </span>
          )}
        </div>

        {/* Pivot Toggle for 2D attribute comparison */}
        {activeAttrs.length === 2 && (
          <div className="flex bg-slate-950 border border-slate-900 p-0.5 rounded-lg gap-1 max-w-fit">
            <button
              onClick={() => setViewType('pivot')}
              className={`px-2 py-1 rounded text-[9px] font-mono font-bold transition-all ${
                viewType === 'pivot' ? 'bg-indigo-600 text-slate-950 font-bold' : 'text-slate-400'
              }`}
            >
              Pivot Grid
            </button>
            <button
              onClick={() => setViewType('flat')}
              className={`px-2 py-1 rounded text-[9px] font-mono font-bold transition-all ${
                viewType === 'flat' ? 'bg-indigo-600 text-slate-950 font-bold' : 'text-slate-400'
              }`}
            >
              Flat Table
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 space-y-3 bg-[#0a0f1d]/50 border border-slate-900 rounded-xl">
            <Icons.Orbit className="w-8 h-8 text-indigo-500 animate-spin" style={{ animationDuration: '3s' }} />
            <div className="text-center">
              <span className="text-xs font-mono text-indigo-400 font-bold block animate-pulse">Running SQL queries...</span>
              <span className="text-[9px] text-slate-500 font-mono">Executing local DuckDB-WASM engine</span>
            </div>
          </div>
        ) : error ? (
          <div className="p-4 bg-red-950/20 border border-red-900/30 rounded-xl text-center space-y-1">
            <Icons.AlertCircle className="w-5 h-5 text-red-400 mx-auto" />
            <p className="text-xs text-red-400 font-semibold">{error}</p>
          </div>
        ) : data.length === 0 ? (
          <div className="p-6 bg-slate-950/30 border border-slate-900 rounded-xl text-center text-xs text-slate-500">
            No rows returned from query.
          </div>
        ) : (
          activeAttrs.length === 2 && viewType === 'pivot' ? (
            renderPivotTable()
          ) : (
            <div className="border border-slate-850 rounded-xl overflow-hidden shadow-2xl">
              <div className="overflow-x-auto max-h-[300px] custom-scrollbar">
                <table className="w-full text-[10px] font-mono text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900/80 border-b border-slate-800 text-slate-400">
                      {columns.map((col) => (
                        <th key={col} className="px-3 py-2 font-bold uppercase tracking-wider whitespace-nowrap">
                          {col === 'volume' || col === 'listings' ? 'listings count' : col.replace(/_/g, ' ').replace(/[a-z]+_/g, '')}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-900/60 bg-[#070b14]/50">
                    {data.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-800/20 transition-colors">
                        {columns.map((col) => (
                          <td key={col} className="px-3 py-2 font-semibold text-slate-300">
                            {formatValue(row[col], col)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="bg-slate-900/50 border-t border-slate-850 px-3 py-1.5 flex justify-between items-center text-[9px] font-mono text-slate-500 select-none">
                <span>Rows Count: {data.length}</span>
                <span>Loaded via WebAssembly</span>
              </div>
            </div>
          )
        )}
      </div>

    </div>
  );
};
