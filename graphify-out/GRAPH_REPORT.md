# Graph Report - pos-cashier-system  (2026-12-19)

## Corpus Check
- 4 files · ~1,138 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 3 file(s) not represented in the graph (top: .example 1, (none) 1, .css 1)

## Summary
- 31 nodes · 51 edges · 6 communities (4 shown, 2 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 1 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- package.json
- server.mjs
- el
- load
- app.js
- AGENTS.md

## God Nodes (most connected - your core abstractions)
1. `load()` - 11 edges
2. `render()` - 8 edges
3. `el()` - 7 edges
4. `showReceipt()` - 6 edges
5. `api()` - 5 edges
6. `view()` - 5 edges
7. `notice()` - 4 edges
8. `money()` - 4 edges
9. `button()` - 3 edges
10. `row()` - 3 edges

## Surprising Connections (you probably didn't know these)
- `load()` --calls--> `api()`  [EXTRACTED]
  public/app.js → public/app.js  _Bridges community 2 → community 3_
- `load()` --calls--> `storage()`  [EXTRACTED]
  public/app.js → public/app.js  _Bridges community 3 → community 4_

## Import Cycles
- None detected.

## Communities (6 total, 2 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.20
Nodes (9): engines, node, name, private, scripts, dev, start, type (+1 more)

### Community 1 - "server.mjs"
Cohesion: 0.33
Nodes (3): files, merchant, routes

### Community 2 - "el"
Cohesion: 0.70
Nodes (5): api(), el(), notice(), showReceipt(), view()

### Community 3 - "load"
Cohesion: 0.70
Nodes (5): button(), load(), money(), render(), row()

## Knowledge Gaps
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `api()` connect `el` to `server.mjs`, `load`, `app.js`?**
  _High betweenness centrality (0.166) - this node is a cross-community bridge._
- **Why does `load()` connect `load` to `el`, `app.js`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._