import { auth } from '@/lib/auth';
import { isDevOwner } from '@/lib/devAccess';
import { redirect } from 'next/navigation';
import DashboardClient from './DashboardClient';

export default async function DashboardPage() {
  const session = await auth();
  if (!session) redirect('/login');
  return <DashboardClient userName={session.user?.name ?? ''} showDev={isDevOwner(session.user?.email)} />;
}
