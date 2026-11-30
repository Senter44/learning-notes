// ─────────────────────────────────────────────────────────────────────────────
// tRPC Server  →  http://localhost:3013
//
// Under the hood: plain HTTP + JSON, but the TypeScript types flow from
// server to client automatically via the AppRouter type import.
// ─────────────────────────────────────────────────────────────────────────────
import { createHTTPServer } from '@trpc/server/adapters/standalone';
import { appRouter }        from './router';

const PORT = 3013;

export function startTrpcServer() {
  const server = createHTTPServer({
    router: appRouter,
    // CORS for the dashboard page (different origin in production)
    createContext: () => ({}),
    middleware(req, res, next) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'content-type,trpc-batch-mode');
      if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }
      next();
    },
  });

  server.listen(PORT, () =>
    console.log(`  [tRPC]    http://localhost:${PORT}  (run: npm run trpc-client)`)
  );
}
