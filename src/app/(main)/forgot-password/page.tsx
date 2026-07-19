'use client';

import { Anchor, Button, Container, Paper, PasswordInput, Text, TextInput, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const form = useForm({
    initialValues: { email: '', newPassword: '', confirmPassword: '', adminToken: '' },
    validate: {
      email: (v) => (/^\S+@\S+$/.test(v) ? null : 'Invalid email'),
      newPassword: (v) => {
        if (v.length < 12) return 'At least 12 characters';
        if (!/[A-Z]/.test(v)) return 'Must contain an uppercase letter';
        if (!/[a-z]/.test(v)) return 'Must contain a lowercase letter';
        if (!/[0-9]/.test(v)) return 'Must contain a number';
        if (!/[^A-Za-z0-9]/.test(v)) return 'Must contain a special character';
        return null;
      },
      confirmPassword: (v, values) => v !== values.newPassword ? 'Passwords do not match' : null,
      adminToken: (v) => v.length === 0 ? 'Reset token is required' : null,
    },
  });

  const handleSubmit = async (values: typeof form.values) => {
    setStatus('idle');
    try {
      const res = await fetch('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: values.email,
          newPassword: values.newPassword,
          adminToken: values.adminToken,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setStatus('success');
        setMessage('Password reset successfully. You can now sign in.');
      } else {
        setStatus('error');
        setMessage(data.message || 'Something went wrong');
      }
    } catch {
      setStatus('error');
      setMessage('An unexpected error occurred.');
    }
  };

  return (
    <Container size={420} my={40}>
      <Title ta="center">Reset your password</Title>
      <Text c="dimmed" size="sm" ta="center" mt={5}>
        Enter your email, a new password, and the reset token.{' '}
        <Anchor size="sm" component="button" onClick={() => router.push('/login')}>
          Back to sign in
        </Anchor>
      </Text>

      <Paper withBorder shadow="md" p={30} mt={30} radius="md">
        {status === 'success' ? (
          <>
            <Text c="green" ta="center">{message}</Text>
            <Button fullWidth mt="xl" onClick={() => router.push('/login')}>Go to sign in</Button>
          </>
        ) : (
          <form onSubmit={form.onSubmit(handleSubmit)}>
            <TextInput label="Email" placeholder="you@example.com" required autoComplete="username" {...form.getInputProps('email')} />
            <PasswordInput label="New password" placeholder="New password" required mt="md" {...form.getInputProps('newPassword')} />
            <PasswordInput label="Confirm new password" placeholder="Confirm password" required mt="md" {...form.getInputProps('confirmPassword')} />
            <TextInput label="Reset token" placeholder="Enter reset token" required mt="md" {...form.getInputProps('adminToken')} />
            <Text size="xs" c="dimmed" mt={4}>The reset token is set in the app&apos;s environment variables (ADMIN_RESET_SECRET).</Text>
            {status === 'error' && <Text c="red" size="sm" mt="md">{message}</Text>}
            <Button fullWidth mt="xl" type="submit">Reset password</Button>
          </form>
        )}
      </Paper>
    </Container>
  );
}
