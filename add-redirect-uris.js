require('dotenv').config();
const fs = require('fs');

// Load environment variables
const ENVIRONMENT_CLIENTID = process.env.ENVIRONMENT_CLIENTID;
const FRONTEGG_BASE_URL = process.env.FRONTEGG_BASE_URL;
const API_TOKEN_CLIENT_ID = process.env.API_TOKEN_CLIENT_ID;
const API_TOKEN_SECRET = process.env.API_TOKEN_SECRET;
const APPLICATION_BASE_URL = process.env.APPLICATION_BASE_URL;

// ANSI color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m'
};

function log(message, type = 'info') {
  const timestamp = new Date().toISOString();
  let color = colors.white;
  let prefix = 'INFO';

  switch (type) {
    case 'success':
      color = colors.green;
      prefix = '✓ SUCCESS';
      break;
    case 'error':
      color = colors.red;
      prefix = '✗ ERROR';
      break;
    case 'warning':
      color = colors.yellow;
      prefix = '⚠ WARNING';
      break;
    case 'info':
      color = colors.cyan;
      prefix = 'ℹ INFO';
      break;
    case 'progress':
      color = colors.blue;
      prefix = '⟳ PROGRESS';
      break;
    case 'header':
      color = colors.magenta;
      prefix = '▶';
      break;
  }

  console.log(`${colors.dim}[${timestamp}]${colors.reset} ${color}${prefix}${colors.reset} ${message}`);
}

function logSection(title) {
  console.log(`\n${colors.bright}${colors.cyan}${'='.repeat(80)}${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}${title}${colors.reset}`);
  console.log(`${colors.bright}${colors.cyan}${'='.repeat(80)}${colors.reset}\n`);
}

async function authenticate() {
  logSection('AUTHENTICATION');
  log('Starting authentication process...', 'header');
  log(`Frontegg Base URL: ${FRONTEGG_BASE_URL}`, 'info');
  log(`Client ID: ${API_TOKEN_CLIENT_ID}`, 'info');

  const url = `${FRONTEGG_BASE_URL}/auth/vendor`;
  const body = {
    clientId: API_TOKEN_CLIENT_ID,
    secret: API_TOKEN_SECRET
  };

  try {
    log('Sending authentication request...', 'progress');
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const errorText = await response.text();
      log(`Authentication failed with status ${response.status}`, 'error');
      log(`Error details: ${errorText}`, 'error');
      throw new Error(`Authentication failed: ${response.status} - ${errorText}`);
    }

    const data = await response.json();

    if (!data.token) {
      log('No token received in response', 'error');
      log(`Response data: ${JSON.stringify(data, null, 2)}`, 'error');
      throw new Error('No token in authentication response');
    }

    log('Authentication successful!', 'success');
    log(`Token received (first 20 chars): ${data.token.substring(0, 20)}...`, 'info');

    return data.token;
  } catch (error) {
    log(`Authentication error: ${error.message}`, 'error');
    throw error;
  }
}

function loadPaths() {
  logSection('LOADING PATHS FROM OPENAPI SPEC');

  try {
    log('Reading openapi-spec.json...', 'progress');
    const spec = JSON.parse(fs.readFileSync('openapi-spec.json', 'utf-8'));
    const paths = Object.keys(spec.paths);

    log(`Successfully loaded ${paths.length} paths`, 'success');
    log(`First 5 paths: ${paths.slice(0, 5).join(', ')}`, 'info');
    log(`Last 5 paths: ${paths.slice(-5).join(', ')}`, 'info');

    return paths;
  } catch (error) {
    log(`Failed to load OpenAPI spec: ${error.message}`, 'error');
    throw error;
  }
}

async function addRedirectUri(token, path, index, total) {
  const url = `${FRONTEGG_BASE_URL}/oauth/resources/configurations/v1/redirect-uri`;
  const redirectUri = `${APPLICATION_BASE_URL}${path}`;

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'authorization': `Bearer ${token}`,
        'frontegg-environment-id': ENVIRONMENT_CLIENTID,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ redirectUri })
    });

    const statusCode = response.status;
    const responseText = await response.text();

    if (response.ok) {
      log(`[${index + 1}/${total}] ✓ Added: ${redirectUri}`, 'success');
      return { success: true, path, redirectUri, statusCode };
    } else {
      log(`[${index + 1}/${total}] ✗ Failed: ${redirectUri} (Status: ${statusCode})`, 'error');
      log(`  Response: ${responseText}`, 'warning');
      return { success: false, path, redirectUri, statusCode, error: responseText };
    }
  } catch (error) {
    log(`[${index + 1}/${total}] ✗ Error adding ${redirectUri}: ${error.message}`, 'error');
    return { success: false, path, redirectUri, error: error.message };
  }
}

