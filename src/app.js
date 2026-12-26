'use strict';

const express = require('express');
const { createMatchesRouter } = require('./routes/matches');
const { createSignupRouter } = require('./routes/signup');
const { createSwipesRouter } = require('./routes/swipes');
const { createAuthMiddleware } = require('./middleware/auth');
const { createMatchesController } = require('./controllers/matchesController');
const { createSignupController } = require('./controllers/signupController');
const { createSwipesController } = require('./controllers/swipesController');
const { notFoundHandler, errorHandler } = require('./middleware/errors');
const { cors } = require('./middleware/cors');

/**
 * Build the Express app. Tests can inject `verifyIdToken` and the services.
 * All wiring happens here: route -> middleware -> controller -> service -> repository.
 */
function createApp({ verifyIdToken, matchesService, signupService, swipeService } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors);
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  const authMiddleware = createAuthMiddleware({ verifyIdToken });

  app.use('/signup', createSignupRouter(authMiddleware, createSignupController({ signupService })));
  app.use('/swipes', createSwipesRouter(authMiddleware, createSwipesController({ swipeService })));
  app.use('/matches', createMatchesRouter(authMiddleware, createMatchesController({ matchesService })));

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
