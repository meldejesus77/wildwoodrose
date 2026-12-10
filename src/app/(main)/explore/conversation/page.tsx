import { redirect } from 'next/navigation';

// The Conversation app (Elements Map) is a static page in public/explore/conversation/.
// A next.config rewrite to it 404s on Amplify, so the short address redirects to the file
// instead (same as the Spelling Bee).
export default function ConversationRedirect() {
  redirect('/explore/conversation/index.html');
}
