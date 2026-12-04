const Report = require('../models/Report');
const r2Service = require('../services/r2Service');
const { renderPublicErrorPage, renderPublicReportPage } = require('../views/publicReportPage');

const TOKEN_REGEX = /^[A-Za-z0-9_-]{16,64}$/;

function sanitizePublicReport(report, token) {
  const photoCount = Math.max(
    Array.isArray(report.photoKeys) ? report.photoKeys.length : 0,
    Array.isArray(report.photos) ? report.photos.length : 0
  );
  const photoUrls = Array.from({ length: photoCount }, (_, idx) => `/api/public/reports/${token}/photo/${idx}`);

  return {
    ref: report.ref,
    code: report.signCode || report.code,
    created: report.created,
    submitted: report.submitted,
    updated: report.updated || null,
    client: report.client,
    suburb: report.suburb,
    street: report.street,
    from: report.from || '',
    to: report.to || '',
    side: report.side || '',
    address: report.address || '',
    gps: report.gps || '',
    gpsCoords: report.gpsCoords || null,
    notes: report.notes || '',
    signs: (report.signs || []).map((s) => ({
      type: s.type,
      conds: (s.conds || []).map((c) => ({
        rule: c.rule,
        custom: c.custom || '',
        speed: c.speed || '',
        arrow: c.arrow || '',
        day: c.day || '',
        days: Array.isArray(c.days) ? c.days : [],
        dayText: c.dayText || '',
        time: c.time || '',
        timeText: c.timeText || '',
        start: c.start || '',
        end: c.end || ''
      }))
    })),
    photos: photoUrls
  };
}

async function lookupToken(token) {
  if (!token || !TOKEN_REGEX.test(token)) {
    return { error: { status: 400, title: 'Invalid QR Link', message: 'The scanned QR code link is malformed.' } };
  }
  const report = await Report.findOne({ qrToken: token }).lean();
  if (!report) {
    return { error: { status: 404, title: 'Report Not Found', message: 'No report matches this QR code link.' } };
  }
  if (report.qrTokenRevoked) {
    return { error: { status: 403, title: 'Access Revoked', message: 'QR access for this report has been revoked.' } };
  }
  return { report };
}

const getPublicReportByToken = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { report, error } = await lookupToken(token);
    if (error) {
      return res.status(error.status).json({
        success: false,
        message: error.message
      });
    }
    return res.json({
      success: true,
      data: sanitizePublicReport(report, token)
    });
  } catch (err) {
    next(err);
  }
};

const getPublicReportPhoto = async (req, res, next) => {
  try {
    const { token, index } = req.params;
    const idx = Number.parseInt(index, 10);
    if (!Number.isInteger(idx) || idx < 0) {
      return res.status(400).json({ success: false, message: 'Invalid photo index' });
    }

    const { report, error } = await lookupToken(token);
    if (error) {
      return res.status(error.status).json({ success: false, message: error.message });
    }

    if (Array.isArray(report.photoKeys) && report.photoKeys[idx]) {
      const { stream, contentType, contentLength } = await r2Service.getFileStream(report.photoKeys[idx]);
      res.setHeader('Content-Type', contentType || 'image/jpeg');
      res.setHeader('Cache-Control', 'private, max-age=300');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      return stream.pipe(res);
    }

    const rawPhoto = Array.isArray(report.photos) ? report.photos[idx] : null;
    if (typeof rawPhoto === 'string' && rawPhoto.startsWith('data:image/')) {
      const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(rawPhoto);
      if (match) {
        const buf = Buffer.from(match[2], 'base64');
        res.setHeader('Content-Type', match[1]);
        res.setHeader('Cache-Control', 'private, max-age=300');
        return res.send(buf);
      }
    }

    return res.status(404).json({ success: false, message: 'Photo not found' });
  } catch (err) {
    next(err);
  }
};

const renderReportPage = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { report, error } = await lookupToken(token);

    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline';"
    );

    if (error) {
      return res.status(error.status).type('html').send(
        renderPublicErrorPage({
          statusCode: error.status,
          title: error.title,
          message: error.message
        })
      );
    }

    const safeReport = sanitizePublicReport(report, token);
    return res.status(200).type('html').send(renderPublicReportPage(safeReport, safeReport.photos));
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getPublicReportByToken,
  getPublicReportPhoto,
  renderReportPage
};

