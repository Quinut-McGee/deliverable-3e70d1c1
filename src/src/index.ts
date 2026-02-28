import express from 'express';
import { createMcpServer } from 'mcp-server';
import config from './config';
import { getFollowingTool } from './tools/getFollowing';
import { getFollowersTool } from './tools/getFollowers';
import { getUserProfileTool } from './tools/getUserProfile';
import { getPostsTool } from './tools/getPosts';
import { searchPostsTool } from './tools/searchPosts';
import { getPostCommentsTool } from './tools/getPostComments';
import { getUserActivityTool } from './tools/getUserActivity';

export async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Initialize MCP server with tools
  const mcpServer = createMcpServer({
    tools: [
      getFollowingTool,
      getFollowersTool,
      getUserProfileTool,
      getPostsTool,
      searchPostsTool,
      getPostCommentsTool,
      getUserActivityTool,
    ],
    onError: (error: Error) => {
      console.error('MCP Server Error:', error);
    },
  });

  // Handle RPC errors with 503 status
  app.use((err: any, req: any, res: any, next: any) => {
    if (err?.message?.includes('RPC error') || err?.code === 'ECONNREFUSED') {
      return res.status(503).json({
        success: false,
        error: 'Service unavailable: NEAR RPC connection failed',
        message: 'The NEAR RPC service is currently unavailable. Please try again later.',
      });
    }
    next(err);
  });

  // Add MCP server routes
  app.use('/api/mcp', mcpServer);

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', message: 'MCP server is running' });
  });

  // Start server
  const port = process.env.PORT || 3000;
  app.listen(port, () => {
    console.log(`MCP Server running on port ${port}`);
    console.log(`NEAR RPC URL: ${config.nodeUrl}`);
  });

  return app;
}

// Export startServer function
export default startServer;
