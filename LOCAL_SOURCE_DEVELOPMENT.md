# AiToEarn Local Source Development

这个仓库当前有两条不同路径：

- Docker 自托管基线：跑 Docker Hub 镜像，用来确认系统能启动。
- 本地源码开发：前端、AI 服务、主后端在本机跑源码，MongoDB、Redis、RustFS 继续用 Docker。

注意：当前 `v2.5.0` / `main` 的 Docker 部署已经改为挂载 `config.yaml`，本地源码开发仍生成 `local.config.yaml` 给 Nx 的 `serve:local` 使用。

## 1. 先准备基础设施

```bash
docker compose up -d mongodb redis rustfs mongodb-rs-init rustfs-init aitoearn-init
```

如果之前启动过完整 Docker 镜像栈，先停掉镜像版前端和后端，释放 `3002`、`3010`、`8080`、`7001`、`9000`：

```bash
docker compose stop aitoearn-web aitoearn-server aitoearn-ai nginx
docker compose -f docker-compose.source-proxy.yml up -d
```

`docker-compose.source-proxy.yml` 会启动一个源码开发代理：

- `http://localhost:8080` -> 本机源码前端 `localhost:3000`
- `http://localhost:7001/api` -> 本机源码后端 `localhost:3002` 和 `localhost:3010`
- `http://localhost:9000` -> Docker 里的 RustFS

## 2. 生成本地源码配置

```bash
node scripts/setup-local-source.mjs
```

它会生成这些被 git 忽略的本地文件：

- `project/aitoearn-backend/apps/aitoearn-ai/config/local.config.yaml`
- `project/aitoearn-backend/apps/aitoearn-server/config/local.config.yaml`
- `project/aitoearn-web/.env.local`

如果 `aitoearn-init` 已经成功运行，脚本还会从 Docker 卷 `aitoearn_init-data` 读取管理员自动登录 token，并写入 `project/aitoearn-web/.env.local` 的 `AUTO_LOGIN_TOKEN`。这样源码前端启动后会和 Docker 镜像模式一样自动登录。
脚本也会写入本地 OSS 变量：`NEXT_PUBLIC_OSS_URL=http://localhost:9000/aitoearn`、`NEXT_PUBLIC_OSS_URL_PROXY=/oss/`，否则新版 `next.config.mjs` 的 rewrites 会因为缺少 OSS 地址启动失败。

如果删除或重建了 Docker volume，需要重新运行：

```bash
docker compose up -d aitoearn-init
node scripts/setup-local-source.mjs
```

## 3. 启动前端源码

```bash
cd project/aitoearn-web
pnpm install
pnpm dev:local
```

前端源码默认跑在 `http://localhost:3000`。也可以通过源码代理访问 `http://localhost:8080` 或 `http://localhost:7001`。如果 `.env.local` 中存在 `AUTO_LOGIN_TOKEN`，打开页面会自动进入本地管理员账号。

## 4. 启动后端源码

当前后端 `package.json` 指定 `pnpm@10.33.0`。如果本机没有 Corepack，可以先用现有 pnpm 尝试安装；如果锁文件版本不兼容，再安装 pnpm 10：

```bash
cd project/aitoearn-backend
pnpm install
pnpm nx serve aitoearn-ai
pnpm nx serve aitoearn-server
```

两个服务分别监听：

- AI 服务：`http://localhost:3010/health`
- 主后端：`http://localhost:3002/health`

## 5. 只改前端时的简单模式

如果暂时只改前端，可以继续使用 Docker 镜像版后端：

```bash
docker compose up -d
cd project/aitoearn-web
pnpm install
pnpm dev:local
```

这种模式下：

- 源码前端：`http://localhost:3000`
- 镜像版完整站点：`http://localhost:8080`
- 镜像版前端直连：`http://localhost:3001`

## 6. 当前前端版本判断

截至远端 `v2.5.0` / `3140363c fix(web): keep auto login session`，公开源码最新入口已经回到默认 `main` 分支。v2.5.0 同步了 2.5 开源版前后端能力，Docker 部署改为通过挂载的 `config.yaml` 管理后端和 AI 服务配置，并增加 Server Relay / AI Relay 的配置管理。官方站点仍应作为产品参考面，二次开发以当前公开 release/tag 源码为准。
