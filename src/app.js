'use strict';

const express = require('express');
const swaggerUi = require('swagger-ui-express');
const openapiDocument = require('../openapi.json');
const { createMatchesRouter } = require('./routes/matches');
const { createSignupRouter } = require('./routes/signup');
const { createSwipesRouter } = require('./routes/swipes');
const { createCloudinaryRouter } = require('./routes/cloudinary');
const { createAuthMiddleware } = require('./middleware/auth');
const { createCloudinaryController } = require('./controllers/cloudinaryController');
const { createMatchesController } = require('./controllers/matchesController');
const { createSignupController } = require('./controllers/signupController');
const { createSwipesController } = require('./controllers/swipesController');
const { notFoundHandler, errorHandler } = require('./middleware/errors');
const { cors } = require('./middleware/cors');
const { createDependencies } = require('./dependencies');

/**
 * Build the Express app. Tests can inject `verifyIdToken` and `services`.
 * All wiring happens here: route -> middleware -> controller -> service -> repository.
 */
function createApp({ verifyIdToken, services = createDependencies() } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors);
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.get('/openapi.json', (req, res) => {
    res.json(openapiDocument);
  });
  app.use(
    '/docs',
    swaggerUi.serve,
    swaggerUi.setup(openapiDocument, {
      customSiteTitle: 'Kindred API Docs',
      swaggerOptions: { persistAuthorization: true },
    }),
  );

  const authMiddleware = createAuthMiddleware({ verifyIdToken });

  app.use('/signup', createSignupRouter(authMiddleware, createSignupController({ signupService: services.signup })));
  app.use('/swipes', createSwipesRouter(authMiddleware, createSwipesController({ swipeService: services.swipe })));
  app.use('/matches', createMatchesRouter(authMiddleware, createMatchesController({ matchesService: services.matches })));
  app.use(
    '/api/cloudinary',
    createCloudinaryRouter(
      authMiddleware,
      createCloudinaryController({ cloudinaryService: services.cloudinary }),
    ),
  );

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
