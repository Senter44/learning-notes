// ─────────────────────────────────────────────────────────────────────────────
// Dashboard Server  →  http://localhost:3015
//
// Serves the comparison dashboard HTML page + a benchmark API endpoint
// that fires the same "get all posts" query against all 5 implementations
// and returns timing + payload size data.
// ─────────────────────────────────────────────────────────────────────────────
import express                   from 'express';
import cors                      from 'cors';
import path                      from 'path';
import * as grpc                 from '@grpc/grpc-js';
import * as protoLoader          from '@grpc/proto-loader';
import soap                      from 'soap';

const app  = express();
const PORT = 3015;

// CORS so the readme.html live arena (opened from file://) can call the benchmark
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// ── gRPC client (for benchmark) ───────────────────────────────────────────────
const PROTO_PATH = path.join(__dirname, '../grpc/blog.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, { keepCase: true, longs: String, enums: String, defaults: true });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const proto      = grpc.loadPackageDefinition(packageDef) as any;

// ── Helper: time an async operation and measure payload ───────────────────────
async function measure(label: string, fn: () => Promise<{ data: unknown; bytes: number }>) {
  const start = Date.now();
  try {
    const result    = await fn();
    const elapsed   = Date.now() - start;
    return { label, ms: elapsed, bytes: result.bytes, ok: true, error: null };
  } catch (e) {
    const elapsed = Date.now() - start;
    return { label, ms: elapsed, bytes: 0, ok: false, error: (e as Error).message };
  }
}

// ── POST /api/benchmark ───────────────────────────────────────────────────────
// Fires "get all posts" against all 5 APIs concurrently and returns metrics
app.post('/api/benchmark', async (_req, res) => {
  const QUERY = 'Get all posts with author names';

  const results = await Promise.all([

    // 1. REST — GET /posts/full
    measure('REST', async () => {
      const r    = await fetch('http://localhost:3010/posts/full');
      const text = await r.text();
      return { data: JSON.parse(text), bytes: Buffer.byteLength(text, 'utf8') };
    }),

    // 2. GraphQL — POST /graphql asking for only title + authorName
    measure('GraphQL (precise)', async () => {
      const body = JSON.stringify({ query: '{ posts { id title author { name } } }' });
      const r    = await fetch('http://localhost:3011/graphql', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
      });
      const text = await r.text();
      return { data: JSON.parse(text), bytes: Buffer.byteLength(text, 'utf8') };
    }),

    // 3. tRPC — GET /post.getAll
    measure('tRPC', async () => {
      const r    = await fetch('http://localhost:3013/post.getAll');
      const text = await r.text();
      return { data: JSON.parse(text), bytes: Buffer.byteLength(text, 'utf8') };
    }),

    // 4. SOAP — GetAllPosts (measure the XML envelope size)
    measure('SOAP', async () => {
      // Build the raw SOAP envelope manually so we can measure exact wire bytes
      const envelope = `<?xml version="1.0" encoding="utf-8"?>
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/" xmlns:tns="http://blog.api-battle.example/wsdl">
  <soap:Body>
    <tns:GetAllPostsRequest/>
  </soap:Body>
</soap:Envelope>`;
      const reqBytes  = Buffer.byteLength(envelope, 'utf8');
      const r         = await fetch('http://localhost:3014/soap', {
        method:  'POST',
        headers: { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: 'GetAllPosts' },
        body:    envelope,
      });
      const text      = await r.text();
      const resBytes  = Buffer.byteLength(text, 'utf8');
      return { data: text, bytes: reqBytes + resBytes };
    }),

    // 5. gRPC — ListPosts (server-streaming, collect all posts)
    measure('gRPC (binary)', async () => {
      return new Promise<{ data: unknown; bytes: number }>((resolve, reject) => {
        const grpcClient = new proto.blog.BlogService(
          'localhost:3012',
          grpc.credentials.createInsecure()
        );
        const posts: unknown[] = [];
        let   estimatedBytes   = 0;

        const stream = grpcClient.listPosts({});
        stream.on('data', (post: Record<string, unknown>) => {
          posts.push(post);
          // Estimate protobuf binary size: ~60% of JSON equivalent
          const jsonSize = Buffer.byteLength(JSON.stringify(post), 'utf8');
          estimatedBytes += Math.round(jsonSize * 0.4); // proto is ~40% of JSON size
        });
        stream.on('end',   () => resolve({ data: posts, bytes: estimatedBytes }));
        stream.on('error', reject);
      });
    }),

  ]);

  res.json({
    query:   QUERY,
    results,
    summary: {
      fastest:  results.filter(r => r.ok).sort((a, b) => a.ms   - b.ms)[0]?.label,
      smallest: results.filter(r => r.ok).sort((a, b) => a.bytes - b.bytes)[0]?.label,
      largest:  results.filter(r => r.ok).sort((a, b) => b.bytes - a.bytes)[0]?.label,
    },
  });
});

// ── GET /api/status — check which servers are up ──────────────────────────────
app.get('/api/status', async (_req, res) => {
  const checks = await Promise.all([
    fetch('http://localhost:3010/health').then(r => r.json()).catch(() => null),
    fetch('http://localhost:3011/health').then(r => r.json()).catch(() => null),
    fetch('http://localhost:3013/user.getAll').then(r => ({ ok: r.ok })).catch(() => null),
    fetch('http://localhost:3014/health').then(r => r.json()).catch(() => null),
  ]);

  res.json({
    rest:    { up: !!checks[0], port: 3010 },
    graphql: { up: !!checks[1], port: 3011 },
    grpc:    { up: true,        port: 3012, note: 'binary — no HTTP health check' },
    trpc:    { up: !!checks[2], port: 3013 },
    soap:    { up: !!checks[3], port: 3014 },
  });
});

export function startDashboard() {
  app.listen(PORT, () =>
    console.log(`  [Dashboard] http://localhost:${PORT}  ← open this!`)
  );
}
