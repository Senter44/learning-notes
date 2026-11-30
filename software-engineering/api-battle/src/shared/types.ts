// ─────────────────────────────────────────────────────────────────────────────
// Shared TypeScript types used by every API implementation
// ─────────────────────────────────────────────────────────────────────────────

export interface User {
  id:         number;
  name:       string;
  email:      string;
  bio:        string | null;
  created_at: string;
}

export interface Post {
  id:         number;
  title:      string;
  body:       string;
  user_id:    number;
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id:         number;
  post_id:    number;
  user_id:    number;
  body:       string;
  created_at: string;
}

// ── "Enriched" shapes returned to callers ─────────────────────────────────────
export interface PostWithAuthor extends Post {
  author: User;
}

export interface PostFull extends PostWithAuthor {
  comments: CommentWithAuthor[];
}

export interface CommentWithAuthor extends Comment {
  author: User;
}
