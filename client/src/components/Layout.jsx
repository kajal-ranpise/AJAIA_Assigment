import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <>
      <header className="navbar">
        <Link to="/" className="brand">Docs</Link>
        {user && (
          <div className="nav-user">
            <span title={user.email}>{user.name}</span>
            <button className="btn small" onClick={() => { logout(); navigate('/login'); }}>Log out</button>
          </div>
        )}
      </header>
      <main className="container">{children}</main>
    </>
  );
}
