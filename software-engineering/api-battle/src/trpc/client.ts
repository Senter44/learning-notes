// ─────────────────────────────────────────────────────────────────────────────
// tRPC Client Demo  →  run with: npm run trpc-client
//
// The key demo: this client has FULL TYPE SAFETY with no code generation.
// How? It imports the TYPE (not the implementation) of AppRouter from the server.
//
// Try this to see type safety in action:
//   1. Open src/trpc/router.ts
//   2. Change the `getAll` query to return only { id, title } (remove author_name)
//   3. Come back here — TypeScript will immediately show an error on line 38
//      because `post.author_name` no longer exists in the type
// ─────────────────────────────────────────────────────────────────────────────
import { createTRPCProxyClient, httpBatchLink } from '@trpc/client';
// Import only the TYPE — zero runtime dependency on server code
import type { AppRouter } from './router';

const client = createTRPCProxyClient<AppRouter>({
  links: [
    httpBatchLink({
      url: 'http://localhost:3013',
      // Node 18+ has global fetch; if older Node use: fetch: require('node-fetch')
      fetch: (url, options) => globalThis.fetch(url as string, options as RequestInit),
    }),
  ],
});

async function main() {
  console.log('\n══════════════════════════════════════════');
  console.log('  tRPC Client Demo');
  console.log('══════════════════════════════════════════\n');

  // ── 1. query: getAll posts ─────────────────────────────────────────────────
  console.log('1️⃣  post.getAll.query()');
  console.log('   Hover over `posts` in your editor — you get full TypeScript types!\n');
  const posts = await client.post.getAll.query();
  posts.forEach((p) =>
    // TypeScript KNOWS p has .title, .author_name, .id — autocomplete works!
    console.log(`   📝 "${p.title}" by ${p.author_name}`)
  );

  // ── 2. query: getById ─────────────────────────────────────────────────────
  console.log('\n2️⃣  post.getById.query({ id: 1 })');
  const post = await client.post.getById.query({ id: 1 });
  console.log(`   Post: "${post.title}" (id: ${post.id})`);

  // ── 3. mutation: create ───────────────────────────────────────────────────
  console.log('\n3️⃣  post.create.mutate() — with Zod validation');
  console.log('   Try mutate({ title: "Hi" }) ← Zod will reject (min 3 chars still ok,');
  console.log('   but body must be min 10 chars)\n');
  const newPost = await client.post.create.mutate({
    title:  'Created via tRPC',
    body:   'This post was created from the tRPC client. Notice: no fetch() calls, no JSON.stringify, no error handling boilerplate.',
    userId: 2,
  });
  console.log(`   Created post id=${newPost.id}: "${newPost.title}"`);

  // ── 4. mutation: delete ───────────────────────────────────────────────────
  console.log('\n4️⃣  post.delete.mutate()');
  const result = await client.post.delete.mutate({ id: newPost.id });
  console.log('   Deleted:', result);

  // ── 5. comments ───────────────────────────────────────────────────────────
  console.log('\n5️⃣  comment.getForPost.query({ postId: 1 })');
  const comments = await client.comment.getForPost.query({ postId: 1 });
  comments.forEach((c) => console.log(`   💬 ${c.author_name}: "${c.body.slice(0, 60)}…"`));

  // ── Type safety demo ──────────────────────────────────────────────────────
  console.log('\n══════════════════════════════════════════');
  console.log('  Type Safety Demo:');
  console.log('  Try calling client.post.nonExistent.query()');
  console.log('  → TypeScript error: "nonExistent does not exist on type..."');
  console.log('  No runtime check needed — the error is caught at COMPILE TIME');
  console.log('══════════════════════════════════════════\n');

  process.exit(0);
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
