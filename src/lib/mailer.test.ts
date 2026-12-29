/**
 * @jest-environment node
 */
const send = jest.fn();
jest.mock('server-only', () => ({}), { virtual: true });
jest.mock('@aws-sdk/client-sesv2', () => ({
  SESv2Client: jest.fn(() => ({ send: (c: unknown) => send(c) })),
  SendEmailCommand: jest.fn((input: unknown) => ({ input })),
}));
import { sendMail } from './mailer';

it('sends from the one allowed address to one person', async () => {
  await sendMail('jo@example.com', 'Hi', 'text', '<p>html</p>');
  const { input } = send.mock.calls[0][0];
  expect(input.FromEmailAddress).toBe('Wildwoodrose <no-reply@wildwoodrose.org>');
  expect(input.Destination).toEqual({ ToAddresses: ['jo@example.com'] });
});
