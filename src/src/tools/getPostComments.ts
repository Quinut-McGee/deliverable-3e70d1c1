import { z } from 'zod';
import { near } from '../../near';
import config from '../../config';
import { ToolResponse, PostCommentSchema, ToolResponseSchema } from '../../types';

// Define the input schema for the getPostComments tool
const GetPostCommentsInputSchema = z.object({
  postId: z.string().min(1).describe('The ID of the post to retrieve comments for'),
});

// Define the output schema for the getPostComments tool
const GetPostCommentsOutputSchema = z.object({
  comments: z.array(PostCommentSchema).describe('List of comments on the post with author, content, and timestamp'),
  total: z.number().int().positive().describe('Total number of comments on the post'),
});

// Type inference for input and output
export type GetPostCommentsInput = z.infer<typeof GetPostCommentsInputSchema>;
export type GetPostCommentsOutput = z.infer<typeof GetPostCommentsOutputSchema>;

// Tool implementation
export const getPostCommentsTool = {
  name: 'getPostComments',
  description: 'Retrieve all comments for a given post ID on NEAR Social with author, content, and timestamp',
  inputSchema: GetPostCommentsInputSchema,
  outputSchema: GetPostCommentsOutputSchema,
  execute: async (input: GetPostCommentsInput): Promise<ToolResponse<GetPostCommentsOutput>> => {
    try {
      // Validate input
      const validatedInput = GetPostCommentsInputSchema.parse(input);

      // Connect to NEAR contract
      const contract = await near.viewContract({
        contractId: 'social.near',
        method: 'get_post_comments',
        args: { post_id: validatedInput.postId },
        nodeUrl: config.nodeUrl,
      });

      // Parse and validate response
      if (!contract || !Array.isArray(contract.comments)) {
        return {
          success: true,
          data: {
            comments: [],
            total: 0,
          },
          message: `No comments found for post ${validatedInput.postId}`,
        };
      }

      // Validate each comment using Zod schema
      const validatedComments = contract.comments
        .map(comment => PostCommentSchema.safeParse(comment))
        .filter(result => result.success)
        .map(result => result.data);

      // Format comments as markdown
      const markdown = validatedComments.length > 0
        ? validatedComments
            .map(comment => `
### Comment: ${comment.id}

- **Author:** ${comment.author}
- **Timestamp:** ${new Date(comment.timestamp).toLocaleString()}
- **Content:** ${comment.content}
- **Likes:** ${comment.likes}
${comment.replies.length > 0 ? `\n**Replies:** ${comment.replies.length}` : ''}
        `.trim())
            .join('\n\n')
        : `No comments found for post ${validatedInput.postId}.`;

      // Return success response
      return {
        success: true,
        data: {
          comments: validatedComments,
          total: contract.total || validatedComments.length,
        },
        message: `Successfully retrieved ${validatedComments.length} comments for post ${validatedInput.postId}`,
        metadata: {
          markdown,
        },
      };
    } catch (error: any) {
      // Handle errors gracefully
      return {
        success: false,
        error: error.message || 'Failed to retrieve post comments',
        message: `Error retrieving comments for post ${input.postId}: ${error.message}`,
      };
    }
  },
};
