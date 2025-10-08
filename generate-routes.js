// Script to generate 1000 random routes up to 5 layers deep
const fs = require('fs');

const segments = [
  'api', 'users', 'products', 'orders', 'admin', 'auth', 'dashboard', 'settings',
  'profile', 'account', 'billing', 'payments', 'reports', 'analytics', 'search',
  'notifications', 'messages', 'files', 'documents', 'images', 'videos', 'comments',
  'reviews', 'ratings', 'categories', 'tags', 'posts', 'articles', 'pages', 'blogs',
  'teams', 'projects', 'tasks', 'events', 'calendar', 'contacts', 'companies',
  'invoices', 'transactions', 'subscriptions', 'plans', 'coupons', 'discounts',
  'inventory', 'shipping', 'tracking', 'support', 'tickets', 'help', 'faq',
  'feedback', 'surveys', 'forms', 'templates', 'workflows', 'integrations',
  'webhooks', 'exports', 'imports', 'backups', 'logs', 'metrics', 'status',
  'health', 'monitoring', 'alerts', 'security', 'permissions', 'roles', 'groups'
];

const actions = [
  'list', 'create', 'update', 'delete', 'view', 'edit', 'manage', 'configure',
  'sync', 'export', 'import', 'archive', 'restore', 'publish', 'unpublish',
  'approve', 'reject', 'submit', 'review', 'process', 'validate', 'verify'
];

const idSegments = ['{id}', '{userId}', '{orderId}', '{productId}', '{teamId}', '{projectId}'];

function generateRandomRoute(depth) {
  const parts = [];

  for (let i = 0; i < depth; i++) {
    if (i > 0 && Math.random() > 0.7) {
      parts.push(idSegments[Math.floor(Math.random() * idSegments.length)]);
    } else if (i === depth - 1 && Math.random() > 0.5) {
      parts.push(actions[Math.floor(Math.random() * actions.length)]);
    } else {
      parts.push(segments[Math.floor(Math.random() * segments.length)]);
    }
  }

  return '/' + parts.join('/');
}

function generateRoutes(count) {
  const routes = new Set();

  while (routes.size < count) {
    const depth = Math.floor(Math.random() * 5) + 1; // 1 to 5 layers
    const route = generateRandomRoute(depth);
    routes.add(route);
  }

  return Array.from(routes);
}

const routes = generateRoutes(1000);

// Create OpenAPI spec
const openApiSpec = {
  openapi: '3.0.0',
  info: {
    title: 'Generated API',
    version: '1.0.0',
    description: 'Auto-generated API with 1000 random routes'
  },
  paths: {}
};

routes.forEach(route => {
  openApiSpec.paths[route] = {
    get: {
      summary: `Get ${route}`,
      responses: {
        '200': {
          description: 'Success'
        }
      }
    }
  };
});

fs.writeFileSync('openapi-spec.json', JSON.stringify(openApiSpec, null, 2));
console.log('Generated OpenAPI spec with', routes.length, 'routes');
console.log('Saved to openapi-spec.json');
