import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated, token } = useAuth();

  // If there is no token at all, redirect immediately.
  // If a token exists but the user is still loading, we could show a spinner,
  // but for this app the redirect-if-no-token check is enough.
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Token exists but /auth/me has not resolved yet: render nothing or a loader
  if (!isAuthenticated) {
    return null; // the AuthContext effect will either set the user or clear the token
  }

  return <>{children}</>;
}