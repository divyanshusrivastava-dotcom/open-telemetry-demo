// routes/api.js
const express = require('express');
const router = express.Router();


// simple health route with an explicit span to demonstrate tracing
const { trace } = require('@opentelemetry/api');
const tracer = trace.getTracer('demo-tracer');

router.get('/health', (req, res) => {
	const span = tracer.startSpan('health-handler');
	try {
		span.setAttribute('http.method', 'GET');
		span.setAttribute('http.route', '/api/health');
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