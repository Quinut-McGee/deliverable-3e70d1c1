import { z } from 'zod';
import { near } from '../../near';
import config from '../../config';
import { ToolResponse, PostSchema, ToolResponseSchema } from '../../types';

// Define the input schema for the getPosts tool
const GetPostsInputSchema = z.object({
  limit: z.number().int().positive().default(10).describe('Number of posts to retrieve, max 50'),
  offset: z.number().int().nonnegative().default(0).describe('Offset for pagination'),
  userId: z.string().min(1).optional().describe('Optional: filter posts by a specific user ID'),
  keyword: z.string().optional().describe('Optional: search posts by keyword in content'),
  hashtag: z.string().optional().describe('Optional: filter posts by hashtag'),
});

// Define the output schema for the getPosts tool
const GetPostsOutputSchema = z.object({
  posts: z.array(PostSchema).describe('List of posts with content and metadata'),
  total: z.number().int().positive().describe('Total number of posts matching the criteria'),
  limit: z.number().int().positive().describe('Number of posts returned'),
  offset: z.number().int().nonnegative().describe('Offset used for pagination'),
});

// Type inference for input and output
export type GetPostsInput = z.infer<typeof GetPostsInputSchema>;
export type GetPostsOutput = z.infer<typeof GetPostsOutputSchema>;

// Tool implementation
export const getPostsTool = {
  name: 'getPosts',
  description: 'Fetch recent posts from NEAR Social contract with pagination, filtering by user, keyword, or hashtag',
  inputSchema: GetPostsInputSchema,
  outputSchema: GetPostsOutputSchema,
  execute: async (input: GetPostsInput): Promise<ToolResponse<GetPostsOutput>> => {
    try {
      // Validate input
      const validatedInput = GetPostsInputSchema.parse(input);

      // Enforce maximum limit
      const limit = Math.min(validatedInput.limit, 50);
      const offset = validatedInput.offset;

      // Prepare arguments for contract view
      const args = {
        limit,
        offset,
        ...(validatedInput.userId && { user_id: validatedInput.userId }),
        ...(validatedInput.keyword && { keyword: validatedInput.keyword }),
        ...(validatedInput.hashtag && { hashtag: validatedInput.hashtag }),
      };

      // Connect to NEAR contract
      const contract = await near.viewContract({
        contractId: 'social.near',
        method: 'get_posts',
        args,
        nodeUrl: config.nodeUrl,
      });

      // Parse and validate response
      if (!contract || !Array.isArray(contract.posts)) {
        return {
          success: true,
          data: {
            posts: [],
            total: 0,
            limit,
            offset,
          },
          message: 'No posts found matching the criteria',
        };
      }

      // Validate each post using Zod schema
      const validatedPosts = contract.posts
        .map(post => PostSchema.safeParse(post))
        .filter(result => result.success)
        .map(result => result.data);

      // Format posts as markdown
      const markdown = validatedPosts.length > 0
        ? validatedPosts
            .map(post => `
### Post: ${post.id}

- **Author:** ${post.author}
- **Timestamp:** ${new Date(post.timestamp).toLocaleString()}
- **Content:** ${post.content}
- **Likes:** ${post.likes}
- **Comments:** ${post.comments}
- **Hashtags:** ${post.hashtags.length > 0 ? `#${post.hashtags.join(', #')}` : 'None'}
- **Mentions:** ${post.mentions.length > 0 ? `@${post.mentions.join(', @')}` : 'None'}
${post.imageUrl ? `\n![Image](${post.imageUrl})` : ''}
${post.videoUrl ? `\n[Video](${post.videoUrl})` : ''}
        `.trim())
            .join('\n\n')
        : 'No posts found matching the criteria.';

      // Return success response
      return {
        success: true,
        data: {
          posts: validatedPosts,
          total: contract.total || validatedPosts.length,
          limit,
          offset,
        },
        message: `Successfully retrieved ${validatedPosts.length} posts with pagination`,
        metadata: {
          markdown,
        },
      };
    } catch (error: any) {
      // Handle errors gracefully
      return {
        success: false,
        error: error.message || 'Failed to retrieve posts',
        message: `Error retrieving posts: ${error.message}`,
      };
    }
  },
};
