import { z } from 'zod';
import { near } from '../../near';
import config from '../../config';
import { ToolResponse, PostSchema, ToolResponseSchema } from '../../types';

// Define the input schema for the searchPosts tool
const SearchPostsInputSchema = z.object({
  query: z.string().min(1).describe('Keyword or hashtag to search for in posts'),
  type: z.enum(['keyword', 'hashtag']).default('keyword').describe('Type of search: keyword or hashtag'),
  limit: z.number().int().positive().default(10).describe('Number of results to return, max 50'),
  offset: z.number().int().nonnegative().default(0).describe('Offset for pagination'),
});

// Define the output schema for the searchPosts tool
const SearchPostsOutputSchema = z.object({
  posts: z.array(PostSchema).describe('List of posts matching the search query'),
  total: z.number().int().positive().describe('Total number of posts matching the query'),
  limit: z.number().int().positive().describe('Number of posts returned'),
  offset: z.number().int().nonnegative().describe('Offset used for pagination'),
});

// Type inference for input and output
export type SearchPostsInput = z.infer<typeof SearchPostsInputSchema>;
export type SearchPostsOutput = z.infer<typeof SearchPostsOutputSchema>;

// Tool implementation
export const searchPostsTool = {
  name: 'searchPosts',
  description: 'Search for posts on NEAR Social by keyword or hashtag with pagination support',
  inputSchema: SearchPostsInputSchema,
  outputSchema: SearchPostsOutputSchema,
  execute: async (input: SearchPostsInput): Promise<ToolResponse<SearchPostsOutput>> => {
    try {
      // Validate input
      const validatedInput = SearchPostsInputSchema.parse(input);

      // Enforce maximum limit
      const limit = Math.min(validatedInput.limit, 50);
      const offset = validatedInput.offset;

      // Prepare arguments for contract view based on search type
      const args = {
        limit,
        offset,
        ...(validatedInput.type === 'keyword' ? { keyword: validatedInput.query } : { hashtag: validatedInput.query }),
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
          message: `No posts found for ${validatedInput.type} "${validatedInput.query}"`,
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
        : `No posts found for ${validatedInput.type} "${validatedInput.query}".`;

      // Return success response
      return {
        success: true,
        data: {
          posts: validatedPosts,
          total: contract.total || validatedPosts.length,
          limit,
          offset,
        },
        message: `Successfully retrieved ${validatedPosts.length} posts matching ${validatedInput.type} "${validatedInput.query}"`,
        metadata: {
          markdown,
        },
      };
    } catch (error: any) {
      // Handle errors gracefully
      return {
        success: false,
        error: error.message || 'Failed to search posts',
        message: `Error searching posts for ${input.type} "${input.query}": ${error.message}`,
      };
    }
  },
};
