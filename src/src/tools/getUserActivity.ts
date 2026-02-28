import { z } from 'zod';
import { near } from '../../near';
import config from '../../config';
import { ToolResponse, UserActivitySchema, ToolResponseSchema } from '../../types';

// Define the input schema for the getUserActivity tool
const GetUserActivityInputSchema = z.object({
  user: z.string().min(1).describe('The NEAR account ID to retrieve activity for'),
});

// Define the output schema for the getUserActivity tool
const GetUserActivityOutputSchema = z.object({
  activity: UserActivitySchema.describe('User activity data including recent posts, likes, comments, and counts'),
});

// Type inference for input and output
export type GetUserActivityInput = z.infer<typeof GetUserActivityInputSchema>;
export type GetUserActivityOutput = z.infer<typeof GetUserActivityOutputSchema>;

// Tool implementation
export const getUserActivityTool = {
  name: 'getUserActivity',
  description: 'Fetch a user\'s recent activity including posts, likes, comments, and social counts on NEAR Social',
  inputSchema: GetUserActivityInputSchema,
  outputSchema: GetUserActivityOutputSchema,
  execute: async (input: GetUserActivityInput): Promise<ToolResponse<GetUserActivityOutput>> => {
    try {
      // Validate input
      const validatedInput = GetUserActivityInputSchema.parse(input);

      // Initialize activity data
      const activity: UserActivity = {
        accountId: validatedInput.user,
        recentPosts: [],
        recentLikes: [],
        recentComments: [],
        followingCount: 0,
        followerCount: 0,
        totalPosts: 0,
        totalLikes: 0,
        totalComments: 0,
      };

      // Fetch profile to get basic info
      const profileResult = await near.viewContract({
        contractId: 'social.near',
        method: 'get_profile',
        args: { account_id: validatedInput.user },
        nodeUrl: config.nodeUrl,
      });

      if (profileResult) {
        activity.followingCount = profileResult.following_count || 0;
        activity.followerCount = profileResult.follower_count || 0;
      }

      // Fetch recent posts (last 5)
      const postsResult = await near.viewContract({
        contractId: 'social.near',
        method: 'get_posts',
        args: { limit: 5, offset: 0, user_id: validatedInput.user },
        nodeUrl: config.nodeUrl,
      });

      if (postsResult?.posts) {
        const validatedPosts = postsResult.posts
          .map(post => {
            try {
              return PostSchema.parse(post);
            } catch {
              return null;
            }
          })
          .filter((post): post is Post => post !== null);

        activity.recentPosts = validatedPosts;
        activity.totalPosts = validatedPosts.length;
      }

      // Fetch recent likes (last 5)
      const likesResult = await near.viewContract({
        contractId: 'social.near',
        method: 'get_user_likes',
        args: { account_id: validatedInput.user, limit: 5, offset: 0 },
        nodeUrl: config.nodeUrl,
      });

      if (likesResult?.posts) {
        const validatedLikes = likesResult.posts
          .map(post => {
            try {
              return PostSchema.parse(post);
            } catch {
              return null;
            }
          })
          .filter((post): post is Post => post !== null);

        activity.recentLikes = validatedLikes;
        activity.totalLikes = validatedLikes.length;
      }

      // Fetch recent comments (last 5)
      const commentsResult = await near.viewContract({
        contractId: 'social.near',
        method: 'get_user_comments',
        args: { account_id: validatedInput.user, limit: 5, offset: 0 },
        nodeUrl: config.nodeUrl,
      });

      if (commentsResult?.comments) {
        const validatedComments = commentsResult.comments
          .map(comment => {
            try {
              return PostCommentSchema.parse(comment);
            } catch {
              return null;
            }
          })
          .filter((comment): comment is PostComment => comment !== null);

        activity.recentComments = validatedComments;
        activity.totalComments = validatedComments.length;
      }

      // Validate the final activity data
      const validatedActivity = UserActivitySchema.parse(activity);

      // Format activity data as markdown
      const markdown = `
### User Activity: ${validatedInput.user}

- **Following:** ${validatedActivity.followingCount}
- **Followers:** ${validatedActivity.followerCount}
- **Total Posts:** ${validatedActivity.totalPosts}
- **Total Likes:** ${validatedActivity.totalLikes}
- **Total Comments:** ${validatedActivity.totalComments}

#### Recent Posts (${validatedActivity.recentPosts.length})
${validatedActivity.recentPosts.length > 0
  ? validatedActivity.recentPosts
      .map(post => `
- **${post.content.substring(0, 50)}...** (Posted: ${new Date(post.timestamp).toLocaleString()})
- Likes: ${post.likes}, Comments: ${post.comments}
  `.trim())
      .join('\n')
  : 'No recent posts'
}

#### Recent Likes (${validatedActivity.recentLikes.length})
${validatedActivity.recentLikes.length > 0
  ? validatedActivity.recentLikes
      .map(post => `
- Liked: "${post.content.substring(0, 50)}..." (Posted: ${new Date(post.timestamp).toLocaleString()})
  `.trim())
      .join('\n')
  : 'No recent likes'
}

#### Recent Comments (${validatedActivity.recentComments.length})
${validatedActivity.recentComments.length > 0
  ? validatedActivity.recentComments
      .map(comment => `
- Commented: "${comment.content.substring(0, 50)}..." (Posted: ${new Date(comment.timestamp).toLocaleString()})
- Post ID: ${comment.postId}
  `.trim())
      .join('\n')
  : 'No recent comments'
}
      `.trim();

      // Return success response with formatted markdown
      return {
        success: true,
        data: {
          activity: validatedActivity,
        },
        message: `Successfully retrieved activity for ${validatedInput.user}`,
        metadata: {
          markdown,
        },
      };
    } catch (error: any) {
      // Handle errors gracefully
      return {
        success: false,
        error: error.message || 'Failed to retrieve user activity',
        message: `Error retrieving activity for ${input.user}: ${error.message}`,
      };
    }
  },
};
