import React, { useState, useRef, useEffect } from 'react';
import * as Icons from 'lucide-react';
import { runSQLQuery } from '../services/duckdb';

interface ChatMessage {
  id: string;
  sender: 'user' | 'copilot';
  text: string;
  sql?: string;
  explanation?: string;
  data?: any[];
  error?: string;
}

const SUGGESTIONS = [
  "Compare average prices by region",
  "Show top 5 brands by listing count",
  "Show me BMWs under 50000 km",
  "List Honda vehicles under 100k SEK",
  "Show listings volume grouped by model year"
];

// NLP SQL parser utility
function translateNlToSql(nl: string): { sql: string; explanation: string } {
  const query = nl.toLowerCase().trim();
  let sql = '';
  let explanation = '';

  if ((query.includes('average price') || query.includes('avg price')) && query.includes('region') || query.includes('price per region')) {
    sql = "SELECT region, COUNT(*) as volume, ROUND(AVG(price_sek)) as avg_price_sek, ROUND(AVG(mileage_km)) as avg_mileage_km FROM scraped.listings_analytics WHERE region IS NOT NULL GROUP BY region ORDER BY avg_price_sek DESC;";
    explanation = "This query aggregates active listings by Swedish region (län) to calculate total volume, average listing price (SEK), and average mileage (km).";
  } else if (query.includes('top') && (query.includes('brand') || query.includes('make') || query.includes('volume') || query.includes('listing count'))) {
    const limitMatch = query.match(/top\s+(\d+)/);
    const limit = limitMatch ? parseInt(limitMatch[1]) : 5;
    sql = `SELECT brand, COUNT(*) as volume, ROUND(AVG(price_sek)) as avg_price_sek, MIN(price_sek) as min_price_sek, MAX(price_sek) as max_price_sek FROM scraped.listings_analytics WHERE brand IS NOT NULL GROUP BY brand ORDER BY volume DESC LIMIT ${limit};`;
    explanation = `This query lists the top ${limit} motorcycle brands by classified volume, analyzing their average, minimum, and maximum prices.`;
  } else if (query.includes('mileage') || query.includes('km') || query.includes('odometer') || query.includes('distance')) {
    const kmMatch = query.match(/(\d+)\s*(?:thousand|k|000)?\s*km/i) || query.match(/under\s+(\d+)/);
    let km = 50000;
    if (kmMatch) {
      const valStr = kmMatch[1];
      km = parseInt(valStr);
      if (query.includes('k') && km < 1000) km *= 1000;
    }
    
    let brandCondition = '';
    let brandName = '';
    const brands = ['bmw', 'yamaha', 'honda', 'harley', 'ktm', 'kawasaki', 'suzuki', 'ducati'];
    for (const b of brands) {
      if (query.includes(b)) {
        brandCondition = `AND LOWER(brand) = '${b}'`;
        brandName = b.toUpperCase();
        break;
      }
    }

    sql = `SELECT brand, model, price_sek, mileage_km, model_year, location FROM scraped.listings_analytics WHERE mileage_km <= ${km} ${brandCondition} ORDER BY mileage_km ASC LIMIT 10;`;
    explanation = `This query lists vehicle records ${brandName ? `for ${brandName} ` : ''}with odometer values below ${km.toLocaleString()} km, sorted by mileage ascending.`;
  } else if (query.includes('price') || query.includes('sek') || query.includes('under') && query.match(/\d+/)) {
    const priceMatch = query.match(/under\s+(\d+)\s*(?:sek|k|000)?/i) || query.match(/(\d+)\s*(?:sek|k|000)/i);
    let price = 100000;
    if (priceMatch) {
      price = parseInt(priceMatch[1]);
      if (price < 1000) price *= 1000;
    }

    let brandCondition = '';
    let brandName = '';
    const brands = ['bmw', 'yamaha', 'honda', 'harley', 'ktm', 'kawasaki', 'suzuki', 'ducati'];
    for (const b of brands) {
      if (query.includes(b)) {
        brandCondition = `AND LOWER(brand) = '${b}'`;
        brandName = b.toUpperCase();
        break;
      }
    }

    sql = `SELECT brand, model, price_sek, mileage_km, model_year, location FROM scraped.listings_analytics WHERE price_sek <= ${price} ${brandCondition} ORDER BY price_sek DESC LIMIT 10;`;
    explanation = `This query filters listings ${brandName ? `of make ${brandName} ` : ''}under ${price.toLocaleString()} SEK, sorted from highest to lowest price.`;
  } else if (query.includes('year') || query.includes('model year')) {
    sql = "SELECT model_year, COUNT(*) as volume, ROUND(AVG(price_sek)) as avg_price_sek, ROUND(AVG(mileage_km)) as avg_mileage_km FROM scraped.listings_analytics GROUP BY model_year ORDER BY model_year DESC LIMIT 10;";
    explanation = "This query groups motorcycle listings by manufacture year to show volume distribution, average price, and average mileage trends.";
  } else {
    const brands = ['bmw', 'yamaha', 'honda', 'harley', 'ktm', 'kawasaki', 'suzuki', 'ducati', 'triumph', 'vespa'];
    let foundBrand = '';
    for (const b of brands) {
      if (query.includes(b)) {
        foundBrand = b;
        break;
      }
    }
    
    if (foundBrand) {
      sql = `SELECT brand, model, COUNT(*) as volume, ROUND(AVG(price_sek)) as avg_price_sek, ROUND(AVG(mileage_km)) as avg_mileage_km FROM scraped.listings_analytics WHERE LOWER(brand) = '${foundBrand}' GROUP BY brand, model ORDER BY volume DESC LIMIT 10;`;
      explanation = `This query shows classified counts and pricing telemetry grouped by model for ${foundBrand.toUpperCase()}.`;
    } else {
      sql = "SELECT brand, COUNT(*) as listings, ROUND(AVG(price_sek)) as avg_price_sek FROM scraped.listings_analytics GROUP BY brand ORDER BY listings DESC LIMIT 8;";
      explanation = "This query returns the top 8 motorcycle brands in Sweden by listing volume, along with average prices in SEK.";
    }
  }

  return { sql, explanation };
}

