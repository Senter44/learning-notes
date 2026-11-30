// ─────────────────────────────────────────────────────────────────────────────
// GraphQL Schema (SDL — Schema Definition Language)
//
// The client queries EXACTLY the fields it wants. Ask for { title } and you
// get only title — not body, not created_at, not user_id.
// ─────────────────────────────────────────────────────────────────────────────

export const typeDefs = `#graphql
  type User {
    id:        ID!
    name:      String!
    email:     String!
    bio:       String
    posts:     [Post!]!
    createdAt: String!
  }

  type Post {
    id:        ID!
    title:     String!
    body:      String!
    author:    User!
    comments:  [Comment!]!
    createdAt: String!
    updatedAt: String!
  }

  type Comment {
    id:        ID!
    body:      String!
    author:    User!
    post:      Post!
    createdAt: String!
  }

  # ── Queries ──────────────────────────────────────────────────────────────────
  type Query {
    # Get all posts — ask for only the fields you need!
    posts: [Post!]!

    # Get a single post by ID
    post(id: ID!): Post

    # Get all users
    users: [User!]!

    # Get a single user
    user(id: ID!): User
  }

  # ── Mutations ─────────────────────────────────────────────────────────────────
  type Mutation {
    createPost(input: CreatePostInput!): Post!
    updatePost(id: ID!, input: UpdatePostInput!): Post!
    deletePost(id: ID!): Boolean!
    createComment(input: CreateCommentInput!): Comment!
  }

  input CreatePostInput {
    title:  String!
    body:   String!
    userId: ID!
  }

  input UpdatePostInput {
    title: String
    body:  String
  }

  input CreateCommentInput {
    postId: ID!
    userId: ID!
    body:   String!
  }
`;
