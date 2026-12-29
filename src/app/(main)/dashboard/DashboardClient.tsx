'use client';

import Link from 'next/link';
import { signOut } from 'next-auth/react';
import { ArrowRight, LogOut } from 'lucide-react';

const apps = [
  {
    name: 'Budget Tracker',
    description: 'Plaid-connected spending dashboard with AI transaction categorization.',
    href: 'https://budget.wildwoodrose.org',
    external: true,
    status: 'active',
  },
  {
    name: 'Spanish',
    description: 'Verb conjugation flashcards with spaced repetition.',
    href: '/spanish',
    external: false,
    status: 'active',
  },
  {
    name: 'Household Tools',
    description: 'Schedule, packing, budget, retirement planner, and todo lists.',
    href: 'https://household.wildwoodrose.org',
    external: true,
    status: 'active',
  },
  {
    name: 'Josefina',
    description: 'Jo’s learning games — starting with the Spelling Bee Quest.',
    href: '/josefina',
    external: false,
    status: 'active',
  },
  {
    name: 'Explore',
    description: 'Tools for thinking and talking together, starting with Our Map.',
    href: '/explore',
    external: false,
    status: 'active',
  },
];

// Only shown to accounts allowed to use it (see src/lib/devAccess.ts)
const devApp = {
  name: 'Dev Learning',
  description: 'Short lessons with quizzes, notes and feedback from Claude.',
  href: '/dev',
  external: false,
  status: 'active',
};

export default function DashboardClient({ userName, showDev }: { userName: string; showDev: boolean }) {
  const visibleApps = showDev ? [...apps, devApp] : apps;
  return (
    <div style={{ backgroundColor: '#050505', minHeight: '100vh', color: '#F0F0F0', fontFamily: 'system-ui, sans-serif' }}>
      {/* Nav */}
      <nav
        style={{
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          padding: '0 24px',
          height: 56,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 20, height: 20, backgroundColor: '#00e5ff', borderRadius: 4, transform: 'rotate(12deg)' }} />
          <span style={{ fontWeight: 600, fontSize: 15 }}>Wildwoodrose</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          {userName && (
            <span style={{ fontSize: 13, color: 'rgba(240,240,240,0.4)' }}>{userName}</span>
          )}
          <button
            onClick={() => signOut({ callbackUrl: '/' })}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: 'none', border: 'none', color: 'rgba(240,240,240,0.5)',
              cursor: 'pointer', fontSize: 13, padding: 0,
            }}
          >
            <LogOut size={14} />
            Sign out
          </button>
        </div>
      </nav>

      {/* Content */}
      <main style={{ maxWidth: 960, margin: '0 auto', padding: '48px 24px' }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>Dashboard</h1>
        <p style={{ color: 'rgba(240,240,240,0.4)', marginBottom: 40, fontSize: 15 }}>
          Your apps
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 16,
          }}
        >
          {visibleApps.map((app) => (
            <AppCard key={app.name} {...app} />
          ))}
        </div>
      </main>
    </div>
  );
}

function AppCard({
  name,
  description,
  href,
  external,
}: {
  name: string;
  description: string;
  href: string;
  external: boolean;
  status: string;
}) {
  const cardStyle: React.CSSProperties = {
    border: '1px solid rgba(255,255,255,0.07)',
    borderRadius: 16,
    padding: '24px',
    backgroundColor: 'rgba(255,255,255,0.02)',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    textDecoration: 'none',
    color: 'inherit',
    transition: 'background-color 0.2s, border-color 0.2s',
    cursor: 'pointer',
  };

  const inner = (
    <>
      <div>
        <h2 style={{ fontSize: 16, fontWeight: 600, marginBottom: 6, color: '#F0F0F0' }}>{name}</h2>
        <p style={{ fontSize: 13, color: 'rgba(240,240,240,0.4)', lineHeight: 1.5, margin: 0 }}>{description}</p>
      </div>
      <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: 4, color: '#00e5ff', fontSize: 13, fontWeight: 500 }}>
        Open <ArrowRight size={13} />
      </div>
    </>
  );

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" style={cardStyle}
        onMouseEnter={e => {
          (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.04)';
          (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.12)';
        }}
        onMouseLeave={e => {
          (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.02)';
          (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.07)';
        }}
      >
        {inner}
      </a>
    );
  }

  return (
    <Link href={href} style={cardStyle}
      onMouseEnter={e => {
        (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.04)';
        (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.12)';
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLElement).style.backgroundColor = 'rgba(255,255,255,0.02)';
        (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.07)';
      }}
    >
      {inner}
    </Link>
  );
}
