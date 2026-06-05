import * as duckdb from '@duckdb/duckdb-wasm';
import duckdb_wasm from '@duckdb/duckdb-wasm/dist/duckdb-mvp.wasm?url';
import mvp_worker from '@duckdb/duckdb-wasm/dist/duckdb-browser-mvp.worker.js?url';
import duckdb_eh_wasm from '@duckdb/duckdb-wasm/dist/duckdb-eh.wasm?url';
import eh_worker from '@duckdb/duckdb-wasm/dist/duckdb-browser-eh.worker.js?url';

const MANUAL_BUNDLES: duckdb.DuckDBBundles = {
  mvp: {
    mainModule: duckdb_wasm,
    mainWorker: mvp_worker,
  },
  eh: {
    mainModule: duckdb_eh_wasm,
    mainWorker: eh_worker,
  },
};

let connectionInstance: duckdb.AsyncDuckDBConnection | null = null;
let isInitializing = false;
let initPromise: Promise<duckdb.AsyncDuckDBConnection> | null = null;
let initError: string | null = null;

export async function getDuckDBConnection(): Promise<duckdb.AsyncDuckDBConnection> {
  if (connectionInstance) {
    return connectionInstance;
  }

  if (isInitializing && initPromise) {
    return initPromise;
  }

  isInitializing = true;
  initPromise = (async () => {
    try {
      console.log('📡 [DuckDB] Initializing DuckDB-WASM...');
      // Select the best bundle (EH vs MVP)
      const bundle = await duckdb.selectBundle(MANUAL_BUNDLES);
      
      const worker = new Worker(bundle.mainWorker!);
      const logger = new duckdb.ConsoleLogger();
      const db = new duckdb.AsyncDuckDB(logger, worker);
      await db.instantiate(bundle.mainModule, bundle.pthreadWorker);

      // Register our local DuckDB database file from public folder
      console.log('📡 [DuckDB] Registering database file: /scraped_listings.duckdb');
      await db.registerFileURL(
        'scraped_listings.duckdb',
        '/scraped_listings.duckdb',
        duckdb.DuckDBDataProtocol.HTTP,
        false
      );

      const conn = await db.connect();
      
      // Attach the registered file as a database
      console.log('📡 [DuckDB] Attaching database as "scraped"');
      await conn.query("ATTACH 'scraped_listings.duckdb' AS scraped (READ_ONLY);");
      
      // Verification query
      const testRes = await conn.query("SELECT COUNT(*) as count FROM scraped.listings_analytics");
      console.log('📡 [DuckDB] Loaded listings count:', testRes.toArray().map(r => r.toJSON()));

      connectionInstance = conn;
      isInitializing = false;
      return conn;
    } catch (err: any) {
      isInitializing = false;
      initError = err?.message || String(err);
      console.error('❌ [DuckDB] Failed to initialize DuckDB:', err);
      throw err;
    }
  })();

  return initPromise;
}

export function getDuckDBError(): string | null {
  return initError;
}

export async function runSQLQuery(sql: string): Promise<any[]> {
  try {
    const conn = await getDuckDBConnection();
    const result = await conn.query(sql);
    return result.toArray().map((row) => row.toJSON());
  } catch (err: any) {
    console.error(`❌ [DuckDB] Query error: "${sql}"`, err);
    throw err;
  }
}
