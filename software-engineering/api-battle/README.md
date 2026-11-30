# 🥊 API Battle Arena

The same Blog app (users, posts, comments) implemented 5 different ways — REST, GraphQL, gRPC, tRPC, and SOAP — all sharing one SQLite database. Open the dashboard and run the benchmark to *feel* the differences.

---

## Quick Start

```bash
cd api-battle
npm install
npm start
```

Then open **http://localhost:3015** — the comparison dashboard.

Windows users can instead double-click `START.cmd` (runs `npm install` on first use when `node_modules` is missing, then boots all 6 servers) and `STOP.cmd` to stop processes listening on ports 3010-3015.

---

## What's Running

| API | Port | URL | Notes |
|-----|------|-----|-------|
| REST | 3010 | http://localhost:3010 | Standard CRUD |
| GraphQL | 3011 | http://localhost:3011/graphql | Apollo Sandbox in browser |
| gRPC | 3012 | `localhost:3012` | Binary; no browser — use client script |
| tRPC | 3013 | http://localhost:3013 | JSON over HTTP |
| SOAP | 3014 | http://localhost:3014/soap | XML; WSDL at `?wsdl` |
| Dashboard | **3015** | **http://localhost:3015** | ← start here |

---

## Client Demo Scripts

```bash
npm run grpc-client   # see server-streaming + binary proto wire format
npm run soap-client   # see raw XML envelopes and their size vs JSON
npm run trpc-client   # see end-to-end TypeScript type safety in action
```

---

## The Same Query, 5 Ways

**Goal:** Get all posts with the author's name

### 1. REST — over-fetching
```bash
curl http://localhost:3010/posts/full
```
Returns ALL fields on every post and author — even if you only wanted the title. That's **over-fetching**.

### 2. GraphQL — ask for exactly what you need
```bash
curl -X POST http://localhost:3011/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ posts { title author { name } } }"}'
```
Compare the response size. Only `title` and `author.name` are returned — nothing else.

### 3. gRPC — binary streaming
```bash
npm run grpc-client
```
Posts arrive one-by-one over a stream. The wire payload is binary protobuf — ~3-5x smaller than JSON.

### 4. tRPC — typed, no schema file
```bash
npm run trpc-client
```
Same JSON as REST under the hood, but `client.post.getAll.query()` is fully typed — change the server return type and your editor immediately shows a red squiggle in the client.

### 5. SOAP — XML envelope
```bash
npm run soap-client
```
Watch the raw XML request and response print to your terminal. See the byte size. Compare it to the others.

---

## Key Concepts to Notice

### Over-fetching vs Under-fetching (REST)

```
GET /posts          ← under-fetching: no author, need second request
GET /posts/full     ← over-fetching: always returns EVERY field
```

GraphQL solves this by letting the client declare exactly what it needs.

### N+1 Problem (GraphQL)

Without DataLoader, fetching 5 posts + authors = **6 SQL queries** (1 for posts + 1 per author).

With DataLoader (see `src/graphql/resolvers.ts`): **2 SQL queries** (1 for posts + 1 batched `IN (1,2,3)` for all authors).

### Binary vs Text (gRPC vs REST/SOAP)

| Format | Single post (bytes) |
|--------|---------------------|
| SOAP XML | ~867 bytes |
| REST JSON | ~290 bytes |
| tRPC JSON | ~290 bytes |
| GraphQL JSON (full) | ~200 bytes |
| GraphQL JSON (precise) | ~60 bytes |
| gRPC protobuf | ~80-100 bytes |

### End-to-End Types (tRPC)

1. Open `src/trpc/router.ts`
2. Change `getAll` to return `posts.map(p => ({ id: p.id, title: p.title }))` (remove `author_name`)
3. Open `src/trpc/client.ts` — TypeScript immediately highlights `post.author_name` as an error
4. No codegen, no schema sync, no runtime surprise — it's just TypeScript

### SOAP: Why the Verbosity?

```xml
<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Body>
    <tns:GetPostRequest>
      <id>1</id>
    </tns:GetPostRequest>
  </soap:Body>
</soap:Envelope>
```

That XML overhead enables WS-Security (sign/encrypt individual messages), WS-AtomicTransaction (ACID across services), and strict machine-readable contracts (WSDL). Enterprise systems accept the cost for the guarantees.

---

## How Each API Handles Key Concerns

| Concern | REST | GraphQL | gRPC | tRPC | SOAP |
|---------|------|---------|------|------|------|
| **Typing** | Optional (OpenAPI) | SDL → codegen | .proto → codegen | Native TypeScript | WSDL → codegen |
| **Versioning** | URL (`/v2/`) | Add fields (avoid breaking) | Field numbers (backward compat) | Refactor TypeScript | New WSDL |
| **Errors** | HTTP status codes | `errors[]` array | gRPC status codes | `TRPCError` with code | SOAP Fault XML |
| **Real-time** | SSE / WebSocket (separate) | Subscriptions | Native bidirectional streaming | Subscriptions | Not supported |
| **Caching** | HTTP cache (ETags, etc.) | Persisted queries | Custom | Custom | No HTTP caching |

---

## Project Structure

```
src/
├── main.ts              ← starts all 6 servers
├── shared/
│   ├── db.ts           ← SQLite setup + seeding (shared by all)
│   └── types.ts        ← TypeScript interfaces
├── rest/server.ts      ← Express CRUD API
├── graphql/
│   ├── schema.ts       ← SDL type definitions
│   ├── resolvers.ts    ← with DataLoader (N+1 fix)
│   └── server.ts       ← Apollo Server 4
├── grpc/
│   ├── blog.proto      ← THE contract (Protobuf schema)
│   ├── server.ts       ← unary + streaming handlers
│   └── client.ts       ← demo client script
├── trpc/
│   ├── router.ts       ← procedures + Zod validation
│   ├── server.ts
│   └── client.ts       ← demo client (shows type safety)
├── soap/
│   ├── blog.wsdl       ← THE contract (XML schema)
│   ├── server.ts       ← SOAP service implementation
│   └── client.ts       ← demo client (shows raw XML)
└── dashboard/
    ├── server.ts       ← benchmark endpoint
    ├── index.html      ← comparison UI
    └── style.css
```
