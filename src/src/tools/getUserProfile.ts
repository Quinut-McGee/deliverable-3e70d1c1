import { z } from 'zod';
import { near } from '../../near';
import config from '../../config';
import { ToolResponse, UserProfileSchema, ToolResponseSchema } from '../../types';

// Define the input schema for the getUserProfile tool
const GetUserProfileInputSchema = z.object({
  user: z.string().min(1).describe('The NEAR account ID to retrieve profile for'),
});

// Define the output schema for the getUserProfile tool
const GetUserProfileOutputSchema = z.object({
  profile: UserProfileSchema.describe('The user profile data including bio, avatar, and counts'),
});

// Type inference for input and output
export type GetUserProfileInput = z.infer<typeof GetUserProfileInputSchema>;
export type GetUserProfileOutput = z.infer<typeof GetUserProfileOutputSchema>;

// Tool implementation
export const getUserProfileTool = {
  name: 'getUserProfile',
  description: 'Retrieve detailed profile information for a NEAR user including bio, avatar, and social counts',
  inputSchema: GetUserProfileInputSchema,
  outputSchema: GetUserProfileOutputSchema,
  execute: async (input: GetUserProfileInput): Promise<ToolResponse<GetUserProfileOutput>> => {
    try {
      // Validate input
      const validatedInput = GetUserProfileInputSchema.parse(input);

      // Connect to NEAR contract
      const contract = await near.viewContract({
        contractId: 'social.near',
        method: 'get_profile',
        args: { account_id: validatedInput.user },
        nodeUrl: config.nodeUrl,
      });

      // Parse and validate response
      const profileData = contract ? UserProfileSchema.parse(contract) : null;

      if (!profileData) {
        return {
          success: false,
          error: 'Profile not found',
          message: `No profile found for ${validatedInput.user}`,
        };
      }

      // Format profile data as markdown
      const markdown = `
### Profile: ${profileData.displayName || profileData.accountId}

- **Account ID:** ${profileData.accountId}
- **Bio:** ${profileData.bio || 'No bio provided'}
- **Avatar:** ${profileData.avatarUrl ? `![Avatar](${profileData.avatarUrl})` : 'No avatar'}
- **Website:** ${profileData.website || 'Not provided'}
- **Location:** ${profileData.location || 'Not provided'}
- **Verified:** ${profileData.isVerified ? 'Yes' : 'No'}
- **Joined:** ${new Date(profileData.createdAt).toLocaleDateString()}
      `;

      // Return success response with formatted markdown
      return {
        success: true,
        data: {
          profile: profileData,
        },
        message: `Successfully retrieved profile for ${validatedInput.user}`,
        metadata: {
          markdown,
        },
      };
    } catch (error: any) {
      // Handle errors gracefully
      return {
        success: false,
        error: error.message || 'Failed to retrieve user profile',
        message: `Error retrieving profile for ${input.user}: ${error.message}`,
      };
    }
  },
};
