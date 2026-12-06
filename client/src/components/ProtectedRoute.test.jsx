import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import ProtectedRoute from './ProtectedRoute';
import { useAuth } from '../context/AuthContext';

vi.mock('../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

function LoginPage() {
  const location = useLocation();
  return <div>Login destination: {location.state?.from?.pathname}</div>;
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('redirects logged-out visitors to login', () => {
    useAuth.mockReturnValue({ token: null, user: null });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route
            path="/admin"
            element={<ProtectedRoute><h1>Admin dashboard</h1></ProtectedRoute>}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Login destination: /admin')).toBeInTheDocument();
    expect(screen.queryByText('Admin dashboard')).not.toBeInTheDocument();
  });

  it('blocks users with the wrong role', () => {
    useAuth.mockReturnValue({
      token: 'valid-token',
      user: { role: 'PATRON' },
    });

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <ProtectedRoute role="LIBRARIAN">
          <h1>Admin dashboard</h1>
        </ProtectedRoute>
      </MemoryRouter>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Not allowed')).toBeInTheDocument();
    expect(screen.queryByText('Admin dashboard')).not.toBeInTheDocument();
  });

  it('blocks access when a required role has no user', () => {
    useAuth.mockReturnValue({
      token: 'valid-token',
      user: null,
    });

    render(
      <MemoryRouter>
        <ProtectedRoute role="LIBRARIAN">
          <h1>Admin dashboard</h1>
        </ProtectedRoute>
      </MemoryRouter>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
  });

  it('renders children for a user with the required role', () => {
    useAuth.mockReturnValue({
      token: 'valid-token',
      user: { role: 'LIBRARIAN' },
    });

    render(
      <MemoryRouter>
        <ProtectedRoute role="LIBRARIAN">
          <h1>Admin dashboard</h1>
        </ProtectedRoute>
      </MemoryRouter>,
    );

    expect(screen.getByText('Admin dashboard')).toBeInTheDocument();
  });

  it('renders children for a logged-in user when no role is required', () => {
    useAuth.mockReturnValue({
      token: 'valid-token',
      user: { role: 'PATRON' },
    });

    render(
      <MemoryRouter>
        <ProtectedRoute>
          <h1>My account</h1>
        </ProtectedRoute>
      </MemoryRouter>,
    );

    expect(screen.getByText('My account')).toBeInTheDocument();
  });
});
