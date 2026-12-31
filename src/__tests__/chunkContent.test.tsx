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
