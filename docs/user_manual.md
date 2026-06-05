# Semantic Core V4: User Manual & Operator Guide

Welcome to the **Semantic Core V4 (Ontology Data Architect Studio)**. This guide provides detailed instructions on how to navigate, model, inspect, and analyze data using this advanced ontology-driven application.

---

## 🧭 1. Workspace Layout Overview

The interface is divided into three distinct operational workspaces selectable from the top navbar:

```
[ Top Navbar: Workspace Selection (Schema Space | Instance Universe | Dashboard Telemetry) ]
┌──────────────────────────┬─────────────────────────────────────┬──────────────────────────┐
│ Left Sidebar             │ Center Canvas Panel                 │ Right Inspector Sidebar  │
│ - Model Tree / hierarchy │ - Interactive SVG Graph Canvas      │ - Entity / Property Form │
│ - AI Architect Chat      │ - Navigation controls (zoom/pan)    │ - Action workflows       │
│ - Database query builder │ - Network toggles (Entity/Attribute)│ - DuckDB SQL Telemetry   │
└──────────────────────────┴─────────────────────────────────────┴──────────────────────────┘
```

---

## 🗂️ 2. Core Concepts

### A. Object Entity Types
Represent real-world concepts or records (e.g., `marketplace`, `motorcycle`, `sweden_geography`). Each entity type has:
- A unique system identifier.
- Properties (attributes) with specific data types (`string`, `number`, `boolean`, `date`).
- Primary keys for uniqueness.

### B. Link Relationships
Describe how entity types relate to one another (e.g., `motorcycle_located_in_geography`). Relationships have defined cardinality (`one-to-many`, `many-to-one`, etc.) mapping source attributes to target nodes.

### C. Attribute Network
A specialized mode that lets you drill down past entities to view **column-level mapping connections** (e.g., how municipality fields in listing records connect to regional boundaries). This represents the semantic join layer of your database.

#### Schema Relational Layout (Entity-Relationship Mappings)

```mermaid
erDiagram
    MARKETPLACE ||--o{ LISTING_CATEGORY : has_category
    LISTING_CATEGORY ||--o{ MOTORCYCLE : has_listings
    MOTORCYCLE }o--|| SWEDEN_GEOGRAPHY : located_in

    MARKETPLACE {
        string id PK "Platform identifier"
        string name "Marketplace name"
        string url "Base URL"
    }
    LISTING_CATEGORY {
        string id PK "Category identifier"
        string name "Category name"
        string categoryCode "Slug/code"
    }
    MOTORCYCLE {
        string id PK "Unique listing identifier"
        string brand "Make/Brand"
        string model "Model"
        number price_sek "Price in SEK"
        number mileage_km "Mileage in km"
        string location FK " Sweden Municipality"
        string kommun FK " Sweden Kommun"
        string region FK " Sweden Region"
    }
    SWEDEN_GEOGRAPHY {
        string location PK "Locality name"
        string kommun "Sweden Municipality"
        string region "Sweden Region"
        string country "Country"
    }
```

---

## 🚀 3. Step-by-Step Instructions

### Step 1: Select a Blueprint Template
At the top-right of the header, choose from the pre-loaded templates or start from scratch:
- **Blocket Marketplace**: Swedish classifieds representing vehicle categories, motorcycle listings, and geographic hierarchies. (Connected to the local 23MB DuckDB database file).
- **Lattice Tactical Defense**: Telemetry tracker representing assets, patrol paths, and threat targets.
- **Enterprise Foundry ERP**: ERP supply chain representing purchase orders, products, and suppliers.
- **Custom Blank Canvas**: An empty space to model custom ontologies from scratch.

---

### Step 2: Navigate the SVG Graph Canvas
The graph canvas allows you to manipulate and view your structural nodes in real time:
- **Pan**: Left-click and drag on the canvas background.
- **Zoom**: Scroll your mouse wheel up/down (zooms towards the cursor position).
- **Reposition Nodes**: Left-click and drag any node circle to reposition it.
- **Recenter**: Click the refresh icon in the bottom-left floating controls to reset zoom and pan.
- **Inspect**: Click on any node or link to load its metadata in the Right Inspector Sidebar.

