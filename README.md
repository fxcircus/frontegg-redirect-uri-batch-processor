# Frontegg Redirect URI Batch Processor

Automatically adds redirect URIs to your Frontegg environment from an OpenAPI spec.

## Prerequisites

- Node.js installed
- Frontegg API credentials
- OpenAPI spec file with paths to add

## Setup

1. Create a new API token in your Frontegg account by clicking on `your profile picture (top right corner) ➜ Administration ➜ API Tokens`. 
   - **Save the clientId and secret!**

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Configure environment:**
   ```bash
   cp .env.example .env
   ```


   Edit `.env` with your Frontegg credentials:
   - `ENVIRONMENT_CLIENTID` - The clientId from `Frontegg Portal ➜ [ENVIRONMENT] ➜ Keys & domains` page
   - `API_TOKEN_CLIENT_ID` - Your API token client ID 
   - `API_TOKEN_SECRET` - Your API token secret
   - `APPLICATION_BASE_URL` - Your application's base URL
   - `FRONTEGG_BASE_URL` - Frontegg API URL (default: https://api.frontegg.com)

4. **Prepare your OpenAPI spec:**
   - Place your `openapi-spec.json` in the root directory
   - Or generate a test spec: `npm run generate-routes`

## Usage

Run the script:
```bash
npm start
```

The script will:
1. Authenticate with Frontegg API
2. Load all paths from `openapi-spec.json`
3. Add each path as a redirect URI to your environment
4. Display real-time progress and final summary

## Output

You'll see color-coded logs showing:
- Authentication status
- Progress for each redirect URI ([1/1000], [2/1000], etc.)
- Success/failure for each request
- Final summary with success rate and timing

#### Sample output:
```
[2025-10-08T16:22:19.442Z] ✓ SUCCESS [998/1000] ✓ Added: https://mydomain.com/notifications/{id}/billing/{projectId}/tasks
[2025-10-08T16:22:19.448Z] ✓ SUCCESS [999/1000] ✓ Added: https://mydomain.com/tickets/dashboard

================================================================================
EXECUTION SUMMARY
================================================================================

[2025-10-08T16:22:19.449Z] ℹ INFO Total execution time: 36.29 seconds
[2025-10-08T16:22:19.449Z] ℹ INFO Total paths processed: 1000
[2025-10-08T16:22:19.449Z] ✓ SUCCESS Successful additions: 1000
[2025-10-08T16:22:19.449Z] ✓ SUCCESS Failed additions: 0
[2025-10-08T16:22:19.449Z] ℹ INFO Success rate: 100.00%
[2025-10-08T16:22:19.449Z] ℹ INFO Average time per request: 36.29ms

================================================================================
PROCESS COMPLETED
================================================================================
```

## Works with Any OpenAPI Spec

The script automatically extracts paths from any valid OpenAPI spec (v2.0, v3.0, or v3.1). Just replace `openapi-spec.json` with your own spec file.
