// ─────────────────────────────────────────────────────────────────────────────
// SOAP Server  →  http://localhost:3014/soap
// WSDL:          http://localhost:3014/soap?wsdl
//
// SOAP = Simple Object Access Protocol
// Every request and response is an XML envelope — see the client.ts demo
// to witness the verbosity firsthand.
//
// Why enterprises use it:
//  • WS-Security: message-level signing/encryption (not just transport-level TLS)
//  • WS-AtomicTransaction: ACID across multiple services
//  • Machine-readable WSDL contract — similar to OpenAPI or .proto, but XML
//  • Proven in banking, healthcare, government for 20+ years
// ─────────────────────────────────────────────────────────────────────────────
import express from 'express';
import fs      from 'fs';
import path    from 'path';
// soap uses CommonJS exports — must use * as or require() to get listen/createClient
import * as soap from 'soap';
import db        from '../shared/db';
import type { Post, User } from '../shared/types';

const PORT     = 3014;
const WSDL_PATH = path.join(__dirname, 'blog.wsdl');

// ── Service implementation — must match the structure in blog.wsdl exactly ────
// Structure: { ServiceName: { PortName: { OperationName: handler } } }
const service = {
  BlogService: {
    BlogPort: {
      // ── GetPost ──────────────────────────────────────────────────────────
      GetPost: (args: { id: number }) => {
        const post = db.prepare(`
          SELECT p.*, u.name AS authorName
          FROM   posts p JOIN users u ON u.id = p.user_id
          WHERE  p.id = ?
        `).get(args.id) as (Post & { authorName: string }) | undefined;

        if (!post) throw new Error(`Post ${args.id} not found`);

        return {
          post: {
            id:         post.id,
            title:      post.title,
            body:       post.body,
            userId:     post.user_id,
            authorName: post.authorName,
            createdAt:  post.created_at,
            updatedAt:  post.updated_at,
          },
        };
      },

      // ── GetAllPosts ───────────────────────────────────────────────────────
      GetAllPosts: () => {
        const posts = db.prepare(`
          SELECT p.*, u.name AS authorName
          FROM   posts p JOIN users u ON u.id = p.user_id
          ORDER  BY p.id
        `).all() as (Post & { authorName: string })[];

        return {
          posts: {
            post: posts.map((p) => ({
              id:         p.id,
              title:      p.title,
              body:       p.body,
              userId:     p.user_id,
              authorName: p.authorName,
              createdAt:  p.created_at,
              updatedAt:  p.updated_at,
            })),
          },
          count: posts.length,
        };
      },

      // ── CreatePost ────────────────────────────────────────────────────────
      CreatePost: (args: { title: string; body: string; userId: number }) => {
        if (!args.title || !args.body || !args.userId) {
          throw new Error('title, body, and userId are required');
        }
        const result = db.prepare('INSERT INTO posts (title, body, user_id) VALUES (?, ?, ?)')
          .run(args.title, args.body, args.userId);

        const post = db.prepare(`
          SELECT p.*, u.name AS authorName
          FROM   posts p JOIN users u ON u.id = p.user_id
          WHERE  p.id = ?
        `).get(result.lastInsertRowid) as (Post & { authorName: string });

        return {
          post: {
            id:         post.id,
            title:      post.title,
            body:       post.body,
            userId:     post.user_id,
            authorName: post.authorName,
            createdAt:  post.created_at,
            updatedAt:  post.updated_at,
          },
        };
      },

      // ── DeletePost ────────────────────────────────────────────────────────
      DeletePost: (args: { id: number }) => {
        const result = db.prepare('DELETE FROM posts WHERE id = ?').run(args.id);
        return {
          success: result.changes > 0,
          message: result.changes > 0
            ? `Post ${args.id} deleted successfully`
            : `Post ${args.id} not found`,
        };
      },

      // ── GetUser ───────────────────────────────────────────────────────────
      GetUser: (args: { id: number }) => {
        const user = db.prepare('SELECT * FROM users WHERE id = ?').get(args.id) as User | undefined;
        if (!user) throw new Error(`User ${args.id} not found`);
        return {
          user: {
            id:        user.id,
            name:      user.name,
            email:     user.email,
            bio:       user.bio ?? '',
            createdAt: user.created_at,
          },
        };
      },
    },
  },
};

// ── Bootstrap ─────────────────────────────────────────────────────────────────

export function startSoapServer(): Promise<void> {
  return new Promise((resolve, reject) => {
    const app    = express();
    const wsdl   = fs.readFileSync(WSDL_PATH, 'utf8');

    // CORS so the readme.html live arena can POST envelopes and show the raw XML
    app.use((req, res, next) => {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'content-type,soapaction');
      if (req.method === 'OPTIONS') { res.status(204).end(); return; }
      next();
    });

    app.get('/health', (_req, res) =>
      res.json({ ok: true, api: 'SOAP', port: PORT, wsdl: `http://localhost:${PORT}/soap?wsdl` })
    );

    // soap.listen() attaches SOAP middleware to the Express app
    // The WSDL is served at /soap?wsdl automatically
    soap.listen(app, '/soap', service, wsdl, () => {
      console.log(`  [SOAP]    http://localhost:${PORT}/soap  (WSDL: ?wsdl — run: npm run soap-client)`);
    });

    app.listen(PORT, () => resolve());
  });
}
