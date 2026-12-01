'use client';

import { Anchor, Button, Container, Paper, PasswordInput, Text, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

// Opened from the emailed link: /reset-password?token=...
export default function ResetPasswordPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  useEffect(() => {
    setToken(new URLSearchParams(window.location.search).get('token') || '');
  }, []);

  const form = useForm({
    initialValues: { newPassword: '', confirmPassword: '' },
    validate: {
      newPassword: (v) => (v.length >= 8 ? null : 'At least 8 characters'),
      confirmPassword: (v, values) => (v !== values.newPassword ? 'Passwords do not match' : null),
    },
  });

  const handleSubmit = async (values: typeof form.values) => {
    setStatus('saving');
    try {
      const res = await fetch('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword: values.newPassword }),
      });
      const data = await res.json();
      setMessage(res.ok ? 'Your password has been changed. You can sign in now.' : data.message || 'Something went wrong');
      setStatus(res.ok ? 'done' : 'error');
    } catch {
      setStatus('error');
      setMessage('An unexpected error occurred.');
    }
  };

  return (
    <Container size={420} my={40}>
      <Title ta="center">Choose a new password</Title>
      <Text c="dimmed" size="sm" ta="center" mt={5}>
        <Anchor size="sm" component="button" onClick={() => router.push('/login')}>
          Back to sign in
        </Anchor>
      </Text>

      <Paper withBorder shadow="md" p={30} mt={30} radius="md">
        {token === '' ? (
          <>
            <Text ta="center">This page needs the link from your reset email.</Text>
            <Button fullWidth mt="xl" onClick={() => router.push('/forgot-password')}>Email me a reset link</Button>
          </>
        ) : status === 'done' ? (
          <>
            <Text c="green" ta="center">{message}</Text>
            <Button fullWidth mt="xl" onClick={() => router.push('/login')}>Go to sign in</Button>
          </>
        ) : (
          <form onSubmit={form.onSubmit(handleSubmit)}>
            <PasswordInput label="New password" description="At least 8 characters" required autoComplete="new-password" {...form.getInputProps('newPassword')} />
            <PasswordInput label="Confirm new password" required mt="md" autoComplete="new-password" {...form.getInputProps('confirmPassword')} />
            {status === 'error' && (
              <Text c="red" size="sm" mt="md">
                {message}{' '}
                <Anchor size="sm" component="button" type="button" onClick={() => router.push('/forgot-password')}>Send a new link</Anchor>
              </Text>
            )}
            <Button fullWidth mt="xl" type="submit" loading={status === 'saving'} disabled={token === null}>Save new password</Button>
          </form>
        )}
      </Paper>
    </Container>
  );
}
