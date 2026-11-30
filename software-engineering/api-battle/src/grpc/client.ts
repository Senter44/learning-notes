// ─────────────────────────────────────────────────────────────────────────────
// gRPC Client Demo  →  run with: npm run grpc-client
//
// Shows the two RPC patterns side-by-side:
//  1. Unary call  — one request → one response (like HTTP GET)
//  2. Server-streaming — one request → stream of responses (like SSE)
// ─────────────────────────────────────────────────────────────────────────────
import * as grpc        from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import path             from 'path';

const PROTO_PATH = path.join(__dirname, 'blog.proto');
const packageDef = protoLoader.loadSync(PROTO_PATH, { keepCase: true, longs: String, enums: String, defaults: true, oneofs: true });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const proto = grpc.loadPackageDefinition(packageDef) as any;

// Create a channel to the server (insecure for demo)
const client = new proto.blog.BlogService(
  'localhost:3012',
  grpc.credentials.createInsecure()
);

// ── Helper: promisify unary calls ─────────────────────────────────────────────
function call<Req, Res>(method: string, request: Req): Promise<Res> {
  return new Promise((resolve, reject) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (client as any)[method](request, (err: grpc.ServiceError | null, response: Res) => {
      if (err) reject(err);
      else resolve(response);
    });
  });
}

async function main() {
  console.log('\n══════════════════════════════════════════');
  console.log('  gRPC Client Demo');
  console.log('══════════════════════════════════════════\n');

  // ── 1. Unary: GetPost ──────────────────────────────────────────────────────
  console.log('1️⃣  Unary RPC: GetPost(id=1)');
  console.log('   One request → one response (identical to REST semantics)\n');
  const post = await call<{ id: number }, Record<string, unknown>>('getPost', { id: 1 });
  console.log('   Response:', JSON.stringify(post, null, 2));

  // ── 2. Server-streaming: ListPosts ────────────────────────────────────────
  console.log('\n2️⃣  Server-Streaming RPC: ListPosts()');
  console.log('   One request → STREAM of responses (posts arrive one-by-one)\n');

  await new Promise<void>((resolve, reject) => {
    let count = 0;
    const stream = client.listPosts({});

    stream.on('data', (post: Record<string, unknown>) => {
      count++;
      console.log(`   📦 Received post #${count}: "${post.title}" (author: ${post.author_name})`);
    });

    stream.on('end', () => {
      console.log(`\n   ✅ Stream ended — received ${count} posts total`);
      resolve();
    });

    stream.on('error', (err: Error) => {
      console.error('   ❌ Stream error:', err.message);
      reject(err);
    });
  });

  // ── 3. Unary: CreatePost ───────────────────────────────────────────────────
  console.log('\n3️⃣  Unary RPC: CreatePost()');
  const newPost = await call<Record<string, unknown>, Record<string, unknown>>('createPost', {
    title:   'My gRPC-Created Post',
    body:    'This post was created via a typed gRPC call, not REST or GraphQL.',
    user_id: 1,
  });
  console.log('   Created:', JSON.stringify(newPost, null, 2));

  // ── 4. Unary: DeletePost ───────────────────────────────────────────────────
  console.log('\n4️⃣  Unary RPC: DeletePost()');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const del = await call<{ id: unknown }, any>('deletePost', { id: (newPost as any).id });
  console.log('   Result:', del);

  console.log('\n══════════════════════════════════════════');
  console.log('  Note on wire format:');
  console.log('  The data above is JavaScript objects — but what actually');
  console.log('  traveled over the wire was binary Protocol Buffer encoding.');
  console.log('  For {"title":"REST vs GraphQL…"} in JSON: ~45 bytes');
  console.log('  Same data as protobuf binary:             ~15-20 bytes');
  console.log('══════════════════════════════════════════\n');

  process.exit(0);
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
