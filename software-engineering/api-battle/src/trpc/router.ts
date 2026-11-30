// ─────────────────────────────────────────────────────────────────────────────
// tRPC Router — all procedures defined here, types inferred automatically
//
// tRPC's magic: AppRouter type is exported and imported by the client.
// The client gets full TypeScript types with ZERO code generation.
// Change a return type here → TypeScript error in the client immediately.
// ─────────────────────────────────────────────────────────────────────────────
import { initTRPC, TRPCError } from '@trpc/server';
import { z }                   from 'zod';
import db                      from '../shared/db';
import type { User, Post, Comment } from '../shared/types';

// Initialise tRPC — one instance per app
const t = initTRPC.create();

// Shorthand helpers
const router    = t.router;
const procedure = t.procedure;

// ── Sub-routers ───────────────────────────────────────────────────────────────

const postRouter = router({
  // query = GET-like operation (read-only)
  getAll: procedure.query(() => {
    return db.prepare(`
      SELECT p.*, u.name AS author_name, u.email AS author_email
      FROM   posts p JOIN users u ON u.id = p.user_id
      ORDER  BY p.id
    `).all() as (Post & { author_name: string; author_email: string })[];
  }),

  // Input validation with Zod — schema is just TypeScript, no separate file
  getById: procedure
    .input(z.object({ id: z.number().int().positive() }))
    .query(({ input }) => {
      const post = db.prepare(`
        SELECT p.*, u.name AS author_name, u.email AS author_email
        FROM   posts p JOIN users u ON u.id = p.user_id
        WHERE  p.id = ?
      `).get(input.id) as (Post & { author_name: string; author_email: string }) | undefined;

      if (!post) throw new TRPCError({ code: 'NOT_FOUND', message: `Post ${input.id} not found` });
      return post;
    }),

  // mutation = POST/PUT/DELETE-like operation (write)
  create: procedure
    .input(z.object({
      title:  z.string().min(3).max(200),
      body:   z.string().min(10),
      userId: z.number().int().positive(),
    }))
    .mutation(({ input }) => {
      const user = db.prepare('SELECT id FROM users WHERE id = ?').get(input.userId);
      if (!user) throw new TRPCError({ code: 'BAD_REQUEST', message: 'User not found' });

      const result = db.prepare('INSERT INTO posts (title, body, user_id) VALUES (?, ?, ?)')
        .run(input.title, input.body, input.userId);
      return db.prepare('SELECT * FROM posts WHERE id = ?').get(result.lastInsertRowid) as Post;
    }),

  update: procedure
    .input(z.object({
      id:    z.number().int().positive(),
      title: z.string().min(3).max(200).optional(),
      body:  z.string().min(10).optional(),
    }))
    .mutation(({ input }) => {
      const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(input.id) as Post | undefined;
      if (!existing) throw new TRPCError({ code: 'NOT_FOUND', message: `Post ${input.id} not found` });

      db.prepare(`UPDATE posts SET title = ?, body = ?, updated_at = datetime('now') WHERE id = ?`)
        .run(input.title ?? existing.title, input.body ?? existing.body, input.id);
      return db.prepare('SELECT * FROM posts WHERE id = ?').get(input.id) as Post;
    }),

  delete: procedure
    .input(z.object({ id: z.number().int().positive() }))
    .mutation(({ input }) => {
      const result = db.prepare('DELETE FROM posts WHERE id = ?').run(input.id);
      if (result.changes === 0) throw new TRPCError({ code: 'NOT_FOUND', message: `Post ${input.id} not found` });
      return { deleted: true, id: input.id };
    }),
});

const userRouter = router({
  getAll: procedure.query(() =>
    db.prepare('SELECT * FROM users ORDER BY id').all() as User[]
  ),

  getById: procedure
    .input(z.object({ id: z.number().int().positive() }))
    .query(({ input }) => {
      const user = db.prepare('SELECT * FROM users WHERE id = ?').get(input.id) as User | undefined;
      if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: `User ${input.id} not found` });
      return user;
    }),
});

const commentRouter = router({
  getForPost: procedure
    .input(z.object({ postId: z.number().int().positive() }))
    .query(({ input }) =>
      db.prepare(`
        SELECT c.*, u.name AS author_name
        FROM   comments c JOIN users u ON u.id = c.user_id
        WHERE  c.post_id = ?
        ORDER  BY c.id
      `).all(input.postId) as (Comment & { author_name: string })[]
    ),

  create: procedure
    .input(z.object({
      postId: z.number().int().positive(),
      userId: z.number().int().positive(),
      body:   z.string().min(1),
    }))
    .mutation(({ input }) => {
      const result = db.prepare('INSERT INTO comments (post_id, user_id, body) VALUES (?, ?, ?)')
        .run(input.postId, input.userId, input.body);
      return db.prepare('SELECT * FROM comments WHERE id = ?').get(result.lastInsertRowid) as Comment;
    }),
});

// ── Root router ───────────────────────────────────────────────────────────────
export const appRouter = router({
  post:    postRouter,
  user:    userRouter,
  comment: commentRouter,
});

// ── Export the router TYPE (this is all the client needs) ─────────────────────
// No code generation. No JSON schema. No .proto file.
// Just: import type { AppRouter } from './router'
export type AppRouter = typeof appRouter;
