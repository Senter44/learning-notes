// ─────────────────────────────────────────────────────────────────────────────
// API Battle Arena — main entry point
//
// Starts all 5 API servers + the comparison dashboard concurrently.
//
//   REST      → http://localhost:3010
//   GraphQL   → http://localhost:3011/graphql
//   gRPC      → localhost:3012  (binary; use: npm run grpc-client)
//   tRPC      → http://localhost:3013
//   SOAP      → http://localhost:3014/soap
//   Dashboard → http://localhost:3015  ← start here!
// ─────────────────────────────────────────────────────────────────────────────

import net from 'net';

// Polyfill globalThis.fetch for Node < 18 (ts-node may run on older versions)
if (typeof globalThis.fetch === 'undefined') {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  (globalThis as Record<string, unknown>).fetch = require('node-fetch');
}

const PORTS = { REST: 3010, GraphQL: 3011, gRPC: 3012, tRPC: 3013, SOAP: 3014, Dashboard: 3015 };

// Check a port is free before trying to bind — gives a clear error instead of a crash
function checkPort(port: number, name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tester = net.createServer();
    tester.once('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'EADDRINUSE') {
        reject(new Error(
          `Port ${port} (${name}) is already in use.\n\n` +
          `  Fix: run this PowerShell command to free it:\n` +
          `  Stop-Process -Id (Get-NetTCPConnection -LocalPort ${port} -State Listen).OwningProcess -Force\n\n` +
          `  Or kill all api-battle ports at once:\n` +
          `  3010,3011,3012,3013,3014,3015 | %{ $p=(Get-NetTCPConnection -LocalPort $_ -State Listen -EA SilentlyContinue).OwningProcess; if($p){Stop-Process -Id $p -Force} }`
        ));
      } else {
        reject(err);
      }
    });
    tester.once('listening', () => tester.close(() => resolve()));
    tester.listen(port);
  });
}

async function main() {
  console.log('\n  ╔═══════════════════════════════════════╗');
  console.log('  ║      🥊 API Battle Arena               ║');
  console.log('  ╚═══════════════════════════════════════╝\n');
  console.log('  Starting all 5 API servers…\n');
  console.log('  Checking ports are free…');

  // Pre-flight: verify all ports are available before starting anything
  // This gives a clear message instead of a cryptic EADDRINUSE mid-startup
  await Promise.all(
    Object.entries(PORTS).map(([name, port]) => checkPort(port, name))
  );
  console.log('  All ports free ✓\n');

  // 1. REST (synchronous Express listen — no await needed)
  require('./rest/server');

  // 2. GraphQL (Apollo Server v4 requires async start)
  const { startGraphQLServer } = require('./graphql/server');
  await startGraphQLServer();

  // 3. gRPC (bindAsync needs a Promise wrapper)
  const { startGrpcServer } = require('./grpc/server');
  await startGrpcServer();

  // 4. tRPC (synchronous)
  const { startTrpcServer } = require('./trpc/server');
  startTrpcServer();

  // 5. SOAP (Express listen in a Promise)
  const { startSoapServer } = require('./soap/server');
  await startSoapServer();

  // 6. Dashboard
  const { startDashboard } = require('./dashboard/server');
  startDashboard();

  console.log('\n  ─────────────────────────────────────────');
  console.log('  🎯 Open the dashboard:  http://localhost:3015');
  console.log('  📚 Apollo Playground:   http://localhost:3011/graphql');
  console.log('  🔍 SOAP WSDL:           http://localhost:3014/soap?wsdl');
  console.log('  ─────────────────────────────────────────');
  console.log('\n  Client demos:');
  console.log('    npm run grpc-client  ← see streaming + binary proto');
  console.log('    npm run soap-client  ← see raw XML envelopes');
  console.log('    npm run trpc-client  ← see end-to-end type safety\n');
}

main().catch((err) => {
  console.error('\n  ❌ Startup failed:', err.message);
  console.error(err.stack);
  process.exit(1);
});
