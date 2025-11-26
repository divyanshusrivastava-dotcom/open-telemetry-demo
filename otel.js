// otel.js
'use strict';

const { NodeSDK } = require('@opentelemetry/sdk-node');
const { getNodeAutoInstrumentations } = require('@opentelemetry/auto-instrumentations-node');
const { WinstonInstrumentation } = require('@opentelemetry/instrumentation-winston');

const { BatchSpanProcessor, SimpleSpanProcessor, ConsoleSpanExporter } = require('@opentelemetry/sdk-trace-base');
const { OTLPTraceExporter } = require('@opentelemetry/exporter-trace-otlp-http');

const { LoggerProvider, BatchLogRecordProcessor, ConsoleLogRecordExporter } = require('@opentelemetry/sdk-logs');
const { OTLPLogExporter } = require('@opentelemetry/exporter-logs-otlp-http');
const logsAPI = require('@opentelemetry/api-logs');

const { Resource } = require('@opentelemetry/resources');
const { SemanticResourceAttributes } = require('@opentelemetry/semantic-conventions');

// decide exporter mode: 'console' shows spans/logs in terminal, otherwise send to OTLP collector
const useConsole = (process.env.OTEL_EXPORTER || '').toLowerCase() === 'console';

const resource = new Resource({
  [SemanticResourceAttributes.SERVICE_NAME]: process.env.OTEL_SERVICE_NAME || 'winston-app',
});

// configure OTLP endpoints (HTTP) with sensible defaults for local collector
const tracesUrl = process.env.OTEL_COLLECTOR_TRACES_URL || process.env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT || process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://localhost:4318/v1/traces';
const logsUrl = process.env.OTEL_COLLECTOR_LOGS_URL || process.env.OTEL_EXPORTER_OTLP_LOGS_ENDPOINT || process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://localhost:4318/v1/logs';

// Logs pipeline
const logExporter = useConsole ? new ConsoleLogRecordExporter() : new OTLPLogExporter({ url: logsUrl });
const loggerProvider = new LoggerProvider({ resource });
loggerProvider.addLogRecordProcessor(new BatchLogRecordProcessor(logExporter));
logsAPI.logs.setGlobalLoggerProvider(loggerProvider);

// Traces pipeline
const traceExporter = useConsole ? new ConsoleSpanExporter() : new OTLPTraceExporter({ url: tracesUrl });
const spanProcessors = useConsole ? [new SimpleSpanProcessor(traceExporter)] : [new BatchSpanProcessor(traceExporter)];

const sdk = new NodeSDK({
  resource,
  spanProcessors,
  instrumentations: [
    getNodeAutoInstrumentations(),
    new WinstonInstrumentation({
      disableLogCorrelation: false,
      disableLogSending: false,
    }),
  ],
});

const maybeStart = sdk.start();
if (maybeStart && typeof maybeStart.catch === 'function') {
  maybeStart.catch(err => {
    console.error('Error starting OpenTelemetry SDK', err);
  });
}

process.on('SIGTERM', () => {
  sdk.shutdown().finally(() => process.exit(0));
});
