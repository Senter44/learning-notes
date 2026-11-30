// ─────────────────────────────────────────────────────────────────────────────
// GraphQL Resolvers with DataLoader
//
// N+1 Problem demo:
//   Without DataLoader: fetching 5 posts with authors = 1 + 5 = 6 SQL queries
//   With DataLoader:    fetching 5 posts with authors = 1 + 1 = 2 SQL queries
//                       (DataLoader batches the 5 user IDs into one IN query)
// ─────────────────────────────────────────────────────────────────────────────
import DataLoader from 'dataloader';
import db         from '../shared/db';
import type { User, Post, Comment } from '../shared/types';

// ── Context type (created fresh per request) ──────────────────────────────────
export interface GqlContext {
  // Each request gets its own DataLoader instances so the cache is per-request
  userLoader:    DataLoader<number, User | null>;
  postLoader:    DataLoader<number, Post | null>;
}

// ── Create a fresh context for every incoming request ─────────────────────────
export function createContext(): GqlContext {
  return {
    // Batches: instead of SELECT * FROM users WHERE id = 1, then id = 2, then id = 3…
    // DataLoader collects all IDs in the same tick, then issues ONE query:
    //   SELECT * FROM users WHERE id IN (1, 2, 3)
    userLoader: new DataLoader<number, User | null>(async (ids) => {
      const placeholders = ids.map(() => '?').join(',');
      const users = db.prepare(
        `SELECT * FROM users WHERE id IN (${placeholders})`
      ).all(...ids) as User[];
      // IMPORTANT: must return results in the SAME ORDER as the input IDs
      return ids.map((id) => users.find((u) => u.id === id) ?? null);
    }),

    postLoader: new DataLoader<number, Post | null>(async (ids) => {
      const placeholders = ids.map(() => '?').join(',');
      const posts = db.prepare(
        `SELECT * FROM posts WHERE id IN (${placeholders})`
      ).all(...ids) as Post[];
      return ids.map((id) => posts.find((p) => p.id === id) ?? null);
    }),
  };
}

// ── Resolvers ─────────────────────────────────────────────────────────────────
export const resolvers = {
  Query: {
    // Return all posts — resolver only fetches posts, not authors
    // Author is resolved lazily by the Post.author resolver below
    posts: () =>
      db.prepare('SELECT * FROM posts ORDER BY id').all() as Post[],

    post: (_: unknown, { id }: { id: string }) =>
      (db.prepare('SELECT * FROM posts WHERE id = ?').get(id) as Post | undefined) ?? null,

    users: () =>
      db.prepare('SELECT * FROM users ORDER BY id').all() as User[],

    user: (_: unknown, { id }: { id: string }) =>
      (db.prepare('SELECT * FROM users WHERE id = ?').get(id) as User | undefined) ?? null,
  },

  // ── Field resolvers (called only if the client asks for that field) ──────────
  Post: {
    // Resolve author using DataLoader — batched across all posts in the response
    author: (post: Post, _: unknown, ctx: GqlContext) =>
      ctx.userLoader.load(post.user_id),

    // Resolve comments using a per-post query
    // (Could also use a DataLoader here for large result sets)
    comments: (post: Post) =>
      db.prepare('SELECT * FROM comments WHERE post_id = ? ORDER BY id').all(post.id) as Comment[],

    createdAt: (post: Post) => post.created_at,
    updatedAt: (post: Post) => post.updated_at,
  },

  Comment: {
    author: (comment: Comment, _: unknown, ctx: GqlContext) =>
      ctx.userLoader.load(comment.user_id),

    post: (comment: Comment, _: unknown, ctx: GqlContext) =>
      ctx.postLoader.load(comment.post_id),

    createdAt: (comment: Comment) => comment.created_at,
  },

  User: {
    posts: (user: User) =>
      db.prepare('SELECT * FROM posts WHERE user_id = ? ORDER BY id').all(user.id) as Post[],

    createdAt: (user: User) => user.created_at,
  },

  // ── Mutations ─────────────────────────────────────────────────────────────────
  Mutation: {
    createPost: (_: unknown, { input }: { input: { title: string; body: string; userId: string } }) => {
      const result = db.prepare(
        'INSERT INTO posts (title, body, user_id) VALUES (?, ?, ?)'
      ).run(input.title, input.body, input.userId);
      return db.prepare('SELECT * FROM posts WHERE id = ?').get(result.lastInsertRowid) as Post;
    },

    updatePost: (_: unknown, { id, input }: { id: string; input: { title?: string; body?: string } }) => {
      const existing = db.prepare('SELECT * FROM posts WHERE id = ?').get(id) as Post | undefined;
      if (!existing) throw new Error(`Post ${id} not found`);
      db.prepare(`UPDATE posts SET title = ?, body = ?, updated_at = datetime('now') WHERE id = ?`)
        .run(input.title ?? existing.title, input.body ?? existing.body, id);
      return db.prepare('SELECT * FROM posts WHERE id = ?').get(id) as Post;
    },

    deletePost: (_: unknown, { id }: { id: string }) => {
      const result = db.prepare('DELETE FROM posts WHERE id = ?').run(id);
      return result.changes > 0;
    },

    createComment: (_: unknown, { input }: { input: { postId: string; userId: string; body: string } }) => {
      const result = db.prepare(
        'INSERT INTO comments (post_id, user_id, body) VALUES (?, ?, ?)'
      ).run(input.postId, input.userId, input.body);
      return db.prepare('SELECT * FROM comments WHERE id = ?').get(result.lastInsertRowid) as Comment;
    },
  },
};
