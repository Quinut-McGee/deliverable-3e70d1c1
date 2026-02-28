import { jest } from '@jest/globals';
import nock from 'nock';
import { getUserActivityTool } from '../../src/tools/getUserActivity';
import { GetUserActivityInput } from '../../src/tools/getUserActivity';
import { ToolResponse } from '../../src/types';

describe('getUserActivityTool', () => {
  const mockNodeUrl = 'https://rpc.mainnet.near.org';

  beforeEach(() => {
    // Reset mocks before each test
    nock.cleanAll();
  });

  it('should successfully retrieve user activity with formatted markdown for a valid account ID', async () => {
    const input: GetUserActivityInput = { user: 'alice.near' };

    // Mock NEAR RPC responses for profile, posts, likes, and comments
    nock(mockNodeUrl)
      .post('/')
      .reply(200, {
        jsonrpc: '2.0',
        result: {
          following_count: 150,
          follower_count: 200,
          created_at: 1640995200000,
        },
        id: 'dont-care',
      });

    nock(mockNodeUrl)
      .post('/')
      .reply(200, {
        jsonrpc: '2.0',
        result: {
          posts: [
            {
              id: 'post-1',
              author: 'alice.near',
              content: 'Hello, world! This is my first post on NEAR Social.',
              timestamp: 1640995200000,
              likes: 5,
              comments: 2,
              hashtags: ['NEAR', 'social'],
              mentions: [],
              imageUrl: 'https://example.com/image1.jpg',
            },
            {
              id: 'post-2',
              author: 'alice.near',
              content: 'Just joined NEAR Social and excited to connect with the community! #NEAR #Web3',
              timestamp: 1640995260000,
              likes: 12,
              comments: 4,
              hashtags: ['NEAR', 'Web3'],
              mentions: [],
              imageUrl: 'https://example.com/image2.jpg',
            },
          ],
          total: 2,
        },
        id: 'dont-care',
      });

    nock(mockNodeUrl)
      .post('/')
      .reply(200, {
        jsonrpc: '2.0',
        result: {
          posts: [
            {
              id: 'post-3',
              author: 'alice.near',
              content: 'Great discussion about DeFi on NEAR! #DeFi #NEAR',
              timestamp: 1640995320000,
              likes: 8,
              comments: 3,
              hashtags: ['DeFi', 'NEAR'],
              mentions: [],
              imageUrl: 'https://example.com/image3.jpg',
            },
          ],
          total: 1,
        },
        id: 'dont-care',
      });

    nock(mockNodeUrl)
      .post('/')
      .reply(200, {
        jsonrpc: '2.0',
        result: {
          comments: [
            {
              id: 'comment-1',
              postId: 'post-1',
              author: 'bob.near',
              content: 'Nice post! Looking forward to more from you.',
              timestamp: 1640995380000,
              likes: 2,
              replies: [],
            },
          ],
          total: 1,
        },
        id: 'dont-care',
      });

    const result = await getUserActivityTool.execute(input);

    expect(result.success).toBe(true);
    expect(result.data?.activity.accountId).toBe('alice.near');
    expect(result.data?.activity.followingCount).toBe(150);
    expect(result.data?.activity.followerCount).toBe(200);
    expect(result.data?.activity.totalPosts).toBe(2);
    expect(result.data?.activity.totalLikes).toBe(1);
    expect(result.data?.activity.totalComments).toBe(1);
    expect(result.data?.activity.recentPosts.length).toBe(2);
    expect(result.data?.activity.recentLikes.length).toBe(1);
    expect(result.data?.activity.recentComments.length).toBe(1);
    expect(result.message).toContain('Successfully retrieved activity for alice.near');

    // Check markdown formatting
    const markdown = result.metadata?.markdown;
    expect(markdown).toContain('### User Activity: alice.near');
    expect(markdown).toContain('- **Following:** 150');
    expect(markdown).toContain('- **Followers:** 200');
    expect(markdown).toContain('- **Total Posts:** 2');
    expect(markdown).toContain('- **Total Likes:** 1');
    expect(markdown).toContain('- **Total Comments:** 1');

    // Check recent posts section
    expect(markdown).toContain('#### Recent Posts (2)');
    expect(markdown).toContain('- **Hello, world! This is my first post on NEAR Social...** (Posted: 1/1/2022, 12:00:00 AM)');
    expect(markdown).toContain('- Likes: 5, Comments: 2');
    expect(markdown).toContain('- **Just joined NEAR Social and excited to connect with the community...** (Posted: 1/1/2022, 12:01:00 AM)');
    expect(markdown).toContain('- Likes: 12, Comments: 4');

    // Check recent likes section
    expect(markdown).toContain('#### Recent Likes (1)');
    expect(markdown).toContain('- Liked: "Great discussion about DeFi on NEAR! #DeFi #NEAR..." (Posted: 1/1/2022, 12:02:00 AM)');

    // Check recent comments section
    expect(markdown).toContain('#### Recent Comments (1)');
    expect(markdown).toContain('- Commented: "Nice post! Looking forward to more from you..." (Posted: 1/1/2022, 12:03:00 AM)');
    expect(markdown).toContain('- Post ID: post-1');
  });

  it('should handle user with no recent activity and return empty sections', async () => {
    const input: GetUserActivityInput = { user: 'bob.near' };

    // Mock NEAR RPC responses with empty data
    nock(mockNodeUrl)
      .post('/')
      .reply(200, {
        jsonrpc: '2.0',
        result: {
          following_count: 0,
          follower_count: 0,
          created_at: 1640995200000,
        },
        id: 'dont-care',
      });

    nock(mockNodeUrl)
      .post('/')
      .reply(200, {
        jsonrpc: '2.0',
        result: {
          posts: [],
          total: 0,
        },
        id: 'dont-care',
      });

    nock(mockNodeUrl)
      .post('/')
      .reply(200, {
        jsonrpc: '2.0',
        result: {
          posts: [],
          total: 0,
        },
        id: 'dont-care',
      });

    nock(mockNodeUrl)
      .post('/')
      .reply(200, {
        jsonrpc: '2.0',
        result: {
          comments: [],
          total: 0,
        },
        id: 'dont-care',
      });

    const result = await getUserActivityTool.execute(input);

    expect(result.success).toBe(true);
    expect(result.data?.activity.accountId).toBe('bob.near');
    expect(result.data?.activity.followingCount).toBe(0);
    expect(result.data?.activity.followerCount).toBe(0);
    expect(result.data?.activity.totalPosts).toBe(0);
    expect(result.data?.activity.totalLikes).toBe(0);
    expect(result.data?.activity.totalComments).toBe(0);
    expect(result.data?.activity.recentPosts.length).toBe(0);
    expect(result.data?.activity.recentLikes.length).toBe(0);
    expect(result.data?.activity.recentComments.length).toBe(0);
    expect(result.message).toContain('Successfully retrieved activity for bob.near');

    // Check markdown formatting
    const markdown = result.metadata?.markdown;
    expect(markdown).toContain('### User Activity: bob.near');
    expect(markdown).toContain('- **Following:** 0');
    expect(markdown).toContain('- **Followers:** 0');
    expect(markdown).toContain('- **Total Posts:** 0');
    expect(markdown).toContain('- **Total Likes:** 0');
    expect(markdown).toContain('- **Total Comments:** 0');

    // Check recent posts section
    expect(markdown).toContain('#### Recent Posts (0)');
    expect(markdown).toContain('No recent posts');

    // Check recent likes section
    expect(markdown).toContain('#### Recent Likes (0)');
    expect(markdown).toContain('No recent likes');

    // Check recent comments section
    expect(markdown).toContain('#### Recent Comments (0)');
    expect(markdown).toContain('No recent comments');
  });

  it('should handle RPC error gracefully when node is unreachable', async () => {
    const input: GetUserActivityInput = { user: 'alice.near' };

    // Mock NEAR RPC error
    nock(mockNodeUrl)
      .post('/')
      .reply(500, {
        jsonrpc: '2.0',
        error: { code: -32603, message: 'Internal error' },
        id: 'dont-care',
      });

    const result = await getUserActivityTool.execute(input);

    expect(result.success).toBe(false);
    expect(result.error).toBe('Internal error');
    expect(result.message).toContain('Error retrieving activity for alice.near');
    expect(result.data).toBeUndefined();
    expect(result.metadata).toBeUndefined();
  });

  it('should handle invalid input with empty account ID', async () => {
    const input: GetUserActivityInput = { user: '' };

    const result = await getUserActivityTool.execute(input);

    expect(result.success).toBe(false);
    expect(result.error).toContain('Account ID must be at least 1 character long');
    expect(result.message).toContain('Error retrieving activity for ');
    expect(result.data).toBeUndefined();
    expect(result.metadata).toBeUndefined();
  });
});
