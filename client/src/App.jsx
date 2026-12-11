import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import LoginPage from './pages/LoginPage.jsx';
import DocumentsPage from './pages/DocumentsPage.jsx';
import EditorPage from './pages/EditorPage.jsx';
import { useAuth } from './context/AuthContext.jsx';

function Protected({ children }) {
  const { user, ready } = useAuth();
  if (!ready) return <p className="state">Loading…</p>;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<Protected><DocumentsPage /></Protected>} />
        <Route path="/doc/:id" element={<Protected><EditorPage /></Protected>} />
        <Route path="*" element={<p className="state">Page not found.</p>} />
      </Routes>
    </Layout>
  );
}
