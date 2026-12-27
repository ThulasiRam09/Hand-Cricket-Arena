import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import { ThemeProvider } from '../context/ThemeContext';
import { MatchGuardProvider } from '../context/MatchGuardContext';

const mockUseAuth = vi.fn();
vi.mock('../context/AuthContext', () => ({
  useAuth: () => mockUseAuth(),
}));

import Navbar from '../components/Navbar';

function renderNavbar() {
  return render(
    <MemoryRouter>
      <ThemeProvider>
        <MatchGuardProvider>
          <Navbar />
        </MatchGuardProvider>
      </ThemeProvider>
    </MemoryRouter>
  );
}

describe('Navbar auth-state awareness', () => {
  it('hides Login and Sign Up while auth state is loading', () => {
    mockUseAuth.mockReturnValue({ loading: true, isAuthenticated: false, user: null, logout: vi.fn() });
    renderNavbar();
    expect(screen.queryByRole('button', { name: /Log In/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Sign Up/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Loading account/i)).toBeInTheDocument();
  });

  it('hides Login and Sign Up and shows user menu when authenticated', () => {
    mockUseAuth.mockReturnValue({
      loading: false,
      isAuthenticated: true,
      user: { username: 'virat_pro', displayName: 'Virat Pro', email: 'virat@arena.com' },
      logout: vi.fn(),
    });
    renderNavbar();
    expect(screen.queryByRole('button', { name: /Log In/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Sign Up/i })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Open user menu/i)).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
  });

  it('shows Login and Sign Up when unauthenticated', () => {
    mockUseAuth.mockReturnValue({ loading: false, isAuthenticated: false, user: null, logout: vi.fn() });
    renderNavbar();
    expect(screen.getByRole('button', { name: /Log In/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign Up/i })).toBeInTheDocument();
  });
});
