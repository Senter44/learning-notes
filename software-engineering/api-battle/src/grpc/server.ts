// ─────────────────────────────────────────────────────────────────────────────
// gRPC Server  →  localhost:3012  (gRPC protocol, NOT HTTP — no browser access)
//
// Run the demo client: npm run grpc-client
//
// Key concepts shown here:
//  • Strongly typed RPC via .proto schema
//  • Unary vs. Server-Streaming calls
//  • Binary encoding over HTTP/2
// ─────────────────────────────────────────────────────────────────────────────
import * as grpc        from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import path             from 'path';
import db               from '../shared/db';
import type { User, Post, Comment } from '../shared/types';

const PROTO_PATH = path.join(__dirname, 'blog.proto');

// Load and parse the .proto file at runtime
const packageDef = protoLoader.loadSync(PROTO_PATH, {
  keepCase:  true,   // keep snake_case field names from proto
  longs:     String,
  enums:     String,
  defaults:  true,
  oneofs:    true,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const proto = grpc.loadPackageDefinition(packageDef) as any;

// ── gRPC handler implementations ──────────────────────────────────────────────

// Unary: client sends one request, server sends one response
const getPost = (
  call: grpc.ServerUnaryCall<{ id: number }, Post>,
  callback: grpc.sendUnaryData<Post>
) => {
  const post = db.prepare(`
    SELECT p.*, u.name AS author_name
    FROM   posts p JOIN users u ON u.id = p.user_id
    WHERE  p.id = ?
  `).get(call.request.id) as (Post & { author_name: string }) | undefined;

  if (!post) {
    return callback({ code: grpc.status.NOT_FOUND, message: `Post ${call.request.id} not found` });
  }
  callback(null, post);
};

const getUser = (
  call: grpc.ServerUnaryCall<{ id: number }, User>,
  callback: grpc.sendUnaryData<User>
) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(call.request.id) as User | undefined;
  if (!user) {
    return callback({ code: grpc.status.NOT_FOUND, message: `User ${call.request.id} not found` });
  }
  callback(null, user);
};

// Server-streaming: one request, the server writes multiple responses to the stream
// The client receives posts one-by-one as they're written — good for large result sets
const listPosts = (call: grpc.ServerWritableStream<Record<string, never>, Post>) => {
  const posts = db.prepare(`
    SELECT p.*, u.name AS author_name
    FROM   posts p JOIN users u ON u.id = p.user_id
    ORDER  BY p.id
  `).all() as (Post & { author_name: string })[];

  for (const post of posts) {
    // Each write() sends one Post message to the client immediately
    call.write(post);
  }
  // Signal the end of the stream
  call.end();
};

const listUsers = (call: grpc.ServerWritableStream<Record<string, never>, User>) => {
  const users = db.prepare('SELECT * FROM users ORDER BY id').all() as User[];
  for (const user of users) call.write(user);
  call.end();
};

const createPost = (
  call: grpc.ServerUnaryCall<{ title: string; body: string; user_id: number }, Post>,
  callback: grpc.sendUnaryData<Post>
) => {
  const { title, body, user_id } = call.request;
  if (!title || !body || !user_id) {
    return callback({ code: grpc.status.INVALID_ARGUMENT, message: 'title, body, and user_id are required' });
  }
  const result = db.prepare('INSERT INTO posts (title, body, user_id) VALUES (?, ?, ?)').run(title, body, user_id);
  const post   = db.prepare(`
    SELECT p.*, u.name AS author_name
    FROM   posts p JOIN users u ON u.id = p.user_id
    WHERE  p.id = ?
  `).get(result.lastInsertRowid) as Post & { author_name: string };
  callback(null, post);
};

const deletePost = (
  call: grpc.ServerUnaryCall<{ id: number }, { success: boolean; message: string }>,
  callback: grpc.sendUnaryData<{ success: boolean; message: string }>
) => {
  const result = db.prepare('DELETE FROM posts WHERE id = ?').run(call.request.id);
  callback(null, {
    success: result.changes > 0,
    message: result.changes > 0 ? `Post ${call.request.id} deleted` : `Post ${call.request.id} not found`,
  });
};

const createComment = (
  call: grpc.ServerUnaryCall<{ post_id: number; user_id: number; body: string }, Comment>,
  callback: grpc.sendUnaryData<Comment>
) => {
  const { post_id, user_id, body } = call.request;
  const result = db.prepare('INSERT INTO comments (post_id, user_id, body) VALUES (?, ?, ?)').run(post_id, user_id, body);
  const comment = db.prepare(`
    SELECT c.*, u.name AS author_name FROM comments c JOIN users u ON u.id = c.user_id WHERE c.id = ?
  `).get(result.lastInsertRowid) as Comment & { author_name: string };
  callback(null, comment);
};

// ── Bootstrap ─────────────────────────────────────────────────────────────────

export function startGrpcServer() {
  const server = new grpc.Server();

  // Register all handlers — must match the service definition in blog.proto
  server.addService(proto.blog.BlogService.service, {
    getPost,
    getUser,
    listPosts,
    listUsers,
    createPost,
    deletePost,
    createComment,
  });

  return new Promise<void>((resolve, reject) => {
    server.bindAsync(
      `0.0.0.0:3012`,
      grpc.ServerCredentials.createInsecure(),  // TLS in production!
      (err, port) => {
        if (err) return reject(err);
        console.log(`  [gRPC]    localhost:3012  (binary protocol — run: npm run grpc-client)`);
        resolve();
      }
    );
  });
}