---

### Step 3: Explore the Attribute Network & Run Queries (Blocket Data)
To analyze dimensional data:
1. Make sure the **Blocket Marketplace** template is loaded.
2. Select **Schema Space** on the top navbar.
3. Click the **Attribute Network** toggle button in the top-right corner of the canvas.
4. Observe the satellite property circles floating around each main entity node.
5. Click on a property circle (e.g., `brand` or `region` under `motorcycle` or `sweden_geography`).
6. The right sidebar will transition to **Dimension Telemetry**:
   - Read the generated SQL query compiled automatically for that column.
   - Wait 1-2 seconds for the client-side **DuckDB-WASM** Web Worker to finish aggregating database values.
   - Browse the resulting tabular grid displaying the aggregated listings count, average price (SEK), and mileage statistics.

> [!TIP]
> Use name-matched mapping lines (represented by dotted purple lines) to see how properties flow between tables. Clicking on them shows how joins are established dynamically.

---

### Step 4: Add & Edit Custom Entities
To expand an active blueprint schema:
1. Select **Schema Space** and click **Model Tree** in the left sidebar.
2. In the right sidebar, click **Add Object Type**.
3. Choose an ID, label, description, and icon (e.g., `Airplane`, `MapPin`).
4. Declare properties by defining their name, type, and whether they are required.
5. Click **Register Object Type**.
6. Switch to **Add Link Type** to define foreign relationships between your new entity and existing ones.

---

### Step 5: Query the Instance Universe
To query actual records:
1. Select **Instance Universe** from the top navbar.
2. Switch to the left sidebar's **Structured Query** tab.
3. Select a target entity type and add filtering conditions (e.g. `price_sek > 70000`).
4. Click **Execute Semantic Query**.
5. Matching records will light up in green on the graph canvas and populate the results layout.

---

### Step 6: Telemetry Analytics Dashboard
Select **Dashboard Telemetry** to review overall health and aggregate analysis:
- View overall listing counts and average SEK/kilometer figures.
- Check top make/brands volume and Sweden regional distribution bar charts compiled live from the DuckDB file.
- Inspect the **Tactical Audit Log Bus** console at the bottom of the dashboard to view a chronological transaction log of actions, queries, and system events.

---

## 🛠️ 4. Keyboard & Canvas Controls

| Action | Control | Description |
| :--- | :--- | :--- |
| **Pan Canvas** | `Drag` background | Moves the viewport center |
| **Zoom** | `Scroll Wheel` | Zooms into or out of cursor focal point |
| **Move Node** | `Drag` node | Relocates node coordinates on the canvas |
| **Select Node** | `Click` node | Focuses item, loading metadata into right panel |
| **Clear Focus** | `Click` background / `Deselect (X)` | Resets panels and selection rings |
| **Recenter** | `Click` refresh button | Resets viewport translation coordinates |

---

## 💾 5. Technical Stack Details

> [!NOTE]
> - **Query Engine**: Powered by client-side WebAssembly (@duckdb/duckdb-wasm) running inside an isolated browser Web Worker.
> - **Database**: Loaded from `public/scraped_listings.duckdb` (read-only file protocol).
> - **State Management**: Managed via a unified Zustand hook layer supporting transaction rollbacks.

#### Relational Query Telemetry Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor User as Operator (UI Panel)
    participant Canvas as Interactive Canvas / Store
    participant Inspector as Sidebar Inspector
    participant DuckDB as DuckDB-WASM Client
    database DB as scraped_listings.duckdb (HTTP)

    User->>Canvas: Toggle Attribute Mode & Click Property
    Canvas->>Canvas: Update Zustand Store selectedAttribute
    Canvas->>Inspector: React to selectedAttribute Change
    Inspector->>Inspector: Generate Dynamic SQL Query
    Inspector->>DuckDB: Execute runSQLQuery(sql)
    Note over DuckDB,DB: First run loads WASM worker & registers HTTP file URL
    DuckDB->>DB: Range request (Fetch database chunks)
    DB-->>DuckDB: Binary payload chunks
    DuckDB-->>Inspector: JSON result rowsets
    Inspector->>User: Render Interactive Grid & Charts
```
