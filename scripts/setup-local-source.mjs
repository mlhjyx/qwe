import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function rewriteConfig(sourcePath, targetPath, replacements) {
  if (!existsSync(targetPath))
    copyFileSync(sourcePath, targetPath)

  let content = readFileSync(targetPath, 'utf8')

  for (const [from, to] of replacements) {
    content = content.split(from).join(to)
  }

  writeFileSync(targetPath, content)
  console.log(`wrote ${targetPath}`)
}

function readAutoLoginToken() {
  try {
    return execFileSync(
      'docker',
      [
        'run',
        '--rm',
        '-v',
        'aitoearn_init-data:/data/init:ro',
        'busybox',
        'sh',
        '-c',
        'cat /data/init/token.txt 2>/dev/null || true',
      ],
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim()
  }
  catch {
    return ''
  }
}

function upsertEnvFile(filePath, updates) {
  mkdirSync(dirname(filePath), { recursive: true })

  const lines = existsSync(filePath)
    ? readFileSync(filePath, 'utf8').split(/\r?\n/)
    : []
  const seen = new Set()
  const legacyKeys = new Set(['NEXT_PUBLIC_AUTO_LOGIN_TOKEN'])
  const nextLines = lines.flatMap((line) => {
    const match = line.match(/^([A-Za-z_][A-Za-z0-9_]*)=/)
    if (!match)
      return [line]

    const key = match[1]
    if (legacyKeys.has(key))
      return []

    if (!(key in updates))
      return [line]

    seen.add(key)
    return [`${key}=${updates[key]}`]
  })

  for (const [key, value] of Object.entries(updates)) {
    if (!seen.has(key))
      nextLines.push(`${key}=${value}`)
  }

  while (nextLines.length > 0 && nextLines[nextLines.length - 1] === '')
    nextLines.pop()

  writeFileSync(filePath, `${nextLines.join('\n')}\n`)
}

const sharedReplacements = [
  ['host: redis', 'host: localhost'],
  ['mongodb://admin:password@mongodb:27017', 'mongodb://admin:password@localhost:27017'],
  ['http://rustfs.local:9000', 'http://localhost:9000'],
]

rewriteConfig(
  join(root, 'project/aitoearn-backend/apps/aitoearn-ai/config/config.yaml'),
  join(root, 'project/aitoearn-backend/apps/aitoearn-ai/config/local.config.yaml'),
  [
    ...sharedReplacements,
    ['http://aitoearn-server:3002', 'http://localhost:3002'],
  ],
)

rewriteConfig(
  join(root, 'project/aitoearn-backend/apps/aitoearn-server/config/config.yaml'),
  join(root, 'project/aitoearn-backend/apps/aitoearn-server/config/local.config.yaml'),
  [
    ...sharedReplacements,
    ['http://aitoearn-ai:3010', 'http://localhost:3010'],
  ],
)

const webEnvPath = join(root, 'project/aitoearn-web/.env.local')
const autoLoginToken = readAutoLoginToken()
const webEnvUpdates = {
  NEXT_PUBLIC_API_URL: 'http://localhost:7001/api',
  NEXT_PUBLIC_OSS_URL: 'http://localhost:9000/aitoearn',
  NEXT_PUBLIC_OSS_URL_PROXY: '/oss/',
}

if (autoLoginToken) {
  webEnvUpdates.AUTO_LOGIN_TOKEN = autoLoginToken
}

upsertEnvFile(webEnvPath, webEnvUpdates)

if (autoLoginToken) {
  console.log(`wrote ${webEnvPath} with AUTO_LOGIN_TOKEN from Docker init volume`)
}
else {
  console.log(`wrote ${webEnvPath}; AUTO_LOGIN_TOKEN not found, run aitoearn-init and rerun this script for auto-login`)
}

console.log('\nLocal source files are ready.')
