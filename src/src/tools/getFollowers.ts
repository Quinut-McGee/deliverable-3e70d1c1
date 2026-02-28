import { z } from 'zod';
import { near } from '../../near';
import config from '../../config';
import { ToolResponse, ToolResponseSchema } from '../../types';

// Define the input schema for the getFollowers tool
const GetFollowersInputSchema = z.object({
  user: z.string().min(1).describe('The NEAR account ID to retrieve followers for'),
});

// Define the output schema for the getFollowers tool
const GetFollowersOutputSchema = z.object({
  followers: z.array(z.string()).describe('List of account IDs that follow the given user'),
});

// Type inference for input and output
export type GetFollowersInput = z.infer<typeof GetFollowersInputSchema>;
export type GetFollowersOutput = z.infer<typeof GetFollowersOutputSchema>;

// Tool implementation
export const getFollowersTool = {
  name: 'getFollowers',
  description: 'Retrieve the list of accounts that follow a given user on NEAR Social',
  inputSchema: GetFollowersInputSchema,
  outputSchema: GetFollowersOutputSchema,
  execute: async (input: GetFollowersInput): Promise<ToolResponse<GetFollowersOutput>> => {
    try {
      // Validate input
      const validatedInput = GetFollowersInputSchema.parse(input);

      // Connect to NEAR contract
      const contract = await near.viewContract({
        contractId: 'social.near',
        method: 'get_followers',
        args: { account_id: validatedInput.user },
        nodeUrl: config.nodeUrl,
      });

      // Parse and validate response
      const followers = contract ? Array.isArray(contract) ? contract : [] : [];

      // Return success response
      return {
        success: true,
        data: {
          followers,
        },
        message: `Successfully retrieved followers list for ${validatedInput.user}`,
      };
    } catch (error: any) {
      // Handle errors gracefully
      return {
        success: false,
        error: error.message || 'Failed to retrieve followers list',
        message: `Error retrieving followers for ${input.user}: ${error.message}`,
      };
    }
  },
};
