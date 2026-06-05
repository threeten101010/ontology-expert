# 🌐 Technical Stack Recommendation: Network-Driven Ontology Visualizer & Data Table

This document outlines the suggested technical stack, architectural patterns, and implementation strategy for building an interactive network visualization layer for the **Ontology Expert** project. 

The goal is to allow users to visually navigate the relationships (edges) between ontology nodes (attributes/objects) and have their selection immediately filter and drive data table analysis.

---

## 🏗️ Interactive Navigation Architecture

To keep the application highly responsive, we recommend a **reactive client-side state loop** using a global store to sync the Graph Canvas selection with the Data Table query state.

```mermaid
flowchart TD
    subgraph UI ["Frontend View Layer"]
        canvas["🎨 Graph Canvas (React Flow / Force Graph)"]
        table["📊 Tabular Data Grid (TanStack Table)"]
    end

    subgraph State ["State Management"]
        store["🧠 Global Zustand Store\n(activeNodeId, queryFilters, selectionPath)"]
    end

    subgraph Data ["Local / Remote Data Engines"]
        duck["🦆 Query Engine (DuckDB-WASM or FastAPI/DuckDB)"]
    end

    %% Interaction Loops
    canvas -- "1. Click Node / Edge" --> store
    store -- "2. Sync activeNodeId & Update Filters" --> table
    table -- "3. Dispatch SQL Query" --> duck
    duck -- "4. Return Rowset" --> table
    
    %% Bidirectional sync
    table -- "Highlight selected row entity" --> store
    store -- "Focus / Pulse Node" --> canvas
```

---

## 🛠️ Recommended Technical Stack

| Layer | Recommended Library | Alternatives | Key Rationale |
| :--- | :--- | :--- | :--- |
| **Graph Visualization** | **React Flow** (xyflow) | **React Force Graph** (2D/3D Canvas) | React Flow allows rendering **custom HTML/React components as nodes**. This is ideal for showing attribute metadata, data types, and check status directly inside the graph nodes, rather than simple canvas circles. |
| **Tabular Data Grid** | **TanStack Table** (v8) | **AG Grid** (Enterprise) | TanStack Table is a "headless" library (provides logic, pagination, and sorting without styling). This gives us 100% control over design aesthetics (enabling premium dark modes, glassmorphism, and seamless custom layouts) with zero performance bloat. |
| **State Synchronization** | **Zustand** | **Redux Toolkit** / **React Context** | Extremely lightweight and fast state-sharing library. It allows components to selectively subscribe to specific state slices (e.g. `activeNodeId`), preventing unnecessary re-renders in the large data table when panning the graph canvas. |
| **Data Query Engine** | **DuckDB-WASM** (Client-side) | **FastAPI + DuckDB** (Server-side) | Runs the DuckDB query engine **directly in the client's browser** via WebAssembly. It can query local parquet/CSV files or SQLite databases instantly, enabling lightning-fast client-side analytics without server roundtrips. |

---

## 🎨 Visualization Libraries Deep-Dive

### Option A: React Flow (Highly Recommended for Schema/Attribute Editing)
* **Best for**: Structured, block-based schemas, database diagrams, or pipeline maps.
* **Pros**: You can design nodes using standard React JSX. You can easily insert dropdowns, input fields, checkboxes, or mini sparklines inside each attribute node.
* **Layout**: Uses layouts like `elkjs` or `dagre` to auto-arrange hierarchical layouts.

### Option B: React Force Graph (Best for Organic, Dense Semantic Webs)
* **Best for**: Giant networks of interconnected objects where users want to see clusters, hubs, and relationships.
* **Pros**: Beautiful, smooth force-directed physics. Supports pan, zoom, and node dragging in 2D and 3D out of the box. High performance for 1000+ nodes using HTML5 Canvas.
* **Layout**: Automatically calculated by d3-force physics simulation.

---

## 🚀 Step-by-Step Implementation Roadmap

### Phase 1: Set up the Graph Canvas
1. Install React Flow (`@xyflow/react`) or React Force Graph.
2. Define mock nodes representing standard ontology attributes (e.g., `Brand`, `Model`, `Price`, `Location`, `Kommun`).
3. Connect them with edges representing relationships (e.g., `Location -> belongs_to -> Kommun -> belongs_to -> Region`).

### Phase 2: Create the Global Selection Store
1. Create a Zustand store to hold the active selection:
   ```typescript
   interface OntologyStore {
     selectedAttribute: string | null;
     highlightedPath: string[];
     setSelectedAttribute: (attr: string | null) => void;
   }
   ```
2. Bind the graph node `onClick` event to `setSelectedAttribute`.

### Phase 3: Integrate TanStack Table
1. Define a headless table that displays listings or metadata.
2. Use a React `useMemo` hook to filter table rows whenever `selectedAttribute` changes in the store. For example, selecting the `Kommun` node in the graph filters the table to display rows groupable by municipality.

### Phase 4: Upgrade to DuckDB-WASM
1. Load a SQLite or parquet database into the browser's memory using DuckDB-WASM.
2. Convert selection changes into dynamic SQL queries:
   ```sql
   SELECT region, COUNT(*) as listings, AVG(price_sek) as avg_price 
   FROM listings 
   GROUP BY region;
   ```
3. Pass the resulting JSON rowsets straight into the data table.
