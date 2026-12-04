const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  getPublicReportByToken,
  getPublicReportPhoto,
  renderReportPage
} = require('../controllers/publicReportController');

const publicReportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    message: 'Too many requests for this report. Please try again later.'
  }
});

const apiRouter = express.Router();
apiRouter.use(publicReportLimiter);
apiRouter.get('/:token', getPublicReportByToken);
apiRouter.get('/:token/photo/:index', getPublicReportPhoto);

const pageRouter = express.Router();
pageRouter.use(publicReportLimiter);
pageRouter.get('/:token', renderReportPage);

module.exports = {
  publicReportApiRouter: apiRouter,
  publicReportPageRouter: pageRouter
};

