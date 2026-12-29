import 'server-only';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';

// Sends email through Amazon SES. There is no email password: the server uses the role
// attached to the main branch in Amplify, which can only send from this one address.
// While the AWS account is in the SES sandbox, it can only send to addresses confirmed
// in SES, and at most 200 emails a day.
const FROM = 'no-reply@wildwoodrose.org';

const ses = new SESv2Client({ region: 'us-east-1', maxAttempts: 2 });

export async function sendMail(to: string, subject: string, text: string, html: string) {
  await ses.send(new SendEmailCommand({
    FromEmailAddress: `Wildwoodrose <${FROM}>`,
    Destination: { ToAddresses: [to] },
    Content: {
      Simple: {
        Subject: { Data: subject, Charset: 'UTF-8' },
        Body: { Text: { Data: text, Charset: 'UTF-8' }, Html: { Data: html, Charset: 'UTF-8' } },
      },
    },
  }));
}
