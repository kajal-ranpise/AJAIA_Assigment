import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../api/client.js';

const DEMO = [
  { name: 'Alice', email: 'alice@example.com' },
  { name: 'Bob', email: 'bob@example.com' },
  { name: 'Carol', email: 'carol@example.com' },
];

export default function LoginPage() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register(form);
      navigate('/');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <h1>{mode === 'login' ? 'Log in to Docs' : 'Create an account'}</h1>
      <form onSubmit={submit} className="auth-form">
        {mode === 'register' && (
          <label>Name<input value={form.name} onChange={set('name')} required maxLength={80} /></label>
        )}
        <label>Email<input type="email" value={form.email} onChange={set('email')} required /></label>
        <label>Password<input type="password" value={form.password} onChange={set('password')} required minLength={mode === 'register' ? 6 : undefined} /></label>
        {error && <p className="state error left" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{mode === 'login' ? 'Log in' : 'Sign up'}</button>
      </form>
      <button className="link-btn" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
        {mode === 'login' ? 'Need an account? Sign up' : 'Have an account? Log in'}
      </button>

      <div className="demo">
        <h2>Demo accounts</h2>
        <p className="muted-s">Password for all: <code>password123</code>. Click one to fill the form.</p>
        <div className="demo-list">
          {DEMO.map((d) => (
            <button key={d.email} className="btn small" type="button"
              onClick={() => { setMode('login'); setForm({ ...form, email: d.email, password: 'password123' }); }}>
              {d.name}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
