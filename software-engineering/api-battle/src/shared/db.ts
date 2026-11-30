// ─────────────────────────────────────────────────────────────────────────────
// Shared SQLite database — all 5 API servers read/write the same file
// Using better-sqlite3 (synchronous, great for demos)
// ─────────────────────────────────────────────────────────────────────────────
import Database from 'better-sqlite3';
import path     from 'path';

// One file on disk so every server process shares the same data
const DB_PATH = path.join(__dirname, '../../data/blog.db');

// Ensure the data directory exists
import fs from 'fs';
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(DB_PATH);

// ── Enable WAL mode for concurrent read access across processes ───────────────
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ── Schema ────────────────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT    NOT NULL,
    email      TEXT    NOT NULL UNIQUE,
    bio        TEXT,
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS posts (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT    NOT NULL,
    body       TEXT    NOT NULL,
    user_id    INTEGER NOT NULL REFERENCES users(id),
    created_at TEXT    NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT    NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS comments (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id    INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    user_id    INTEGER NOT NULL REFERENCES users(id),
    body       TEXT    NOT NULL,
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
  );
`);

// ── Seed data (idempotent — only inserts if tables are empty) ─────────────────
const userCount = (db.prepare('SELECT COUNT(*) as n FROM users').get() as { n: number }).n;

if (userCount === 0) {
  console.log('  [db] Seeding initial data…');

  const insertUser = db.prepare(
    'INSERT INTO users (name, email, bio) VALUES (?, ?, ?)'
  );
  const insertPost = db.prepare(
    'INSERT INTO posts (title, body, user_id) VALUES (?, ?, ?)'
  );
  const insertComment = db.prepare(
    'INSERT INTO comments (post_id, user_id, body) VALUES (?, ?, ?)'
  );

  // Users
  const alice = insertUser.run('Alice Liddell',  'alice@example.com', 'Curious explorer, occasional rabbit-hole diver.');
  const bob   = insertUser.run('Bob Builder',    'bob@example.com',   'Can we fix it? Yes we can.');
  const carol = insertUser.run('Carol Danvers',  'carol@example.com', 'Higher. Further. Faster.');

  // Posts
  const p1 = insertPost.run(
    'REST vs GraphQL: A Pragmatic Guide',
    'REST has served us well for two decades. Predictable URLs, HTTP verbs, and stateless design made it the default choice for web APIs. But as frontends grew more complex, "fetch what you get" started to hurt. GraphQL flipped the model: clients declare exactly what they need, and the server delivers precisely that — no more, no less. The tradeoff? Complexity shifts to the client query layer.',
    alice.lastInsertRowid
  );
  const p2 = insertPost.run(
    'Why gRPC is Eating the Microservices World',
    'Protocol Buffers give you strongly typed contracts between services. Binary encoding means payloads are 3-10x smaller than equivalent JSON. HTTP/2 multiplexing enables bidirectional streaming. If you control both endpoints and performance matters, gRPC is hard to beat. The cost: no browser support without a proxy layer, and the tooling learning curve.',
    bob.lastInsertRowid
  );
  const p3 = insertPost.run(
    'tRPC: The End of API Schemas?',
    'What if your server types were automatically your client types — no code generation, no OpenAPI spec, no GraphQL SDL? tRPC makes this real for full-stack TypeScript projects. Change a procedure\'s return type and your editor immediately shows errors in the client code. The catch: both sides must be TypeScript, and it doesn\'t work across team/language boundaries.',
    alice.lastInsertRowid
  );
  const p4 = insertPost.run(
    'SOAP is Not Dead: The Enterprise Perspective',
    'SOAP gets mocked in modern circles, but it\'s kept the financial and healthcare sectors running for 20 years. WS-Security provides message-level encryption and signing. ACID transactions span multiple services. The WSDL contract is machine-readable and verifiable. When "the money must move exactly once, guaranteed" — SOAP\'s verbosity starts to look like reliability.',
    carol.lastInsertRowid
  );
  const p5 = insertPost.run(
    'HTTP/2, HTTP/3 and the Future of APIs',
    'The transport layer matters more than we admit. HTTP/1.1\'s head-of-line blocking is why we invented connection pools and domain sharding. HTTP/2 multiplexing dissolved that problem. HTTP/3 over QUIC eliminates it entirely, even on packet-lossy mobile networks. gRPC already runs on HTTP/2. The question is: when does the rest of the API ecosystem catch up?',
    bob.lastInsertRowid
  );

  // Comments
  insertComment.run(p1.lastInsertRowid, bob.lastInsertRowid,   'Great breakdown! I always forget that GraphQL still needs caching strategies on the server side.');
  insertComment.run(p1.lastInsertRowid, carol.lastInsertRowid, 'The N+1 problem is what bit us in production. DataLoader saved us.');
  insertComment.run(p2.lastInsertRowid, alice.lastInsertRowid, 'Worth noting: grpc-web fills the browser gap, though it still needs a proxy.');
  insertComment.run(p2.lastInsertRowid, carol.lastInsertRowid, 'The Envoy proxy setup was painful. But once running, the perf gains were real.');
  insertComment.run(p3.lastInsertRowid, bob.lastInsertRowid,   'Used tRPC for 6 months on a solo project. The DX is unreal. Type errors in the client the moment I changed the router.');
  insertComment.run(p4.lastInsertRowid, alice.lastInsertRowid, 'My bank\'s online portal still uses SOAP under the hood. Explains the... character of the responses.');
  insertComment.run(p5.lastInsertRowid, carol.lastInsertRowid, 'QUIC is genuinely exciting. Loss recovery without head-of-line blocking is a big deal for mobile.');

  console.log('  [db] Seeded 3 users, 5 posts, 7 comments.');
}

export default db;
