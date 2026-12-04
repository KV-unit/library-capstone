import { render, screen, act } from '@testing-library/react';
import { describe, it, expect, beforeEach } from 'vitest';
import {
  AuthProvider,
  useAuth,
  TOKEN_KEY,
  USER_KEY,
} from './AuthContext';

function TestConsumer() {
  const { token, user, isLoggedIn, login, logout } = useAuth();

  return (
    <div>
      <p data-testid="token">{token || 'No token'}</p>
      <p data-testid="user">{user?.name || 'No user'}</p>
      <p data-testid="logged-in">{String(isLoggedIn)}</p>
      <button onClick={() => login({
        access_token: 'new-token',
        user: { name: 'Morris', role: 'PATRON' },
      })}>
        Login
      </button>
      <button onClick={logout}>Logout</button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts logged out when storage is empty', () => {
    render(<AuthProvider><TestConsumer /></AuthProvider>);

    expect(screen.getByTestId('logged-in')).toHaveTextContent('false');
    expect(screen.getByTestId('token')).toHaveTextContent('No token');
  });

  it('logs in and saves credentials to localStorage', () => {
    render(<AuthProvider><TestConsumer /></AuthProvider>);

    act(() => screen.getByText('Login').click());

    expect(screen.getByTestId('logged-in')).toHaveTextContent('true');
    expect(localStorage.getItem(TOKEN_KEY)).toBe('new-token');
    expect(JSON.parse(localStorage.getItem(USER_KEY)).name).toBe('Morris');
  });

  it('logs out and clears stored credentials', () => {
    localStorage.setItem(TOKEN_KEY, 'old-token');
    localStorage.setItem(USER_KEY, JSON.stringify({ name: 'Morris' }));

    render(<AuthProvider><TestConsumer /></AuthProvider>);

    act(() => screen.getByText('Logout').click());

    expect(screen.getByTestId('logged-in')).toHaveTextContent('false');
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(localStorage.getItem(USER_KEY)).toBeNull();
  });

  it('restores an existing valid session', () => {
    const payload = btoa(JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + 3600,
    }));
    const token = `header.${payload}.signature`;

    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify({
      name: 'Morris',
      role: 'PATRON',
    }));

    render(<AuthProvider><TestConsumer /></AuthProvider>);

    expect(screen.getByTestId('logged-in')).toHaveTextContent('true');
    expect(screen.getByTestId('user')).toHaveTextContent('Morris');
  });

  it('clears an expired session', () => {
    const payload = btoa(JSON.stringify({
      exp: Math.floor(Date.now() / 1000) - 3600,
    }));
    const token = `header.${payload}.signature`;

    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify({ name: 'Morris' }));

    render(<AuthProvider><TestConsumer /></AuthProvider>);

    expect(screen.getByTestId('logged-in')).toHaveTextContent('false');
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
  });
});
