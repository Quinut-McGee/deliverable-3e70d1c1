import { z } from 'zod';
import { near } from '../../near';
import config from '../../config';
import { ToolResponse, ToolResponseSchema } from '../../types';

// Define the input schema for the getFollowing tool
const GetFollowingInputSchema = z.object({
  user: z.string().min(1).describe('The NEAR account ID to retrieve following for'),
});

// Define the output schema for the getFollowing tool
const GetFollowingOutputSchema = z.object({
  following: z.array(z.string()).describe('List of account IDs that the user is following'),
});

// Type inference for input and output
export type GetFollowingInput = z.infer<typeof GetFollowingInputSchema>;
export type GetFollowingOutput = z.infer<typeof GetFollowingOutputSchema>;

// Tool implementation
export const getFollowingTool = {
  name: 'getFollowing',
  description: 'Retrieve the list of accounts following a given user on NEAR Social',
  inputSchema: GetFollowingInputSchema,
  outputSchema: GetFollowingOutputSchema,
  execute: async (input: GetFollowingInput): Promise<ToolResponse<GetFollowingOutput>> => {
    try {
      // Validate input
      const validatedInput = GetFollowingInputSchema.parse(input);

      // Connect to NEAR contract
      const contract = await near.viewContract({
        contractId: 'social.near',
        method: 'get_following',
        args: { account_id: validatedInput.user },
        nodeUrl: config.nodeUrl,
      });

      // Parse and validate response
      const following = contract ? Array.isArray(contract) ? contract : [] : [];

      // Return success response
      return {
        success: true,
        data: {
          following,
        },
        message: `Successfully retrieved following list for ${validatedInput.user}`,
      };
    } catch (error: any) {
      // Handle errors gracefully
      return {
        success: false,
        error: error.message || 'Failed to retrieve following list',
        message: `Error retrieving following for ${input.user}: ${error.message}`,
      };
    }
  },
};
