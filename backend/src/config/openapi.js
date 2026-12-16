export const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'AI-Powered Food Rescue API',
    version: '1.0.0',
    description:
      'Backend API for the food rescue platform: donations, NGO matching, volunteer pickups, forecasting, notifications and admin analytics.',
  },
  servers: [{ url: 'http://localhost:5000' }],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: { success: { type: 'boolean', example: false }, message: { type: 'string' } },
      },
      User: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          name: { type: 'string' },
          email: { type: 'string', format: 'email' },
          role: { type: 'string', enum: ['donor', 'ngo', 'volunteer', 'admin'] },
          phone: { type: 'string' },
          isVerified: { type: 'boolean' },
          isActive: { type: 'boolean' },
        },
      },
      Donation: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          foodName: { type: 'string' },
          foodCategory: { type: 'string' },
          quantity: { type: 'number' },
          unit: { type: 'string', enum: ['kg', 'grams', 'pieces', 'litres', 'boxes', 'packs'] },
          foodType: { type: 'string', enum: ['vegetarian', 'non_vegetarian'] },
          status: {
            type: 'string',
            enum: [
              'pending_assessment', 'available', 'matched', 'accepted', 'volunteer_assigned',
              'pickup_in_progress', 'picked_up', 'delivered', 'completed', 'cancelled',
              'expired', 'rejected',
            ],
          },
          freshnessScore: { type: 'number' },
          urgencyLevel: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
          preparationDate: { type: 'string', format: 'date-time' },
          pickupAddress: { type: 'string' },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/health': {
      get: {
        summary: 'Liveness check',
        security: [],
        responses: { '200': { description: 'Service healthy' } },
      },
    },
    '/api/status': {
      get: {
        summary: 'API + database status',
        security: [],
        responses: { '200': { description: 'Status payload' } },
      },
    },
    '/api/v1/auth/register': {
      post: {
        summary: 'Register a user (donor/ngo/volunteer)',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password', 'role'],
                properties: {
                  name: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 },
                  role: { type: 'string', enum: ['donor', 'ngo', 'volunteer'] },
                  phone: { type: 'string' },
                  organizationName: { type: 'string', description: 'Required for NGO role' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Registered — returns user + JWT' },
          '400': { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          '409': { description: 'Email already registered' },
        },
      },
    },
    '/api/v1/auth/login': {
      post: {
        summary: 'Log in',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: { email: { type: 'string' }, password: { type: 'string' } },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Returns user + JWT' },
          '401': { description: 'Invalid credentials' },
        },
      },
    },
    '/api/v1/auth/me': {
      get: { summary: 'Current user profile', responses: { '200': { description: 'User object' } } },
      patch: { summary: 'Update own profile', responses: { '200': { description: 'Updated user' } } },
    },
    '/api/v1/auth/forgot-password': {
      post: {
        summary: 'Request password reset link',
        security: [],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', required: ['email'], properties: { email: { type: 'string' } } } } },
        },
        responses: { '200': { description: 'Generic success response' } },
      },
    },
    '/api/v1/auth/reset-password': {
      post: {
        summary: 'Reset password with token',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['token', 'password'],
                properties: { token: { type: 'string' }, password: { type: 'string', minLength: 8 } },
              },
            },
          },
        },
        responses: { '200': { description: 'Password updated' }, '400': { description: 'Invalid/expired token' } },
      },
    },
    '/api/v1/donations': {
      get: {
        summary: 'List own donations (donor) — supports status/category/q/minQty/maxQty filters',
        parameters: [
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'q', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer' } },
          { name: 'limit', in: 'query', schema: { type: 'integer' } },
        ],
        responses: { '200': { description: 'Paginated donations' } },
      },
      post: {
        summary: 'Create a donation (multipart: fields + optional image file)',
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['foodName', 'foodCategory', 'quantity', 'unit', 'foodType', 'preparationDate', 'preparationTime', 'storageCondition', 'pickupAddress'],
                properties: {
                  foodName: { type: 'string' },
                  foodCategory: { type: 'string' },
                  quantity: { type: 'number' },
                  unit: { type: 'string' },
                  foodType: { type: 'string' },
                  preparationDate: { type: 'string', format: 'date' },
                  preparationTime: { type: 'string' },
                  storageCondition: { type: 'string' },
                  pickupAddress: { type: 'string' },
                  description: { type: 'string' },
                  location: { type: 'string', description: 'GeoJSON Point as JSON string' },
                  image: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: { '201': { description: 'Donation created + AI assessment queued' }, '400': { description: 'Validation error' } },
      },
    },
    '/api/v1/donations/mine': {
      get: { summary: 'Own donations (alias of GET /donations)', responses: { '200': { description: 'Paginated donations' } } },
    },
    '/api/v1/donations/{id}': {
      get: { summary: 'Donation detail', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Donation' }, '404': { description: 'Not found' } } },
      patch: { summary: 'Update donation (owner, editable statuses only)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Updated' }, '409': { description: 'Status does not allow edits' } } },
    },
    '/api/v1/donations/{id}/cancel': {
      post: { summary: 'Cancel donation', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Cancelled' }, '409': { description: 'Not cancellable' } } },
    },
    '/api/v1/donations/{id}/assess': {
      post: { summary: 'Run AI food-condition assessment', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Assessment result' } } },
    },
    '/api/v1/donations/{id}/assessment': {
      get: { summary: 'Latest AI assessment for a donation', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Assessment record' } } },
    },
    '/api/v1/matching/donations/{id}/ngos': {
      get: {
        summary: 'Ranked NGO suggestions for an available donation (weighted scoring)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Matches with score breakdown' } },
      },
    },
    '/api/v1/matching/donations/{id}/match': {
      post: {
        summary: 'Confirm match with an NGO (creates DonationRequest)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: { content: { 'application/json': { schema: { type: 'object', required: ['ngoId'], properties: { ngoId: { type: 'string' } } } } } },
        responses: { '201': { description: 'Matched' }, '409': { description: 'Not matchable' } },
      },
    },
    '/api/v1/requests/mine': {
      get: { summary: 'Donation requests visible to the caller (role-aware)', responses: { '200': { description: 'Requests with populated donation/NGO' } } },
    },
    '/api/v1/requests/{id}/respond': {
      post: {
        summary: 'NGO accepts or declines a request',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: { content: { 'application/json': { schema: { type: 'object', required: ['action'], properties: { action: { type: 'string', enum: ['accept', 'decline'] } } } } } },
        responses: { '200': { description: 'Request updated, donation status changed' } },
      },
    },
    '/api/v1/pickups/suggest/{donationId}': {
      get: { summary: 'Ranked volunteer suggestions for an accepted donation', parameters: [{ name: 'donationId', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Volunteers with score breakdown' } } },
    },
    '/api/v1/pickups/assign': {
      post: {
        summary: 'Assign a volunteer (auto-picks best match if volunteerId omitted)',
        requestBody: { content: { 'application/json': { schema: { type: 'object', required: ['donationId'], properties: { donationId: { type: 'string' }, volunteerId: { type: 'string' } } } } } },
        responses: { '201': { description: 'Assignment created with OSRM route' }, '409': { description: 'Conflict or invalid state' } },
      },
    },
    '/api/v1/pickups/mine': {
      get: { summary: 'Pickup tasks for the caller (role-aware)', responses: { '200': { description: 'Tasks with route + volunteer location' } } },
    },
    '/api/v1/pickups/{id}/status': {
      post: {
        summary: 'Advance a pickup task through its lifecycle (forward-only)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: { content: { 'application/json': { schema: { type: 'object', required: ['status'], properties: { status: { type: 'string' } } } } } },
        responses: { '200': { description: 'Updated task' }, '409': { description: 'Invalid transition' } },
      },
    },
    '/api/v1/pickups/{id}/reassign': {
      post: { summary: 'Admin-only volunteer reassignment', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Reassigned' } } },
    },
    '/api/v1/routing/route': {
      post: {
        summary: 'OSRM road route between two points (falls back to straight-line)',
        requestBody: { content: { 'application/json': { schema: { type: 'object', required: ['from', 'to'], properties: { from: { type: 'array', items: { type: 'number' } }, to: { type: 'array', items: { type: 'number' } } } } } } },
        responses: { '200': { description: 'Route with distance, duration, polyline, source flag' } },
      },
    },
    '/api/v1/routing/trip': {
      post: {
        summary: 'OSRM multi-stop trip',
        requestBody: { content: { 'application/json': { schema: { type: 'object', required: ['stops'], properties: { stops: { type: 'array', items: { type: 'array', items: { type: 'number' } } } } } } } },
        responses: { '200': { description: 'Trip route' } },
      },
    },
    '/api/v1/forecasts/demand/generate': {
      post: { summary: 'Generate demand forecast (admin/NGO)', responses: { '200': { description: 'Forecast + persisted predictions' } } },
    },
    '/api/v1/forecasts/surplus/generate': {
      post: { summary: 'Generate surplus forecast (admin/NGO)', responses: { '200': { description: 'Forecast + persisted predictions' } } },
    },
    '/api/v1/forecasts/summary': {
      get: { summary: 'Stored predictions + 30-day history', responses: { '200': { description: 'Forecast summary' } } },
    },
    '/api/v1/notifications/mine': {
      get: { summary: 'My notifications', parameters: [{ name: 'unread', in: 'query', schema: { type: 'string' } }], responses: { '200': { description: 'Notifications + unreadCount' } } },
    },
    '/api/v1/notifications/{id}/read': {
      post: { summary: 'Mark notification read', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Updated' } } },
    },
    '/api/v1/notifications/read-all': {
      post: { summary: 'Mark all notifications read', responses: { '200': { description: 'Updated' } } },
    },
    '/api/v1/admin/stats': {
      get: { summary: 'Admin dashboard headline stats (admin only)', responses: { '200': { description: 'Stats' }, '403': { description: 'Forbidden' } } },
    },
    '/api/v1/admin/analytics': {
      get: { summary: 'Admin chart data (admin only)', responses: { '200': { description: 'Analytics series' } } },
    },
    '/api/v1/admin/users': {
      get: { summary: 'List users (admin only)', parameters: [{ name: 'role', in: 'query', schema: { type: 'string' } }, { name: 'q', in: 'query', schema: { type: 'string' } }], responses: { '200': { description: 'Users' } } },
    },
    '/api/v1/admin/ngos': {
      get: { summary: 'List NGOs (admin only)', parameters: [{ name: 'status', in: 'query', schema: { type: 'string', enum: ['pending', 'verified', 'rejected'] } }], responses: { '200': { description: 'NGOs' } } },
    },
    '/api/v1/admin/ngos/{id}/verify': {
      patch: { summary: 'Set NGO verification status', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], requestBody: { content: { 'application/json': { schema: { type: 'object', required: ['status'], properties: { status: { type: 'string', enum: ['pending', 'verified', 'rejected'] } } } } } }, responses: { '200': { description: 'Updated' } } },
    },
    '/api/v1/admin/export/{dataset}': {
      get: { summary: 'CSV export (donations|users|feedback)', parameters: [{ name: 'dataset', in: 'path', required: true, schema: { type: 'string', enum: ['donations', 'users', 'feedback'] } }], responses: { '200': { description: 'CSV file', content: { 'text/csv': { schema: { type: 'string' } } } } } },
    },
  },
}
