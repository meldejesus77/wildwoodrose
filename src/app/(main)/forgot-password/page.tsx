'use client';

import { Anchor, Button, Container, Paper, Text, TextInput, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const form = useForm({
    initialValues: { email: '' },
    validate: { email: (v) => (/^\S+@\S+$/.test(v.trim()) ? null : 'Invalid email') },
  });

  const handleSubmit = async (values: typeof form.values) => {
    setStatus('sending');
    try {
      const res = await fetch('/api/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: values.email.trim() }),
      });
      const data = await res.json();
      setMessage(data.message || 'Something went wrong');
      setStatus(res.ok ? 'sent' : 'error');
    } catch {
      setStatus('error');
      setMessage('An unexpected error occurred.');
    }
  };

  return (
    <Container size={420} my={40}>
      <Title ta="center">Forgot your password?</Title>
      <Text c="dimmed" size="sm" ta="center" mt={5}>
        Enter your email and we&apos;ll send you a link to choose a new one.{' '}
        <Anchor size="sm" component="button" onClick={() => router.push('/login')}>
          Back to sign in
        </Anchor>
      </Text>

      <Paper withBorder shadow="md" p={30} mt={30} radius="md">
        {status === 'sent' ? (
          <>
            <Text ta="center">{message}</Text>
            <Button fullWidth mt="xl" variant="light" onClick={() => router.push('/login')}>Back to sign in</Button>
          </>
        ) : (
          <form onSubmit={form.onSubmit(handleSubmit)}>
            <TextInput label="Email" placeholder="you@example.com" required autoComplete="username" {...form.getInputProps('email')} />
            {status === 'error' && <Text c="red" size="sm" mt="md">{message}</Text>}
            <Button fullWidth mt="xl" type="submit" loading={status === 'sending'}>Email me a reset link</Button>
          </form>
        )}
      </Paper>
    </Container>
  );
}
