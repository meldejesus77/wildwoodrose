import { auth } from '@/lib/auth';
import { redirect } from 'next/navigation';

export const metadata = { title: 'Josefina' };

// Jo's learning apps. Add a tile here when a new app is added under
// public/josefina/<app>/ (plus a rewrite in next.config.mjs).
const apps = [
  {
    href: '/josefina/spelling-bee',
    emoji: '🐝',
    title: 'Spelling Bee Quest',
    description: 'Travel the map, earn honey and get ready for the spelling bee!',
    color: '#FFE9A8',
    shadow: '#F0A800',
  },
];

export default async function JosefinaPage() {
  const session = await auth();
  if (!session) redirect('/login?callbackUrl=/josefina');

  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#FFF8E7',
        color: '#1F2A44',
        fontFamily: 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif',
        padding: '40px 20px',
      }}
    >
      <div style={{ maxWidth: 720, margin: '0 auto' }}>
        <div style={{ fontSize: 56, textAlign: 'center' }}>🌼</div>
        <h1 style={{ fontSize: 36, fontWeight: 800, textAlign: 'center', margin: '4px 0' }}>Hi, Josefina!</h1>
        <p style={{ textAlign: 'center', color: '#6B7280', fontSize: 18, marginTop: 4 }}>What do you want to play today?</p>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: 16,
            marginTop: 28,
          }}
        >
          {apps.map((app) => (
            // Plain <a>: the games are static pages, not Next.js routes.
            <a
              key={app.href}
              href={app.href}
              style={{
                display: 'block',
                textDecoration: 'none',
                color: 'inherit',
                background: app.color,
                borderRadius: 24,
                padding: 24,
                boxShadow: `0 6px 0 ${app.shadow}`,
              }}
            >
              <div style={{ fontSize: 48 }}>{app.emoji}</div>
              <h2 style={{ fontSize: 24, fontWeight: 700, margin: '8px 0 4px' }}>{app.title}</h2>
              <p style={{ fontSize: 16, margin: 0, opacity: 0.8 }}>{app.description}</p>
            </a>
          ))}
          <div
            style={{
              borderRadius: 24,
              padding: 24,
              border: '3px dashed #E9D9A8',
              color: '#9CA3AF',
              display: 'grid',
              placeItems: 'center',
              textAlign: 'center',
              fontSize: 16,
              minHeight: 150,
            }}
          >
            More games coming soon ✨
          </div>
        </div>
      </div>
    </main>
  );
}