async function addAllRedirectUris(token, paths) {
  logSection('ADDING REDIRECT URIs');

  const total = paths.length;
  log(`Starting to add ${total} redirect URIs...`, 'header');
  log(`Base URL: ${APPLICATION_BASE_URL}`, 'info');
  log(`Environment ID: ${ENVIRONMENT_CLIENTID}`, 'info');

  const results = {
    success: [],
    failed: []
  };

  const startTime = Date.now();

  // Process in batches to avoid overwhelming the API
  const batchSize = 10;
  for (let i = 0; i < paths.length; i += batchSize) {
    const batch = paths.slice(i, Math.min(i + batchSize, paths.length));
    const batchNumber = Math.floor(i / batchSize) + 1;
    const totalBatches = Math.ceil(paths.length / batchSize);

    log(`Processing batch ${batchNumber}/${totalBatches} (${batch.length} items)...`, 'progress');

    const batchPromises = batch.map((path, batchIndex) =>
      addRedirectUri(token, path, i + batchIndex, total)
    );

    const batchResults = await Promise.all(batchPromises);

    batchResults.forEach(result => {
      if (result.success) {
        results.success.push(result);
      } else {
        results.failed.push(result);
      }
    });

    // Small delay between batches
    if (i + batchSize < paths.length) {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  const endTime = Date.now();
  const duration = ((endTime - startTime) / 1000).toFixed(2);

  logSection('EXECUTION SUMMARY');
  log(`Total execution time: ${duration} seconds`, 'info');
  log(`Total paths processed: ${total}`, 'info');
  log(`Successful additions: ${results.success.length}`, 'success');
  log(`Failed additions: ${results.failed.length}`, results.failed.length > 0 ? 'warning' : 'success');
  log(`Success rate: ${((results.success.length / total) * 100).toFixed(2)}%`, 'info');
  log(`Average time per request: ${(duration / total * 1000).toFixed(2)}ms`, 'info');

  if (results.failed.length > 0) {
    console.log(`\n${colors.yellow}Failed URIs:${colors.reset}`);
    results.failed.slice(0, 10).forEach(failure => {
      console.log(`  - ${failure.redirectUri} (${failure.statusCode || 'N/A'})`);
    });
    if (results.failed.length > 10) {
      console.log(`  ... and ${results.failed.length - 10} more`);
    }
  }

  return results;
}

async function main() {
  console.log(`${colors.bright}${colors.magenta}`);
  console.log('╔════════════════════════════════════════════════════════════════════════════╗');
  console.log('║                    FRONTEGG REDIRECT URI BATCH PROCESSOR                   ║');
  console.log('╚════════════════════════════════════════════════════════════════════════════╝');
  console.log(`${colors.reset}\n`);

  try {
    // Validate environment variables
    const requiredVars = {
      ENVIRONMENT_CLIENTID,
      FRONTEGG_BASE_URL,
      API_TOKEN_CLIENT_ID,
      API_TOKEN_SECRET,
      APPLICATION_BASE_URL
    };

    const missingVars = Object.entries(requiredVars)
      .filter(([_, value]) => !value)
      .map(([key]) => key);

    if (missingVars.length > 0) {
      log('Missing required environment variables:', 'error');
      missingVars.forEach(varName => log(`  - ${varName}`, 'error'));
      process.exit(1);
    }

    log('Environment variables validated successfully', 'success');

    // Step 1: Authenticate
    const token = await authenticate();

    // Step 2: Load paths
    const paths = loadPaths();

    // Step 3: Add all redirect URIs
    const results = await addAllRedirectUris(token, paths);

    logSection('PROCESS COMPLETED');
    log('All operations completed successfully!', 'success');

    process.exit(0);
  } catch (error) {
    log(`Fatal error: ${error.message}`, 'error');
    log(error.stack, 'error');
    process.exit(1);
  }
}

// Run the script
main();
