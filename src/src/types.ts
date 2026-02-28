import { z } from 'zod';

// Post interface representing a social post on NEAR Social
export interface Post {
  id: string;
  author: string;
  content: string;
  timestamp: number;
  likes: number;
  comments: number;
  hashtags: string[];
  mentions: string[];
  imageUrl?: string;
  videoUrl?: string;
}

// UserProfile interface representing a user's profile on NEAR Social
export interface UserProfile {
  accountId: string;
  displayName?: string;
  bio?: string;
  avatarUrl?: string;
  website?: string;
  location?: string;
  socialLinks?: Record<string, string>;
  createdAt: number;
  isVerified: boolean;
}

// PostComment interface representing a comment on a post
export interface PostComment {
  id: string;
  postId: string;
  author: string;
  content: string;
  timestamp: number;
  likes: number;
  replies: PostComment[];
}

// UserActivity interface representing a user's recent activity (posts, likes, comments)
export interface UserActivity {
  accountId: string;
  recentPosts: Post[];
  recentLikes: Post[];
  recentComments: PostComment[];
  followingCount: number;
  followerCount: number;
  totalPosts: number;
  totalLikes: number;
  totalComments: number;
}

// ToolResponse interface to standardize responses from MCP tools
export interface ToolResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  metadata?: Record<string, unknown>;
}

// Zod schemas for validation
export const PostSchema = z.object({
  id: z.string(),
  author: z.string(),
  content: z.string(),
  timestamp: z.number(),
  likes: z.number(),
  comments: z.number(),
  hashtags: z.array(z.string()),
  mentions: z.array(z.string()),
  imageUrl: z.string().optional(),
  videoUrl: z.string().optional(),
});

export const UserProfileSchema = z.object({
  accountId: z.string(),
  displayName: z.string().optional(),
  bio: z.string().optional(),
  avatarUrl: z.string().optional(),
  website: z.string().optional(),
  location: z.string().optional(),
  socialLinks: z.record(z.string(), z.string()).optional(),
  createdAt: z.number(),
  isVerified: z.boolean(),
});

export const PostCommentSchema = z.object({
  id: z.string(),
  postId: z.string(),
  author: z.string(),
  content: z.string(),
  timestamp: z.number(),
  likes: z.number(),
  replies: z.array(PostCommentSchema),
});

export const UserActivitySchema = z.object({
  accountId: z.string(),
  recentPosts: z.array(PostSchema),
  recentLikes: z.array(PostSchema),
  recentComments: z.array(PostCommentSchema),
  followingCount: z.number(),
  followerCount: z.number(),
  totalPosts: z.number(),
  totalLikes: z.number(),
  totalComments: z.number(),
});

export const ToolResponseSchema = z.object({
  success: z.boolean(),
  data: z.unknown().optional(),
  error: z.string().optional(),
  message: z.string().optional(),
  metadata: z.record(z.unknown()).optional(),
});
