import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from './Avatar.jsx';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link to="/" className="navbar__brand" aria-label="Mini Social home">
          <span className="navbar__logo" aria-hidden="true">
            <svg viewBox="0 0 64 64" width="26" height="26">
              <path
                d="M18 22h28a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H30l-8 7v-7h-4a4 4 0 0 1-4-4V26a4 4 0 0 1 4-4z"
                fill="currentColor"
              />
              <circle cx="27" cy="32" r="2.6" fill="#4f6ef7" />
              <circle cx="36" cy="32" r="2.6" fill="#4f6ef7" />
              <circle cx="45" cy="32" r="2.6" fill="#4f6ef7" />
            </svg>
          </span>
          <span className="navbar__title">Mini Social</span>
        </Link>

        {isAuthenticated && (
          <div className="navbar__user">
            <span className="navbar__identity">
              <Avatar user={user} size={34} />
              <span className="navbar__username">{user.username}</span>
            </span>
            <button type="button" className="btn btn--ghost" onClick={logout}>
              Log out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