export const AiTelemetryCopilot: React.FC = () => {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'copilot',
      text: "Välkommen! I am your AI Telemetry Copilot. Ask me questions about Blocket vehicle listings, prices, regions, or mileage, and I will translate them into DuckDB SQL statements and execute them locally inside your browser."
    }
  ]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSubmit = async (textToSend: string) => {
    if (!textToSend.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: Math.random().toString(36).substring(2, 9),
      sender: 'user',
      text: textToSend
    };

    setMessages((prev) => [...prev, userMsg]);
    setQuery('');
    setLoading(true);

    // AI translation to SQL
    const { sql, explanation } = translateNlToSql(textToSend);

    try {
      // Execute translated SQL against DuckDB
      const rows = await runSQLQuery(sql);
      
      const copilotMsg: ChatMessage = {
        id: Math.random().toString(36).substring(2, 9),
        sender: 'copilot',
        text: `I've successfully parsed your request and executed the resulting query against your local DuckDB database.`,
        sql,
        explanation,
        data: rows
      };
      setMessages((prev) => [...prev, copilotMsg]);
    } catch (err: any) {
      const copilotMsg: ChatMessage = {
        id: Math.random().toString(36).substring(2, 9),
        sender: 'copilot',
        text: `I encountered an error trying to execute the SQL translation against DuckDB.`,
        sql,
        explanation,
        error: err?.message || String(err)
      };
      setMessages((prev) => [...prev, copilotMsg]);
    } finally {
      setLoading(false);
    }
  };

  const formatCellValue = (val: any, colName: string) => {
    if (val === null || val === undefined) return '-';
    if (typeof val === 'number') {
      if (colName.includes('price') || colName.includes('sek')) {
        return `${Math.round(val).toLocaleString()} SEK`;
      }
      if (colName.includes('mileage') || colName.includes('km')) {
        return `${Math.round(val).toLocaleString()} km`;
      }
      return val.toLocaleString();
    }
    return String(val);
  };

  return (
    <div className="bg-[#0b1021]/80 border border-indigo-950/70 rounded-2xl shadow-2xl flex flex-col h-[500px] overflow-hidden">
      
      {/* Header */}
      <div className="px-4 py-3 bg-[#0d1630] border-b border-indigo-950 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 rounded-lg">
            <Icons.Sparkles className="w-4 h-4 animate-pulse" />
          </div>
          <div>
            <h3 className="text-xs font-bold font-sans uppercase tracking-wider text-indigo-300">
              AI Telemetry Copilot
            </h3>
            <span className="text-[9px] text-slate-500 font-mono">Natural Language SQL Console (DuckDB-WASM)</span>
          </div>
        </div>
        <span className="text-[9px] bg-emerald-950/50 border border-emerald-900/40 text-emerald-400 font-mono font-bold px-2 py-0.5 rounded flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" /> Online
        </span>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-[#050914]/40">
        {messages.map((m) => (
          <div key={m.id} className={`flex gap-3 items-start ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            
            {m.sender === 'copilot' && (
              <div className="p-2 bg-indigo-950/40 border border-indigo-900/30 rounded-lg text-indigo-400 shrink-0">
                <Icons.Bot className="w-4 h-4" />
              </div>
            )}

            <div className={`max-w-[85%] space-y-2.5 ${m.sender === 'user' ? 'order-1' : 'order-2'}`}>
              <div className={`p-3 rounded-2xl text-xs font-sans leading-relaxed ${
                m.sender === 'user' 
                  ? 'bg-indigo-600 text-slate-950 font-bold rounded-tr-none shadow-md shadow-indigo-900/10'
                  : 'bg-[#0f172a]/70 border border-slate-900 text-slate-300 rounded-tl-none'
              }`}>
                {m.text}
              </div>

              {/* Translated SQL and Explanation block */}
              {m.sql && (
                <div className="border border-slate-850 rounded-xl overflow-hidden bg-slate-950/80 font-mono text-[9px] text-left animate-fade-in shadow-xl">
                  <div className="bg-slate-900/60 border-b border-slate-850 px-3 py-1.5 text-[8px] uppercase tracking-wider text-slate-500 flex justify-between items-center">
                    <span>Generated SQL Blueprint</span>
                    <Icons.Code className="w-3 h-3 text-indigo-400" />
                  </div>
                  <div className="p-2.5 text-emerald-400 whitespace-pre-wrap leading-normal select-text bg-[#03060c]">
                    {m.sql}
                  </div>
                  {m.explanation && (
                    <div className="p-2.5 border-t border-slate-900 text-[10px] font-sans leading-normal text-slate-400 bg-slate-950/50">
                      <strong>AI Explanation:</strong> {m.explanation}
                    </div>
                  )}
                </div>
              )}

              {/* Data rows grid */}
              {m.data && m.data.length > 0 && (() => {
                const cols = Object.keys(m.data[0] || {});
                return (
                  <div className="border border-slate-850 rounded-xl overflow-hidden shadow-xl animate-fade-in">
                    <div className="overflow-x-auto max-h-[180px] custom-scrollbar">
                      <table className="w-full text-[9px] font-mono text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-900/80 border-b border-slate-800 text-slate-400">
                            {cols.map((col) => (
                              <th key={col} className="px-2.5 py-1.5 font-bold uppercase tracking-wider">
                                {col.replace(/_/g, ' ')}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900/40 bg-[#070b14]/50">
                          {m.data.map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-850/20">
                              {cols.map((col) => (
                                <td key={col} className="px-2.5 py-1.5 text-slate-300">
                                  {formatCellValue(row[col], col)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div className="bg-slate-900/40 border-t border-slate-850 px-3 py-1 text-[8px] font-mono text-slate-500 flex justify-between">
                      <span>Rows Count: {m.data?.length}</span>
                      <span>Result set cached locally</span>
                    </div>
                  </div>
                );
              })()}

              {/* Error messages */}
              {m.error && (
                <div className="p-3 bg-red-950/20 border border-red-900/30 rounded-xl text-[10px] font-mono text-red-400 flex items-start gap-1.5">
                  <Icons.AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block uppercase tracking-wider text-[8px] text-red-500 mb-0.5">Execution Fault</span>
                    {m.error}
                  </div>
                </div>
              )}
            </div>

          </div>
        ))}

        {loading && (
          <div className="flex gap-3 items-start animate-pulse">
            <div className="p-2 bg-indigo-950/40 border border-indigo-900/30 rounded-lg text-indigo-400 shrink-0">
              <Icons.Bot className="w-4 h-4" />
            </div>
            <div className="space-y-1.5 max-w-[80%]">
              <div className="p-3 bg-[#0f172a]/75 border border-slate-900 text-slate-400 rounded-2xl rounded-tl-none text-xs flex items-center gap-2">
                <Icons.Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                <span>Translating natural language to SQL parameters...</span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips */}
      {messages.length === 1 && (
        <div className="px-4 py-2 border-t border-indigo-950 bg-[#060a16] space-y-1.5">
          <span className="text-[8px] font-mono text-slate-500 uppercase tracking-widest block font-bold">Suggestions</span>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => handleSubmit(s)}
                className="text-[9px] font-mono font-medium bg-[#0f172a] hover:bg-indigo-950/50 border border-slate-850 hover:border-indigo-900/40 text-slate-400 hover:text-indigo-300 px-2 py-1 rounded-lg transition-colors cursor-pointer"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input bar */}
      <div className="p-3 border-t border-indigo-950 bg-[#070b16]/90">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit(query);
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            className="flex-1 bg-[#050914] border border-slate-800 hover:border-slate-750 focus:border-indigo-500 focus:outline-none rounded-xl px-3 py-2 text-xs font-sans text-slate-200 placeholder-slate-500 w-full transition-all"
            placeholder="Ask AI Copilot to run telemetry analyses (e.g. BMW under 50k km)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className={`p-2 rounded-xl transition-all cursor-pointer ${
              query.trim() && !loading
                ? 'bg-indigo-600 hover:bg-indigo-500 text-slate-950 font-bold'
                : 'bg-slate-900/60 border border-slate-850 text-slate-600'
            }`}
          >
            <Icons.Send className="w-4 h-4" />
          </button>
        </form>
      </div>

    </div>
  );
};
