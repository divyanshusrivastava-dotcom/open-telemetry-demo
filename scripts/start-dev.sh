#!/usr/bin/env bash
set -euo pipefail

# start-dev.sh
# - starts docker-compose (Collector + Jaeger)
# - waits for OTLP HTTP endpoint (4318)
# - starts the Node app in OTLP mode and writes logs to otel-server.log

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "Starting Jaeger + OpenTelemetry Collector (docker-compose up -d)..."
docker-compose up -d

# Wait for Collector OTLP HTTP endpoint to be available
COLLECTOR_URL="${OTEL_COLLECTOR_TRACES_URL:-http://localhost:4318/v1/traces}"
HEALTH_URL="${COLLECTOR_URL%/v1/traces}/"

echo "Waiting for Collector at ${HEALTH_URL} (timeout 60s)..."
for i in {1..60}; do
  if curl -sS --fail "$HEALTH_URL" >/dev/null 2>&1; then
    echo "Collector is up"
    break
  fi
  if [ "$i" -eq 60 ]; then
    echo "Timed out waiting for Collector at ${HEALTH_URL}. Continuing but exports may fail." >&2
  fi
  sleep 1
done

# Start Node app in OTLP (default) mode, write logs to otel-server.log
LOGFILE="otel-server.log"
export OTEL_EXPORTER="${OTEL_EXPORTER:-otlp}"
export OTEL_SERVICE_NAME="${OTEL_SERVICE_NAME:-winston-app}"

echo "Starting Node app in OTLP mode (logs -> ${LOGFILE})"
nohup sh -c "node index.js" > "$LOGFILE" 2>&1 &
APP_PID=$!

sleep 0.4

cat <<EOF
Started Node app (PID: ${APP_PID}).
- Jaeger UI: http://localhost:16686
- Collector OTLP HTTP: http://localhost:4318
- App logs: ${ROOT_DIR}/${LOGFILE}

To follow logs: tail -f ${LOGFILE}
To stop: docker-compose down && kill ${APP_PID} (or use pkill -f 'node .*index.js')
EOF

exit 0
