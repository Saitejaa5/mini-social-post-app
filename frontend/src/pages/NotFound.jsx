import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="auth">
      <div className="card auth__card auth__card--center">
        <span className="auth__badge" aria-hidden="true">
          🧭
        </span>
        <h1>Page not found</h1>
        <p>The page you are looking for does not exist.</p>
        <Link to="/" className="btn btn--primary">
          Back to the feed
        </Link>
      </div>
    </div>
  );
}
