import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import OAuthCallbackPage from '../pages/OAuthCallbackPage';

const mockExchangeOAuthCode = vi.fn();
const mockCompleteOAuthLogin = vi.fn();

vi.mock('../services/api', () => ({
  api: {
    exchangeOAuthCode: (...args) => mockExchangeOAuthCode(...args),
  },
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    completeOAuthLogin: mockCompleteOAuthLogin,
  }),
}));

vi.mock('../components/CricketLottie', () => ({
  default: () => <div data-testid="cricket-loader" />,
}));

describe('OAuthCallbackPage', () => {
  beforeEach(() => {
    mockExchangeOAuthCode.mockReset();
    mockCompleteOAuthLogin.mockReset();
  });

  it('exchanges the single-use code once under StrictMode and navigates to /dashboard', async () => {
    const authPayload = {
      token: 'jwt-abc',
      userId: 42,
      username: 'virat_gmail',
      email: 'virat@gmail.com',
      role: 'USER',
      emailVerified: true,
    };
    mockExchangeOAuthCode.mockResolvedValue(authPayload);

    render(
      <React.StrictMode>
        <MemoryRouter initialEntries={['/auth/oauth2/callback?code=test-single-use-code']}>
          <Routes>
            <Route path="/auth/oauth2/callback" element={<OAuthCallbackPage />} />
            <Route path="/dashboard" element={<div>Arena Dashboard Loaded</div>} />
            <Route path="/login" element={<div>Login Page</div>} />
          </Routes>
        </MemoryRouter>
      </React.StrictMode>
    );

    await waitFor(() => {
      expect(screen.getByText('Arena Dashboard Loaded')).toBeInTheDocument();
    });

    expect(mockExchangeOAuthCode).toHaveBeenCalledTimes(1);
    expect(mockExchangeOAuthCode).toHaveBeenCalledWith('test-single-use-code');
    expect(mockCompleteOAuthLogin).toHaveBeenCalledWith(authPayload);
  });
});
