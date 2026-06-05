import React, { useState, useEffect } from 'react';
import * as Icons from 'lucide-react';
import type { Ontology, SemanticUniverse } from '../types/ontology';
import { runSQLQuery } from '../services/duckdb';
import { AiTelemetryCopilot } from './AiTelemetryCopilot';

interface DashboardProps {
  templateId: string;
  ontology: Ontology;
  universe: SemanticUniverse;
  auditLogs: string[];
  onClearLogs: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  templateId,
  ontology,
  universe,
  auditLogs,
  onClearLogs,
}) => {
  const [blocketMetrics, setBlocketMetrics] = useState<{
    total: number;
    active: number;
    avgPrice: number;
    avgMileage: number;
    topBrands: { brand: string; volume: number; avg_price: number }[];
    topRegions: { region: string; volume: number }[];
  } | null>(null);
  const [loadingBlocket, setLoadingBlocket] = useState(false);
  const [blocketError, setBlocketError] = useState<string | null>(null);

  useEffect(() => {
    if (templateId !== 'blocket-marketplace') return;

    let active = true;
    const fetchStats = async () => {
      setLoadingBlocket(true);
      setBlocketError(null);
      try {
        const summaryRows = await runSQLQuery(
          "SELECT COUNT(*) as total, SUM(CASE WHEN is_active=TRUE THEN 1 ELSE 0 END) as active, AVG(price_sek) as avg_price, AVG(mileage_km) as avg_mileage FROM scraped.listings_analytics"
        );
        const brandRows = await runSQLQuery(
          "SELECT brand, COUNT(*) as volume, AVG(price_sek) as avg_price FROM scraped.listings_analytics WHERE brand IS NOT NULL GROUP BY brand ORDER BY volume DESC LIMIT 5"
        );
        const regionRows = await runSQLQuery(
          "SELECT region, COUNT(*) as volume FROM scraped.listings_analytics WHERE region IS NOT NULL GROUP BY region ORDER BY volume DESC LIMIT 5"
        );

        if (active) {
          const s = summaryRows[0] || {};
          setBlocketMetrics({
            total: Number(s.total || 0),
            active: Number(s.active || 0),
            avgPrice: Number(s.avg_price || 0),
            avgMileage: Number(s.avg_mileage || 0),
            topBrands: brandRows.map(r => ({
              brand: String(r.brand),
              volume: Number(r.volume),
              avg_price: Number(r.avg_price || 0),
            })),
            topRegions: regionRows.map(r => ({
              region: String(r.region),
              volume: Number(r.volume),
            })),
          });
        }
      } catch (err: any) {
        if (active) {
          console.error("Failed to load blocket metrics from DuckDB:", err);
          setBlocketError(err?.message || String(err));
        }
      } finally {
        if (active) setLoadingBlocket(false);
      }
    };

    fetchStats();
    return () => {
      active = false;
    };
  }, [templateId]);

  // Compute standard metrics
  const totalObjects = universe.objects.length;
  const totalLinks = universe.links.length;

  // Group objects by type id
  const objectsByType = universe.objects.reduce((acc, obj) => {
    acc[obj.typeId] = (acc[obj.typeId] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Group links by type id
  const linksByType = universe.links.reduce((acc, link) => {
    acc[link.typeId] = (acc[link.typeId] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Custom alert rendering based on active template category
  const renderContextualAlerts = () => {
    if (templateId === 'anduril-lattice-tactical') {
      // 1. Drone battery alert
      const lowBatteryAssets = universe.objects.filter(
        (o) => o.typeId === 'asset' && o.properties.batteryLevel < 50
      );
      // 2. Threat tracking
      const hostileTargets = universe.objects.filter(
        (o) => o.typeId === 'target' && o.properties.classification === 'HOSTILE'
      );

      return (
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-[#1c1212]/30 border border-red-900/30 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-red-400">
              <Icons.AlertTriangle className="w-4 h-4 animate-pulse" />
              <span className="text-xs font-mono font-bold uppercase tracking-wider">
                Critical Telemetry Alerts ({lowBatteryAssets.length})
              </span>
            </div>
            {lowBatteryAssets.length === 0 ? (
              <p className="text-[10px] text-slate-500 font-mono">All assets report optimal charge levels.</p>
            ) : (
              <div className="space-y-1.5 max-h-24 overflow-y-auto custom-scrollbar">
                {lowBatteryAssets.map((asset) => (
                  <div key={asset.id} className="flex justify-between items-center text-[10px] font-mono bg-[#201010]/50 border border-red-950 px-2 py-1 rounded">
                    <span className="text-red-400 font-bold">{asset.id}</span>
                    <span className="text-red-500 font-bold">{asset.properties.batteryLevel}% Charge</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-[#111c18]/30 border border-emerald-900/30 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-emerald-400">
              <Icons.ShieldAlert className="w-4 h-4" />
              <span className="text-xs font-mono font-bold uppercase tracking-wider">
                Threat Classification Matrix ({hostileTargets.length})
              </span>
            </div>
            {hostileTargets.length === 0 ? (
              <p className="text-[10px] text-slate-500 font-mono">No hostile threat vectors tracked inside perimeter.</p>
            ) : (
              <div className="space-y-1.5 max-h-24 overflow-y-auto custom-scrollbar">
                {hostileTargets.map((tgt) => (
                  <div key={tgt.id} className="flex justify-between items-center text-[10px] font-mono bg-[#102018]/50 border border-emerald-950 px-2 py-1 rounded">
                    <span className="text-emerald-400 font-bold">{tgt.id}</span>
                    <span className="text-rose-400 font-bold">{tgt.properties.speed} Knots | tracking</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    } else if (templateId === 'palantir-foundry-erp') {
      // ERP Delayed Orders
      const delayedOrders = universe.objects.filter(
        (o) => o.typeId === 'purchase_order' && o.properties.status === 'DELAYED'
      );
      // Low inventory
      const lowStockProducts = universe.objects.filter(
        (o) => o.typeId === 'product' && o.properties.stockLevel < 20
      );

      return (
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-[#1c1a12]/30 border border-amber-900/30 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-amber-400">
              <Icons.Clock className="w-4 h-4 animate-pulse" />
              <span className="text-xs font-mono font-bold uppercase tracking-wider">
                Supply Exception Delays ({delayedOrders.length})
              </span>
            </div>
            {delayedOrders.length === 0 ? (
              <p className="text-[10px] text-slate-500 font-mono">Zero delayed orders reported in vertical.</p>
            ) : (
              <div className="space-y-1.5 max-h-24 overflow-y-auto custom-scrollbar">
                {delayedOrders.map((ord) => (
                  <div key={ord.id} className="flex justify-between items-center text-[10px] font-mono bg-[#201c10]/50 border border-amber-950 px-2 py-1 rounded">
                    <span className="text-amber-400 font-bold">{ord.id}</span>
                    <span className="text-amber-500 font-bold">${ord.properties.totalAmount.toLocaleString()} USD</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-[#121620]/30 border border-blue-900/30 rounded-xl p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-blue-400">
              <Icons.PackageOpen className="w-4 h-4" />
              <span className="text-xs font-mono font-bold uppercase tracking-wider">
                Inventory Restock Alerts ({lowStockProducts.length})
              </span>
            </div>
            {lowStockProducts.length === 0 ? (
              <p className="text-[10px] text-slate-500 font-mono">All catalog products hold adequate stock values.</p>
            ) : (
              <div className="space-y-1.5 max-h-24 overflow-y-auto custom-scrollbar">
                {lowStockProducts.map((prod) => (
                  <div key={prod.id} className="flex justify-between items-center text-[10px] font-mono bg-[#101820]/50 border border-blue-950 px-2 py-1 rounded">
                    <span className="text-blue-400 font-bold">{prod.properties.name}</span>
                    <span className="text-rose-400 font-bold">{prod.properties.stockLevel} units remaining</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      );
    } else {
      // IoT sensor failures or alerts
      const alarmSensors = universe.objects.filter(
        (o) => o.typeId === 'sensor' && o.properties.status === 'ALARM'
      );
      return (
        <div className="bg-[#1c1212]/30 border border-red-900/30 rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-1.5 text-red-400">
            <Icons.RadioTower className="w-4 h-4 animate-pulse" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider">
              Abnormal Telemetry Alarms ({alarmSensors.length})
            </span>
          </div>
          {alarmSensors.length === 0 ? (
            <p className="text-[10px] text-slate-500 font-mono">All online sensor nodes reporting nominal values.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2 max-h-24 overflow-y-auto custom-scrollbar">
              {alarmSensors.map((s) => (
                <div key={s.id} className="flex justify-between items-center text-[10px] font-mono bg-[#201010]/50 border border-red-950 px-2.5 py-1 rounded">
                  <span className="text-red-400 font-bold">{s.id}</span>
                  <span className="text-red-500 font-bold">{s.properties.currentReading}°C reading</span>
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }
  };

  const isBlocket = templateId === 'blocket-marketplace';

  return (
    <div className="space-y-6 max-w-5xl mx-auto py-2">
      {/* Metric Summaries */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-[#0f172a]/40 border border-slate-800 rounded-2xl p-4 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">
              {isBlocket ? "Marketplace Listings Volume" : "Active Database Records"}
            </span>
            <span className="text-2xl font-bold font-mono text-emerald-400 mt-1 block">
              {isBlocket && blocketMetrics ? blocketMetrics.total.toLocaleString() : totalObjects}
            </span>
          </div>
          <div className="p-3 bg-emerald-950/30 border border-emerald-900/20 rounded-xl text-emerald-400">
            <Icons.Database className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-[#0f172a]/40 border border-slate-800 rounded-2xl p-4 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">
              {isBlocket ? "Average Price (SEK)" : "Active Semantic Links"}
            </span>
            <span className="text-2xl font-bold font-mono text-blue-400 mt-1 block">
              {isBlocket && blocketMetrics ? `${Math.round(blocketMetrics.avgPrice).toLocaleString()} SEK` : totalLinks}
            </span>
          </div>
          <div className="p-3 bg-blue-950/30 border border-blue-900/20 rounded-xl text-blue-400">
            {isBlocket ? <Icons.TrendingUp className="w-5 h-5" /> : <Icons.Link2 className="w-5 h-5" />}
          </div>
        </div>

        <div className="bg-[#0f172a]/40 border border-slate-800 rounded-2xl p-4 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">
              {isBlocket ? "Average Odometer (km)" : "Ontology Object Types"}
            </span>
            <span className="text-2xl font-bold font-mono text-slate-200 mt-1 block">
              {isBlocket && blocketMetrics ? `${Math.round(blocketMetrics.avgMileage).toLocaleString()} km` : ontology.objectTypes.length}
            </span>
          </div>
          <div className="p-3 bg-slate-900 border border-slate-850 rounded-xl text-slate-300">
            {isBlocket ? <Icons.Gauge className="w-5 h-5" /> : <Icons.Layers className="w-5 h-5" />}
          </div>
        </div>

        <div className="bg-[#0f172a]/40 border border-slate-800 rounded-2xl p-4 shadow-xl flex items-center justify-between">
          <div>
            <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest block">
              {isBlocket ? "Active Listings Available" : "Bound Action Workflows"}
            </span>
            <span className="text-2xl font-bold font-mono text-indigo-400 mt-1 block">
              {isBlocket && blocketMetrics ? blocketMetrics.active.toLocaleString() : ontology.actionTypes.length}
            </span>
          </div>
          <div className="p-3 bg-indigo-950/30 border border-indigo-900/20 rounded-xl text-indigo-400">
            {isBlocket ? <Icons.Activity className="w-5 h-5" /> : <Icons.Zap className="w-5 h-5" />}
          </div>
        </div>
      </div>

      {/* Context Specific alerts */}
      {renderContextualAlerts()}

      {/* Schema Statistics Analysis */}
      {isBlocket ? (
        loadingBlocket ? (
          <div className="flex flex-col items-center justify-center py-16 bg-[#0f172a]/20 border border-slate-800 rounded-2xl">
            <Icons.Orbit className="w-10 h-10 text-emerald-400 animate-spin" style={{ animationDuration: '3s' }} />
            <span className="text-xs font-mono text-emerald-400 font-bold block animate-pulse mt-4">
              Loading DuckDB-WASM stats...
            </span>
          </div>
        ) : blocketError ? (
          <div className="p-6 bg-red-950/20 border border-red-900/30 rounded-2xl text-center space-y-2">
            <Icons.AlertTriangle className="w-8 h-8 text-red-400 mx-auto" />
            <h4 className="text-sm font-mono font-bold text-red-400">Database Connection Error</h4>
            <p className="text-xs text-slate-400 max-w-md mx-auto">{blocketError}</p>
          </div>
        ) : blocketMetrics ? (
          <div className="grid grid-cols-2 gap-4 animate-fade-in">
            {/* Left: Top Brands */}
            <div className="bg-[#0f172a]/40 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
              <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block border-b border-slate-900 pb-2">
                Top Make/Brands Market Share (DuckDB Real-Time Analysis)
              </span>
              <div className="space-y-3.5 max-h-64 overflow-y-auto custom-scrollbar pt-1">
                {blocketMetrics.topBrands.map((brandInfo) => {
                  const percent = blocketMetrics.total > 0 ? (brandInfo.volume / blocketMetrics.total) * 100 : 0;
                  return (
                    <div key={brandInfo.brand} className="space-y-1">
                      <div className="flex justify-between items-center text-xs font-mono">
                        <span className="text-slate-300 font-bold">{brandInfo.brand}</span>
                        <span className="text-slate-400 font-semibold text-[10px]">
                          {brandInfo.volume} listings ({Math.round(percent)}%) - avg {Math.round(brandInfo.avg_price).toLocaleString()} SEK
                        </span>
                      </div>
                      <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-900">
                        <div
                          className="bg-gradient-to-r from-blue-600 to-indigo-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${percent * 3.5}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Top Regions */}
            <div className="bg-[#0f172a]/40 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
              <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block border-b border-slate-900 pb-2">
                Geographic Distribution by Län/Region (Sweden Hierarchy)
              </span>
              <div className="space-y-3.5 max-h-64 overflow-y-auto custom-scrollbar pt-1">
                {blocketMetrics.topRegions.map((regInfo) => {
                  const percent = blocketMetrics.total > 0 ? (regInfo.volume / blocketMetrics.total) * 100 : 0;
                  return (
                    <div key={regInfo.region} className="space-y-1">
                      <div className="flex justify-between items-center text-xs font-mono">
                        <span className="text-slate-300 font-bold">{regInfo.region}</span>
                        <span className="text-slate-400 font-semibold text-[10px]">
                          {regInfo.volume} listings ({Math.round(percent)}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-900">
                        <div
                          className="bg-gradient-to-r from-emerald-500 to-blue-500 h-full rounded-full transition-all duration-500"
                          style={{ width: `${percent * 2.2}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : null
      ) : (
        <div className="grid grid-cols-2 gap-4">
        <div className="bg-[#0f172a]/40 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block border-b border-slate-900 pb-2">
            Record Distribution by Entity Type
          </span>
          <div className="space-y-3.5 max-h-52 overflow-y-auto custom-scrollbar pt-1">
            {ontology.objectTypes.map((type) => {
              const count = objectsByType[type.id] || 0;
              const percent = totalObjects > 0 ? (count / totalObjects) * 100 : 0;
              return (
                <div key={type.id} className="space-y-1">
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-slate-300 font-bold">{type.label}</span>
                    <span className="text-slate-400 font-semibold">
                      {count} records ({Math.round(percent)}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-900">
                    <div
                      className="bg-gradient-to-r from-blue-600 to-emerald-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-[#0f172a]/40 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-3">
          <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider block border-b border-slate-900 pb-2">
            Link Association Densities
          </span>
          <div className="space-y-3.5 max-h-52 overflow-y-auto custom-scrollbar pt-1">
            {ontology.linkTypes.length === 0 ? (
              <p className="text-xs text-slate-500 font-mono text-center pt-6">No links bound in current schema.</p>
            ) : (
              ontology.linkTypes.map((link) => {
                const count = linksByType[link.id] || 0;
                const percent = totalLinks > 0 ? (count / totalLinks) * 100 : 0;
                return (
                  <div key={link.id} className="space-y-1">
                    <div className="flex justify-between items-center text-xs font-mono">
                      <span className="text-slate-300 font-bold">{link.label}</span>
                      <span className="text-slate-400 font-semibold">
                        {count} links ({Math.round(percent)}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-900">
                      <div
                        className="bg-gradient-to-r from-indigo-500 to-blue-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
      )}

      {/* AI Telemetry Copilot chat console (TC-008) */}
      {isBlocket && (
        <div className="animate-fade-in">
          <AiTelemetryCopilot />
        </div>
      )}

      {/* Audit Log monospaced terminal (Futuristic look) */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 shadow-2xl flex flex-col h-64">
        <div className="flex items-center justify-between border-b border-slate-900 pb-2 mb-2">
          <div className="flex items-center gap-2">
            <Icons.Terminal className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
              Tactical Audit Log Bus (Transaction Logs)
            </span>
          </div>
          <button
            onClick={onClearLogs}
            className="text-[10px] font-mono text-slate-500 hover:text-slate-300 flex items-center gap-1 transition-colors"
          >
            <Icons.Trash2 className="w-3 h-3" /> Clear Console
          </button>
        </div>
        <div className="flex-1 overflow-y-auto font-mono text-[10px] space-y-1 custom-scrollbar text-[#4ade80] opacity-85 select-text">
          {auditLogs.map((log, idx) => (
            <p key={idx} className="leading-relaxed">
              <span className="text-emerald-600 select-none">&gt;</span> {log}
            </p>
          ))}
          {auditLogs.length === 0 && (
            <p className="text-slate-600 italic">No events currently recorded. Execute actions or queries to begin audit flow.</p>
          )}
        </div>
      </div>
    </div>
  );
};
