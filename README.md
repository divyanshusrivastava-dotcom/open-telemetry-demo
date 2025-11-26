# Demo Tracking App — OTLP Collector + Jaeger

This repository is a small Express app instrumented with OpenTelemetry. The project includes two modes for exporting telemetry:

- `console` mode: print spans & logs to the terminal (`OTEL_EXPORTER=console`).
- `otlp` mode: send traces and logs to an OpenTelemetry Collector which forwards to Jaeger (default/production-like).

This README shows how to run a local Collector + Jaeger with Docker Compose and how to start the app to send traces to Jaeger.

---

**Files of interest**
- `index.js` — main Express app (loads `otel.js`).
- `otel.js` — OpenTelemetry bootstrap (Console + OTLP exporters supported).
- `otel-collector-config.yaml` — Collector config (OTLP receiver, Jaeger exporter).
- `docker-compose.yml` — brings up Jaeger + OpenTelemetry Collector.
- `otel-server.log` — (generated) server output when run via `nohup` in examples.

---

**1) Start the Collector + Jaeger (Docker Compose)**

Run from the repository root:

```bash
docker-compose up -d
```

This will start two containers:
- Jaeger UI: http://localhost:16686
- Collector OTLP HTTP: http://localhost:4318
- Collector OTLP gRPC: localhost:4317

Check container logs if needed:

```bash
docker-compose logs -f otel-collector
docker-compose logs -f jaeger
```

**2) Start the Node app and send traces to the Collector**

By default `otel.js` uses OTLP HTTP endpoint `http://localhost:4318/v1/traces` and `http://localhost:4318/v1/logs` when not in console mode.

Start the app (OTLP mode):

```bash
# default (OTLP) mode
node index.js

# or explicitly set exporter
OTEL_EXPORTER=otlp node index.js
```

If you prefer to watch console-exported traces instead of sending to Collector, use:

```bash
OTEL_EXPORTER=console node index.js
```

**3) Generate a trace**

Hit the root endpoint to generate spans (the app has `GET /`):

```bash
curl http://localhost:3000/
```

**4) View traces in Jaeger UI**

- Open: http://localhost:16686
- In the Service dropdown pick the `service.name` used by your app (by default `winston-app`; override with `OTEL_SERVICE_NAME` env var).
- Click `Find Traces` and inspect a recent trace.
- You will see spans such as:
  - `GET /` (HTTP server span)
  - `request handler - /` (express request handler)
  - `middleware - logger`, `middleware - jsonParser` (auto-instrumented middleware)
  - `root-handler` (manual span we added)
- Span durations, attributes (http.method, http.status_code, http.url), and parent/child relationships will be visible.

**5) Trace path summary**

1. Client (curl) sends HTTP request.
2. Node app auto-instrumentation creates a top-level HTTP span (root of trace).
3. Express instrumentation creates spans for middleware and request handler.
4. Manual spans created by the app appear within the same trace.
5. Node SDK exports spans via OTLP HTTP to the Collector.
6. Collector forwards traces to Jaeger.
7. Jaeger stores and displays traces in the UI.

**6) Environment variables & customization**
- `OTEL_EXPORTER`: `console` or `otlp` (default). When `console` spans/logs are printed to server terminal.
- `OTEL_SERVICE_NAME` (or set in `otel.js` resource): sets `service.name` shown in Jaeger.
- `OTEL_COLLECTOR_TRACES_URL` / `OTEL_COLLECTOR_LOGS_URL`: override Collector endpoints (fallback: `http://localhost:4318/v1/traces`).
- `PORT`: server listen port (default `3000`).

**7) Troubleshooting tips**
- If no service appears in Jaeger UI:
  - Confirm Collector is running: `curl http://localhost:4318/v1/` (should respond or show endpoints).
  - Confirm app is exporting to collector: check app logs for OTLP exporter errors.
  - Ensure firewall/port conflicts do not block 4318 or 16686.
- If traces appear incomplete:
  - Check sampling config (default SDK may sample all traces locally).
  - Ensure `otel.js` was initialized early (we `require('./otel')` in `index.js`).

**8) Next steps / enhancements**
- Configure TLS/auth for OTLP endpoints in production.
- Add more meaningful span attributes (user id, request ids, DB spans).
- Forward logs to a log backend and correlate with traces via `trace_id`.
- Use `BatchSpanProcessor` + exporter tuning for production throughput.

---

If you want, I can add a small script file `scripts/start-dev.sh` that:
- starts `docker-compose up -d`,
- starts the node app in background, and
- opens the Jaeger UI in your browser (if your environment supports it).

Tell me if you'd like that and whether to create it now.