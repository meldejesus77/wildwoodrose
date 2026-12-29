/**
 * @jest-environment node
 */
import { POST } from './route';

it('refuses new accounts', async () => {
  expect((await POST()).status).toBe(403);
});
