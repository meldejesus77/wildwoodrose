import { render } from '@testing-library/react'
import { MantineProvider } from '@mantine/core'
import { ChunkContent } from '@/app/dev/[slug]/ChunksViewer'

beforeAll(() => {
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} })) as any
})

it('keeps counting after a code block, and starts again in a new list', () => {
  const content = '1. Open Docker\n2. Run this:\n\n```\nstart.sh\n```\n\n3. Wait\n4. Sign in\n\n**Next**\n\n1. Open the menu'
  const { container } = render(<MantineProvider><ChunkContent content={content} /></MantineProvider>)
  expect(Array.from(container.querySelectorAll('ol')).map((ol) => ol.start)).toEqual([1, 3, 1])
  expect(container.querySelector('pre')?.textContent).toBe('start.sh')
})

it('turns web links into links that open in a new tab, and leaves other addresses as text', () => {
  const content = 'Open [the dashboard](http://localhost:5601) or [this](javascript:alert)'
  const { container } = render(<MantineProvider><ChunkContent content={content} /></MantineProvider>)
  const links = container.querySelectorAll('a')
  expect(links).toHaveLength(1)
  expect(links[0].getAttribute('href')).toBe('http://localhost:5601')
  expect(links[0].target).toBe('_blank')
})
