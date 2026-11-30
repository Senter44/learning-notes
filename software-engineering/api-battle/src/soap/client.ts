// ─────────────────────────────────────────────────────────────────────────────
// SOAP Client Demo  →  run with: npm run soap-client
//
// This demo lets you SEE the raw XML envelopes that SOAP sends over the wire.
// Compare this to the clean JSON of REST/GraphQL/tRPC.
// ─────────────────────────────────────────────────────────────────────────────
import * as soap from 'soap';

const WSDL_URL = 'http://localhost:3014/soap?wsdl';

async function main() {
  console.log('\n══════════════════════════════════════════');
  console.log('  SOAP Client Demo');
  console.log('══════════════════════════════════════════\n');

  // The client reads the WSDL and auto-generates typed methods from it
  // (Same concept as proto-loader for gRPC, but the schema is XML)
  console.log('📡 Fetching WSDL from', WSDL_URL);
  const client = await soap.createClientAsync(WSDL_URL);

  // ── Enable raw XML logging so we can see the actual envelope ──────────────
  let lastRequest  = '';
  let lastResponse = '';

  client.on('request',        (xml: string) => { lastRequest  = xml; });
  client.on('response',       (xml: string) => { lastResponse = xml; });
  client.on('soapError',      (err: Error)  => { console.error('SOAP error:', err.message); });

  const printExchange = () => {
    console.log('\n  ┌─ RAW XML REQUEST (what travels over HTTP POST) ─────────────────┐');
    // Indent and truncate for readability
    const reqFormatted = lastRequest.replace(/></g, '>\n  ').slice(0, 2000);
    reqFormatted.split('\n').forEach((l) => console.log('  │ ' + l));
    console.log('  └────────────────────────────────────────────────────────────────┘');

    console.log('\n  ┌─ RAW XML RESPONSE ──────────────────────────────────────────────┐');
    const resFormatted = lastResponse.replace(/></g, '>\n  ').slice(0, 2000);
    resFormatted.split('\n').forEach((l) => console.log('  │ ' + l));
    console.log('  └────────────────────────────────────────────────────────────────┘');

    const reqBytes = Buffer.byteLength(lastRequest,  'utf8');
    const resBytes = Buffer.byteLength(lastResponse, 'utf8');
    console.log(`\n  📏 Request size:  ${reqBytes} bytes (XML)`);
    console.log(`  📏 Response size: ${resBytes} bytes (XML)`);
    console.log('  💡 Equivalent JSON would be ~3-5x smaller\n');
  };

  // ── 1. GetPost ─────────────────────────────────────────────────────────────
  console.log('1️⃣  GetPost(id=1)\n');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [getPostResult] = await (client as any).GetPostAsync({ id: 1 });
  console.log('  Parsed response:', JSON.stringify(getPostResult?.post, null, 2));
  printExchange();

  // ── 2. GetAllPosts ─────────────────────────────────────────────────────────
  console.log('\n2️⃣  GetAllPosts()\n');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [allPostsResult] = await (client as any).GetAllPostsAsync({});
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const posts: any[] = allPostsResult?.posts?.post ?? [];
  console.log(`  Received ${allPostsResult?.count ?? 0} posts:`);
  posts.forEach((p: { title: string; authorName: string }) =>
    console.log(`    • "${p.title}" by ${p.authorName}`)
  );
  printExchange();

  // ── 3. CreatePost ──────────────────────────────────────────────────────────
  console.log('\n3️⃣  CreatePost()\n');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [createResult] = await (client as any).CreatePostAsync({
    title:  'SOAP-Created Post',
    body:   'This was created via a SOAP XML envelope. The XML overhead you saw above is what SOAP always costs.',
    userId: 1,
  });
  const created = createResult?.post;
  console.log('  Created:', JSON.stringify(created, null, 2));
  printExchange();

  // ── 4. DeletePost ──────────────────────────────────────────────────────────
  if (created?.id) {
    console.log('\n4️⃣  DeletePost()\n');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [deleteResult] = await (client as any).DeletePostAsync({ id: created.id });
    console.log('  Result:', deleteResult);
    printExchange();
  }

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log('\n══════════════════════════════════════════');
  console.log('  SOAP Takeaways:');
  console.log('  ✅ Machine-readable WSDL contract (like .proto)');
  console.log('  ✅ WS-Security for message-level signing/encryption');
  console.log('  ✅ Strong enterprise support (banking, healthcare)');
  console.log('  ❌ XML verbosity — 3-10x larger payloads than JSON/protobuf');
  console.log('  ❌ No browser support without helper libraries');
  console.log('  ❌ Complex tooling and setup');
  console.log('══════════════════════════════════════════\n');

  process.exit(0);
}

main().catch((err) => {
  if (err.code === 'ECONNREFUSED') {
    console.error('\n❌ Cannot connect. Start the server first: npm start\n');
  } else {
    console.error('Error:', err.message);
  }
  process.exit(1);
});
