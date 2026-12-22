FROM node:24-bookworm-slim AS frontend
WORKDIR /app
COPY package*.json tsconfig.json ./
RUN npm ci --ignore-scripts
COPY web web
COPY evaluation/holdout.json evaluation/benchmark.json evaluation/results.json evaluation/semantic.json evaluation/
COPY Studio.json assets.mjs ./
RUN npm run build

FROM python:3.13-slim-bookworm
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends curl libgomp1 && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
RUN useradd --create-home worker && chown worker /app
USER worker
COPY fetch_model.py .
RUN python fetch_model.py
COPY components components
COPY web/roles.json web/roles.json
COPY Studio.json agents.py integrations.py knowledge.py triage_mcp.py studio.py detox.py vectors.py linear_client.py server.py ./
COPY --from=frontend /app/dist dist
EXPOSE 8018
HEALTHCHECK --interval=15s --timeout=5s --start-period=45s CMD curl -fsS http://127.0.0.1:8018/api/status || exit 1
CMD ["python","-m","uvicorn","server:app","--host","0.0.0.0","--port","8018"]
