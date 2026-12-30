import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';

const mockNavigate = vi.fn();

vi.mock('../services/api', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    navigateToExternalUrl: (...args) => mockNavigate(...args),
  };
});

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    login: vi.fn(),
    continueAsGuest: vi.fn(),
    sessionExpiredMessage: '',
    clearSessionExpiredMessage: vi.fn(),
  }),
}));

vi.mock('../utils/sound', () => ({
  sound: {
    playClick: vi.fn(),
    playCheer: vi.fn(),
    playBatHit: vi.fn(),
  },
}));

import LoginPage from '../pages/LoginPage';
import AuthChoiceModal from '../components/AuthChoiceModal';
import { api, getBackendOrigin } from '../services/api';

describe('Google OAuth cold-start and configuration handling', () => {
  let providersSpy;

  beforeEach(() => {
    mockNavigate.mockReset();
    providersSpy = vi.spyOn(api, 'getOAuthProviders');
  });

  afterEach(() => {
    providersSpy.mockRestore();
  });

  it('retries on click after initial mount error and redirects when Google is configured', async () => {
    providersSpy
      .mockRejectedValueOnce(new Error('Cold start timeout'))
      .mockResolvedValueOnce({
        google: { configured: true, authorizationUrl: '/oauth2/authorization/google' },
      });

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    const btn = screen.getByRole('button', { name: /continue with google/i });
    fireEvent.click(btn);

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith(`${getBackendOrigin()}/oauth2/authorization/google`);
    });
    expect(screen.queryByText(/google oauth is not configured/i)).not.toBeInTheDocument();
  });

  it('falls back to direct OAuth navigation when provider check fails transiently', async () => {
    providersSpy.mockRejectedValue(new Error('Network error'));

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /continue with google/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith(`${getBackendOrigin()}/oauth2/authorization/google`);
    });
    expect(screen.queryByText(/google oauth is not configured/i)).not.toBeInTheDocument();
  });

  it('shows unconfigured error only when server explicitly reports configured: false', async () => {
    providersSpy.mockResolvedValue({
      google: { configured: false, authorizationUrl: '/oauth2/authorization/google' },
    });

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    await waitFor(() => expect(providersSpy).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: /continue with google/i }));

    await waitFor(() => {
      expect(screen.getByText(/google oauth is not configured on this server yet/i)).toBeInTheDocument();
    });
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('AuthChoiceModal retries on click after cold-start failure and redirects cleanly', async () => {
    providersSpy
      .mockRejectedValueOnce(new Error('Failed to fetch'))
      .mockResolvedValueOnce({
        google: { configured: true, authorizationUrl: '/oauth2/authorization/google' },
      });

    render(
      <MemoryRouter>
        <AuthChoiceModal isOpen={true} onClose={vi.fn()} />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /continue with google/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith(`${getBackendOrigin()}/oauth2/authorization/google`);
    });
    expect(screen.queryByText(/google oauth is not configured/i)).not.toBeInTheDocument();
  });
});
