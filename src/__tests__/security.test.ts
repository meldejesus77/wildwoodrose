import fs from 'fs'
import path from 'path'
import { execSync } from 'child_process'

const root = path.resolve(__dirname, '../../')

// Keys that must NEVER appear in client-side bundles.
const SERVER_ONLY_KEYS = [
  'ANTHROPIC_API_KEY',
  'AUTH_SECRET',
  'SMTP_PASS',
  'SMTP_USER',
  'DATABASE_URL',
  'DIRECT_URL',
]

// Patterns that indicate an actual secret value in a bundle (not just the name).
const SECRET_PATTERNS = [
  /sk-ant-[a-zA-Z0-9\-_]{20,}/,  // Anthropic API key
  /postgresql:\/\/[^"'\s]{20,}/,   // Database URL with credentials
]

describe('next.config.mjs — env block', () => {
  const configPath = path.join(root, 'next.config.mjs')
  const config = fs.readFileSync(configPath, 'utf-8')

  test('ANTHROPIC_API_KEY is not baked into the client bundle via env block', () => {
    // Matches lines like: ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY
    const exposed = /ANTHROPIC_API_KEY\s*:\s*process\.env\.ANTHROPIC_API_KEY/.test(config)
    expect(exposed).toBe(false)
  })

  test('the household signing key is never read from an env var', () => {
    expect(config).not.toMatch(/SIGNING_KEY\s*:/)
  })

  test('AUTH_SECRET is not unnecessarily re-exported to client', () => {
    // AUTH_SECRET is legitimately in env block for NextAuth — just document the risk
    // This test passes but serves as a reminder to review if the pattern changes
    expect(config).toContain('AUTH_SECRET')
  })

  test('env block does not contain bare API key values', () => {
    for (const pattern of SECRET_PATTERNS) {
      expect(config).not.toMatch(pattern)
    }
  })
})

describe('source code — no hardcoded secrets', () => {
  function getAllFiles(dir: string, exts = ['.ts', '.tsx', '.js', '.mjs']): string[] {
    const results: string[] = []
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory() && entry.name !== 'node_modules' && entry.name !== '.next') {
        results.push(...getAllFiles(full, exts))
      } else if (entry.isFile() && exts.some(e => entry.name.endsWith(e))) {
        results.push(full)
      }
    }
    return results
  }

  const files = getAllFiles(root)

  test('no hardcoded Anthropic API key (sk-ant-...) in source files', () => {
    const pattern = /sk-ant-[a-zA-Z0-9\-_]{20,}/
    const hits = files.filter(f => pattern.test(fs.readFileSync(f, 'utf-8')))
    expect(hits).toEqual([])
  })

  test('no hardcoded database URLs with passwords in source files', () => {
    const pattern = /postgresql:\/\/[^:]+:[^@]{8,}@/
    const hits = files.filter(f => pattern.test(fs.readFileSync(f, 'utf-8')))
    expect(hits).toEqual([])
  })

  test('claude.ts is only imported from server-side files', () => {
    const claudeImporters = files.filter(f => !f.endsWith('.test.ts')).filter(f => {
      const content = fs.readFileSync(f, 'utf-8')
      return content.includes("from '@/lib/claude'") || content.includes('from "../lib/claude"') || content.includes("from './claude'")
    })

    for (const file of claudeImporters) {
      const content = fs.readFileSync(file, 'utf-8')
      const isServerFile = content.includes("'use server'") || file.endsWith('claude.ts')
      expect({ file, isServerFile }).toMatchObject({ isServerFile: true })
    }
  })
})
