import { redirect } from 'next/navigation';

// The game is a static page in public/. A next.config rewrite to it 404s on
// Amplify, so the short address redirects to the file instead.
export default function SpellingBeeRedirect() {
  redirect('/josefina/spelling-bee/index.html');
}
