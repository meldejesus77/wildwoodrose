"use client";

import { Anchor, Button, Container, Paper, PasswordInput, Text, TextInput, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

// This is a client component for the interactive form
export function LoginForm() {
  const router = useRouter(); // Get the router instance
  const [error, setError] = useState('');

  const form = useForm({
    initialValues: {
      email: '',
      password: '',
    },

    validate: {
      email: (value) => (/^\S+@\S+$/.test(value) ? null : 'Invalid email'),
      password: (value) => (value.length >= 6 ? null : 'Password must be at least 6 characters'),
    },
  });

  const handleSubmit = async (values: typeof form.values) => {
    setError(''); // Clear previous errors

    const result = await signIn('credentials', {
      ...values,
      redirect: false, // We handle the redirect manually to show errors
    });

    if (result?.error) {
      setError('Invalid email or password. Please try again.');
    } else if (result?.ok) {
      // Set hh_auth on .wildwoodrose.org so household subdomain doesn't prompt again.
      await fetch('/api/auth/set-household-cookie', { method: 'POST' });

      // Go back to the page that asked for a login (e.g. /josefina), else the dashboard.
      // Only same-site paths are allowed.
      const next = new URLSearchParams(window.location.search).get('callbackUrl') ?? '';
      let target = '/dashboard';
      let targetIsExternal = false;
      if (next) try {
        const url = new URL(next, window.location.origin);
        const isWildwoodrose = url.hostname === 'wildwoodrose.org' || url.hostname.endsWith('.wildwoodrose.org');
        if (url.origin === window.location.origin && url.pathname !== '/login') {
          target = url.pathname + url.search;
        } else if (isWildwoodrose) {
          target = url.href;
          targetIsExternal = true;
        }
      } catch {}
      // External wildwoodrose subdomain or Josefina static pages need a full page load.
      if (targetIsExternal || target.startsWith('/josefina')) window.location.assign(target);
      else router.push(target);
    }
  };

  return (
    <Container size={420} my={40}>
      <Title ta="center">
        Welcome back!
      </Title>
      <Text c="dimmed" size="sm" ta="center" mt={5}>
        Do not have an account yet?{' '}
        <Anchor size="sm" component="button" onClick={() => router.push('/register')}>
          Create account
        </Anchor>
      </Text>

      <Paper withBorder shadow="md" p={30} mt={30} radius="md">
        <form onSubmit={form.onSubmit(handleSubmit)}>
          <TextInput label="Email" placeholder="you@example.com" required autoComplete="username" {...form.getInputProps('email')} />
          <PasswordInput label="Password" placeholder="Your password" required mt="md" autoComplete="current-password" {...form.getInputProps('password')} />
          <Text size="sm" ta="right" mt={4}>
            <Anchor size="sm" component="button" onClick={() => router.push('/forgot-password')}>
              Forgot password?
            </Anchor>
          </Text>
          {error && <Text c="red" size="sm" ta="center" mt="md">{error}</Text>}
          <Button fullWidth mt="xl" type="submit">
            Sign in
          </Button>
        </form>
      </Paper>
    </Container>
  );
}