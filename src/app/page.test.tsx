import React from 'react';
import { render, screen } from "@testing-library/react";
import '@testing-library/jest-dom';
import Home from './page';

jest.mock('next/link', () => {
  const MockLink = ({
    children,
    href,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
    [key: string]: unknown;
  }) => {
    return <a href={href} {...rest}>{children}</a>;
  };
  MockLink.displayName = 'MockLink';
  return MockLink;
});

jest.mock('./components/TesseractCanvas', () => {
  const Mock = () => null;
  Mock.displayName = 'TesseractCanvas';
  return Mock;
});

jest.mock('@/lib/auth', () => ({
  __esModule: true,
  auth: jest.fn(),
  signOut: jest.fn(),
}));

import { auth } from '@/lib/auth';

describe('Home / Landing Page', () => {
  it('shows Sign In link when logged out', async () => {
    (auth as jest.Mock).mockResolvedValue(null);
    render(await Home());
    expect(screen.getAllByRole('link', { name: /sign in/i })[0]).toBeInTheDocument();
  });

  it('shows Launch App link when logged in', async () => {
    (auth as jest.Mock).mockResolvedValue({ user: { name: 'Test User' } });
    render(await Home());
    expect(screen.getAllByRole('link', { name: /launch app/i })[0]).toBeInTheDocument();
  });

  it('shows feature sections', async () => {
    (auth as jest.Mock).mockResolvedValue(null);
    render(await Home());
    expect(screen.getAllByText(/Spanish Learning/i)[0]).toBeInTheDocument();
    expect(screen.getAllByText(/Household Tools/i)[0]).toBeInTheDocument();
  });
});
