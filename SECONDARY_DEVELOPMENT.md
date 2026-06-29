# AiToEarn Secondary Development Baseline

This branch is for local secondary development from the latest public upstream release:

```text
v2.5.0 / origin/main
3140363c fix(web): keep auto login session
5e9dd1fd fix(web): fix pnpm build config
e3abc458 feat: sync open-source 2.5 updates (#566)
e88aa14e Update README.md
```

As of 2026-06-26, the public repository default branch is again the newest public development surface. `v2.5.0` points at `origin/main` commit `3140363c` and should be the local secondary-development baseline.

## Recommended Workflow

1. Start only the shared Docker infrastructure:

```bash
docker compose up -d mongodb redis rustfs mongodb-rs-init rustfs-init aitoearn-init
docker compose -f docker-compose.source-proxy.yml up -d
```

2. Generate ignored local config files:

```bash
node scripts/setup-local-source.mjs
```

3. Run the backend and web source locally:

```bash
cd project/aitoearn-backend
pnpm install
pnpm nx serve aitoearn-ai
pnpm nx serve aitoearn-server

cd project/aitoearn-web
pnpm install
pnpm dev:local
```

For local source development, use [LOCAL_SOURCE_DEVELOPMENT.md](./LOCAL_SOURCE_DEVELOPMENT.md). It documents the current `config.yaml` / `local.config.yaml` split, plus the source proxy needed when backend services run on the host instead of inside Docker.

## Useful Local Endpoints

```text
Source web through proxy:     http://localhost:8080
Source web/API proxy alias:   http://localhost:7001
Source web direct:            http://localhost:3000
Server service direct:        http://localhost:3002
AI service direct:            http://localhost:3010
RustFS/S3 proxy:              http://localhost:9000
RustFS console/API port:      http://localhost:9001
```

## Development Notes

- Prefer changing one service at a time.
- For frontend work, you can either keep `aitoearn-server` and `aitoearn-ai` in Docker or run them from source. For full secondary development, prefer source.
- For backend work, stop the corresponding container and run that service from source against the same Docker dependencies.
- The live site at `https://aitoearn.ai` includes production data and can still differ by feature flags/config, so treat it as product reference rather than proof that a local source branch is stale.

## Latest Frontend Status

As of 2026-06-26, `v2.5.0` is the newest public source release. It includes the open-source 2.5 frontend/backend sync, Relay configuration management, Docker `config.yaml` deployment flow, and the auto-login session fix.

Practical choices:

1. Continue secondary development on `v2.5.0` / `origin/main`.
2. Compare specific pages against `aitoearn.ai` after login and port any remaining differences deliberately.
3. Ask upstream maintainers whether production-only feature flags or private config explain any remaining mismatch.
