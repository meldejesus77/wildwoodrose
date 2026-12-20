'use client'

export default function DevError({ error }: { error: Error }) {
  return (
    <div style={{ padding: 32, fontFamily: 'monospace' }}>
      <h2>Error on /dev</h2>
      <pre style={{ whiteSpace: 'pre-wrap', color: 'red' }}>{error.message}</pre>
      <pre style={{ whiteSpace: 'pre-wrap', fontSize: 12, color: '#666' }}>{error.stack}</pre>
    </div>
  )
}
