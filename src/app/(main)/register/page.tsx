import Link from 'next/link';
import { Container, Text, Title } from '@mantine/core';

export default function RegisterPage() {
  return (
    <Container size={420} my={40} ta="center">
      <Title>Sign-ups are closed</Title>
      <Text c="dimmed" size="sm" mt="sm">
        Wildwoodrose is a private family site. Already have an account? <Link href="/login">Sign in</Link>.
      </Text>
    </Container>
  );
}
