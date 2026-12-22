#!/usr/bin/env node
/**
 * Post-build security check: scans compiled client JS chunks for secret patterns.
 * Run after `next build` via: node scripts/check-bundle-secrets.js
 * Returns exit code 1 if any secrets are found.
 */

const fs = require('fs')
const path = require('path')

const CLIENT_CHUNKS_DIR = path.resolve(__dirname, '../.next/static/chunks')

const PATTERNS = [
  { name: 'Anthropic API key', regex: /sk-ant-[a-zA-Z0-9\-_]{20,}/ },
  { name: 'PostgreSQL URL with password', regex: /postgresql:\/\/[^:]+:[^@]{8,}@/ },
  { name: 'Generic bearer token', regex: /Bearer\s+[a-zA-Z0-9\-_]{32,}/ },
]

if (!fs.existsSync(CLIENT_CHUNKS_DIR)) {
  console.error('❌  .next/static/chunks not found — run `next build` first')
  process.exit(1)
}

function walk(dir) {
  const results = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) results.push(...walk(full))
    else if (entry.name.endsWith('.js')) results.push(full)
  }
  return results
}

const files = walk(CLIENT_CHUNKS_DIR)
let found = false

for (const file of files) {
  const content = fs.readFileSync(file, 'utf-8')
  for (const { name, regex } of PATTERNS) {
    if (regex.test(content)) {
      console.error(`❌  SECRET FOUND in client bundle: ${name}`)
      console.error(`    File: ${path.relative(process.cwd(), file)}`)
      found = true
    }
  }
}

if (found) {
  console.error('\nBuild contains exposed secrets. Do not deploy.')
  process.exit(1)
} else {
  console.log(`✅  No secrets found in ${files.length} client chunks.`)
}
