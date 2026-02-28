# NEAR Social Graph Explorer

MCP Server for exploring NEAR's social graph with Claude

## Installation

1. Clone the repository:
```bash
git clone https://github.com/your-username/near-social-graph-explorer.git
cd near-social-graph-explorer
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` to configure your NEAR RPC URL:
```
NEAR_RPC_URL=https://rpc.mainnet.near.org
PORT=3000
MCP_SERVER_HOST=0.0.0.0
```

4. Build the project:
```bash
npm run build
```

## Configuration

The server uses the following environment variables:

- `NEAR_RPC_URL`: The URL of the NEAR RPC endpoint (default: `https://rpc.mainnet.near.org`)
- `PORT`: The port to run the server on (default: `3000`)
- `MCP_SERVER_HOST`: The host address for the server (default: `0.0.0.0`)

## Usage Examples

### API Usage

Start the MCP server:
```bash
npm start
```

#### Get Following List
```bash
curl -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "getFollowing",
    "input": {
      "user": "alice.near"
    }
  }'
```

**Response:**
```json
{
  "success": true,
  "data": {
    "following": [
      "bob.near",
      "charlie.near",
      "david.near"
    ]
  },
  "message": "Successfully retrieved following list for alice.near"
}
```

#### Get Followers List
```bash
curl -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "getFollowers",
    "input": {
      "user": "alice.near"
    }
  }'
```

#### Get User Profile
```bash
curl -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "getUserProfile",
    "input": {
      "user": "alice.near"
    }
  }'
```

**Response with markdown formatting:**
```json
{
  "success": true,
  "data": {
    "profile": {
      "accountId": "alice.near",
      "displayName": "Alice",
      "bio": "NEAR enthusiast and blockchain developer",
      "avatarUrl": "https://example.com/alice.jpg",
      "website": "https://alice.near",
      "location": "San Francisco, CA",
      "socialLinks": {
        "twitter": "@alice_near",
        "github": "github.com/alice"
      },
      "createdAt": 1640995200000,
      "isVerified": true
    }
  },
  "message": "Successfully retrieved profile for alice.near",
  "metadata": {
    "markdown": "### Profile: Alice\n\n- **Account ID:** alice.near\n- **Bio:** NEAR enthusiast and blockchain developer\n- **Avatar:** ![Avatar](https://example.com/alice.jpg)\n- **Website:** https://alice.near\n- **Location:** San Francisco, CA\n- **Verified:** Yes\n- **Joined:** 1/1/2022"
  }
}
```

#### Get Posts
```bash
curl -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "getPosts",
    "input": {
      "limit": 5,
      "userId": "alice.near",
      "keyword": "NEAR"
    }
  }'
```

#### Search Posts
```bash
curl -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "searchPosts",
    "input": {
      "query": "DeFi",
      "type": "hashtag",
      "limit": 5
    }
  }'
```

#### Get Post Comments
```bash
curl -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "getPostComments",
    "input": {
      "postId": "post-123"
    }
  }'
```

#### Get User Activity
```bash
curl -X POST http://localhost:3000/api/mcp \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "getUserActivity",
    "input": {
      "user": "alice.near"
    }
  }'
```

**Response with markdown formatting:**
```json
{
  "success": true,
  "data": {
    "activity": {
      "accountId": "alice.near",
      "recentPosts": [...],
      "recentLikes": [...],
      "recentComments": [...],
      "followingCount": 150,
      "followerCount": 200,
      "totalPosts": 50,
      "totalLikes": 1200,
      "totalComments": 85
    }
  },
  "message": "Successfully retrieved activity for alice.near",
  "metadata": {
    "markdown": "### User Activity: alice.near\n\n- **Following:** 150\n- **Followers:** 200\n- **Total Posts:** 50\n- **Total Likes:** 1200\n- **Total Comments:** 85\n\n#### Recent Posts (5)\n- **Hello, world! This is my first post on NEAR Social...** (Posted: 1/1/2022, 12:00:00 AM)\n- Likes: 5, Comments: 2\n- **Just joined NEAR Social and excited to connect with the community...** (Posted: 1/1/2022, 12:01:00 AM)\n- Likes: 12, Comments: 4\n..."
  }
}
```

## Integration with Claude

To integrate the MCP server with Claude, use the following JSON format for tool calls:

### Example Queries for Each Tool

#### 1. Get Following List
```json
{
  "tool": "getFollowing",
  "input": {
    "user": "alice.near"
  }
}
```

#### 2. Get Followers List
```json
{
  "tool": "getFollowers",
  "input": {
    "user": "alice.near"
  }
}
```

#### 3. Get User Profile
```json
{
  "tool": "getUserProfile",
  "input": {
    "user": "alice.near"
  }
}
```

#### 4. Get Posts
```json
{
  "tool": "getPosts",
  "input": {
    "limit": 10,
    "userId": "alice.near",
    "keyword": "NEAR"
  }
}
```

#### 5. Search Posts
```json
{
  "tool": "searchPosts",
  "input": {
    "query": "DeFi",
    "type": "hashtag",
    "limit": 5
  }
}
```

#### 6. Get Post Comments
```json
{
  "tool": "getPostComments",
  "input": {
    "postId": "post-123"
  }
}
```

#### 7. Get User Activity
```json
{
  "tool": "getUserActivity",
  "input": {
    "user": "alice.near"
  }
}
```

## MCP Registry

The MCP server is listed in the MCP Registry at:
https://mcp-registry.xyz/entry/near-social-graph-explorer

## Publishing to npm

1. Update the version in `package.json`:
```json
{
  "name": "near-social-graph-explorer",
  "version": "1.0.1"
}
```

2. Build and publish:
```bash
npm run build
npm publish
```

## Health Check

Check server status:
```bash
curl http://localhost:3000/health
```

Response:
```json
{
  "status": "ok",
  "message": "MCP server is running"
}
