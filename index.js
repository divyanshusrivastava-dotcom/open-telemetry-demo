// Main application entry
'use strict';

require('dotenv').config();
// initialize OpenTelemetry (optional)
try { require('./otel'); } catch (e) { /* otel optional during local dev */ }

const express = require('express');
const morgan = require('morgan');
const logger = require('./logger');
const apiRouter = require('./routes/api');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();
const { trace } = require('@opentelemetry/api');
const tracer = trace.getTracer('demo-tracer');

app.use(morgan('dev'));
app.use(express.json());

app.use('/api', apiRouter);

app.get('/', (req, res) => {
  const span = tracer.startSpan('root-handler');
  try {
    logger.info('Handling request to root endpoint');
    res.json({ message: 'Hello World' });
  } finally {
    span.end();
  }
});

app.get('/error', (req, res) => {
  logger.error('Simulated error occurred', { userId: 123, endpoint: '/error' });
  res.status(500).json({ error: 'Something went wrong' });
});

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  logger.info(`Server listening on port ${PORT}`);
});


//commands to run the server and test tracing/logging
// pkill -f "node .*index.js" || true

// nohup sh -c "OTEL_EXPORTER=console node index.js" > otel-server.log 2>&1 & echo $!

// sleep 0.5; curl -sS http://localhost:3000/api/health -w "\nHTTP_STATUS:%{http_code}\n"

// sed -n '1,260p' otel-server.log

// sed -n '260,520p' otel-server.log
