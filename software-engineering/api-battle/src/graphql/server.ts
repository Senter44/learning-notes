// ─────────────────────────────────────────────────────────────────────────────
// GraphQL API  →  http://localhost:3011/graphql
// Apollo Sandbox (playground) →  http://localhost:3011/graphql  (open in browser)
//
// Key demo: try these two queries side by side and compare the response sizes:
//
// OVER-FETCH equivalent (like REST):
//   query { posts { id title body createdAt updatedAt author { id name email bio } } }
//
// Precise fetch (only what you need):
//   query { posts { title author { name } } }
// ─────────────────────────────────────────────────────────────────────────────
import { ApolloServer }                               from '@apollo/server';
import { expressMiddleware }                          from '@apollo/server/express4';
import { ApolloServerPluginDrainHttpServer }          from '@apollo/server/plugin/drainHttpServer';
import { ApolloServerPluginLandingPageLocalDefault }  from '@apollo/server/plugin/landingPage/default';
import express                                        from 'express';
import http                                           from 'http';
import cors                                           from 'cors';
import { typeDefs }                                   from './schema';
import { resolvers, createContext }                   from './resolvers';

const PORT = 3011;

export async function startGraphQLServer() {
  const app        = express();
  const httpServer = http.createServer(app);

  const server = new ApolloServer({
    typeDefs,
    resolvers,
    plugins: [
      // Graceful shutdown — drains in-flight requests before closing
      ApolloServerPluginDrainHttpServer({ httpServer }),
      // Apollo Sandbox playground (replaces the old GraphQL Playground)
      ApolloServerPluginLandingPageLocalDefault({ embed: true }),
    ],
    // Show detailed errors in development
    includeStacktraceInErrorResponses: true,
  });

  await server.start();

  app.use(
    '/graphql',
    cors<cors.CorsRequest>(),
    express.json(),
    expressMiddleware(server, {
      // Fresh DataLoader instances per request — critical for batching to work correctly
      context: async () => createContext(),
    }),
  );

  app.get('/health', (_req, res) =>
    res.json({ ok: true, api: 'GraphQL', port: PORT, playground: `http://localhost:${PORT}/graphql` })
  );

  await new Promise<void>((resolve) => httpServer.listen(PORT, resolve));
  console.log(`  [GraphQL] http://localhost:${PORT}/graphql  (Apollo Sandbox available in browser)`);
}
