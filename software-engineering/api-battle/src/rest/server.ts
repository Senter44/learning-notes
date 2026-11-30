// ─────────────────────────────────────────────────────────────────────────────
// REST API  →  http://localhost:3010
//
// Classic CRUD over HTTP. Notice:
//  • Multiple round-trips needed to get a post + its author + its comments
//  • Over-fetching: /posts returns ALL fields even if you only want "title"
//  • Under-fetching: /posts doesn't include author, forcing a second request
//
// This is the "over-fetching / under-fetching" problem GraphQL solves.
// ─────────────────────────────────────────────────────────────────────────────
import express    from 'express';
import cors       from 'cors';
import db         from '../shared/db';
import type { User, Post, Comment } from '../shared/types';

const app  = express();
const PORT = 3010;

app.use(cors());
app.use(express.json());

// ── GET /users ────────────────────────────────────────────────────────────────
// Returns ALL fields on every user — even if the client only wants "name".
// This is OVER-FETCHING.
app.get('/users', (_req, res) => {
  const users = db.prepare('SELECT * FROM users ORDER BY id').all() as User[];
  res.json({ data: users, count: users.length });
});

// ── GET /users/:id ────────────────────────────────────────────────────────────
app.get('/users/:id', (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id) as User | undefined;
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ data: user });
});

// ── GET /posts ────────────────────────────────────────────────────────────────
// UNDER-FETCHING demo: this returns posts WITHOUT author info.
// The client must follow up with GET /users/:id for each post — N+1 problem!
app.get('/posts', (_req, res) => {
  const posts = db.prepare('SELECT * FROM posts ORDER BY id').all() as Post[];
  res.json({ data: posts, count: posts.length });
});

// ── GET /posts?include=author,comments ────────────────────────────────────────
// One way REST tries to handle it: ?include query params.
// But now the server always joins everything, even if you only asked for author.
app.get('/posts/full', (_req, res) => {
  const posts = db.prepare(`
    SELECT p.*,
           u.name  AS author_name,
           u.email AS author_email,
           u.bio   AS author_bio
    FROM   posts p
    JOIN   users u ON u.id = p.user_id
    ORDER  BY p.id
  `).all() as (Post & { author_name: string; author_email: string; author_bio: string })[];

  const result = posts.map((p) => ({
    id:         p.id,
    title:      p.title,
    body:       p.body,
    created_at: p.created_at,
    updated_at: p.updated_at,
    // Nested author object — had to manually reshape the flat SQL row
    author: {
      id:    p.user_id,
      name:  p.author_name,
      email: p.author_email,
      bio:   p.author_bio,
    },
  }));

  res.json({ data: result, count: result.length });
});

// ── GET /posts/:id ────────────────────────────────────────────────────────────
app.get('/posts/:id', (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id) as Post | undefined;
  if (!post) return res.status(404).json({ error: 'Post not found' });
  res.json({ data: post });
});

// ── GET /posts/:id/comments ───────────────────────────────────────────────────
// Separate endpoint needed just to get comments — another round-trip
app.get('/posts/:id/comments', (req, res) => {
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  const comments = db.prepare(`
    SELECT c.*, u.name AS author_name, u.email AS author_email
    FROM   comments c
    JOIN   users    u ON u.id = c.user_id
    WHERE  c.post_id = ?
    ORDER  BY c.id
  `).all(req.params.id) as (Comment & { author_name: string; author_email: string })[];
  res.json({ data: comments, count: comments.length });
});

// ── POST /posts ───────────────────────────────────────────────────────────────
app.post('/posts', (req, res) => {
  const { title, body, userId } = req.body;
  if (!title || !body || !userId)
    return res.status(400).json({ error: 'title, body, and userId are required' });

  const user = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
  if (!user) return res.status(400).json({ error: 'User not found' });

  const result = db.prepare(
    'INSERT INTO posts (title, body, user_id) VALUES (?, ?, ?)'
  ).run(title, body, userId);

  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(result.lastInsertRowid) as Post;
  // 201 Created with Location header — REST convention
  res.status(201)
     .header('Location', `/posts/${post.id}`)
     .json({ data: post });
});

// ── PATCH /posts/:id ──────────────────────────────────────────────────────────
app.patch('/posts/:id', (req, res) => {
  const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id) as Post | undefined;
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const title = req.body.title ?? post.title;
  const body  = req.body.body  ?? post.body;

  db.prepare(`
    UPDATE posts SET title = ?, body = ?, updated_at = datetime('now') WHERE id = ?
  `).run(title, body, req.params.id);

  const updated = db.prepare('SELECT * FROM posts WHERE id = ?').get(req.params.id) as Post;
  res.json({ data: updated });
});

// ── DELETE /posts/:id ─────────────────────────────────────────────────────────
app.delete('/posts/:id', (req, res) => {
  const post = db.prepare('SELECT id FROM posts WHERE id = ?').get(req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });

  db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
  // 204 No Content — REST convention for successful DELETE
  res.status(204).send();
});

// ── POST /comments ────────────────────────────────────────────────────────────
app.post('/comments', (req, res) => {
  const { postId, userId, body } = req.body;
  if (!postId || !userId || !body)
    return res.status(400).json({ error: 'postId, userId, and body are required' });

  const result  = db.prepare(
    'INSERT INTO comments (post_id, user_id, body) VALUES (?, ?, ?)'
  ).run(postId, userId, body);

  const comment = db.prepare('SELECT * FROM comments WHERE id = ?').get(result.lastInsertRowid) as Comment;
  res.status(201).json({ data: comment });
});

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ ok: true, api: 'REST', port: PORT }));

app.listen(PORT, () =>
  console.log(`  [REST]    http://localhost:${PORT}  (try GET /posts/full for over-fetch demo)`)
);
