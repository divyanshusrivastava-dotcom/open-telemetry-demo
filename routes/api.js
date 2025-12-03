// routes/api.js
const express = require('express');
const router = express.Router();


// simple health route with an explicit span to demonstrate tracing
const { trace } = require('@opentelemetry/api');
const tracer = trace.getTracer('demo-tracer');
const logger = require('../logger');

router.get('/health', (req, res) => {
	const span = tracer.startSpan('health-handler');
	try {
		span.setAttribute('http.method', 'GET');
		span.setAttribute('http.route', '/api/health');

		// Log trace id so it's visible in the console for demos
		try {
			const ctx = span.spanContext ? span.spanContext() : null;
			if (ctx && ctx.traceId) {
				logger.info('health-handler span', { traceId: ctx.traceId });
			}
		} catch (e) {
			// ignore logging errors
		}

		res.json({ status: 'ok', time: new Date().toISOString() });
	} finally {
		span.end();
	}
});


// example POST route echoing body
router.post('/echo', (req, res) => {
res.json({ youSent: req.body });
});


module.exports = router;