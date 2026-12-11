import { useEffect, useState } from 'react';
import { shareDocument, unshareDocument } from '../api/documents.js';
import { errorMessage } from '../api/client.js';

export default function ShareDialog({ docId, initial, onClose, onChange }) {
  const [list, setList] = useState(initial);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('editor');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const update = (next) => {
    setList(next);
    onChange?.(next);
  };

  const add = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await shareDocument(docId, email, role);
      update(res.sharedWith);
      setEmail('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (person, nextRole) => {
    try {
      update((await shareDocument(docId, person.user.email, nextRole)).sharedWith);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const remove = async (person) => {
    try {
      update((await unshareDocument(docId, person.user._id)).sharedWith);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <div className="dialog wide" role="dialog" aria-modal="true" aria-labelledby="share-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="share-title">Share this document</h2>
        <form className="share-form" onSubmit={add}>
          <input
            type="email"
            required
            placeholder="Email of an existing user, e.g. bob@example.com"
            aria-label="Email to share with"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoFocus
          />
          <select aria-label="Permission" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="editor">Can edit</option>
            <option value="viewer">Can view</option>
          </select>
          <button className="btn primary" disabled={busy}>Share</button>
        </form>
        {error && <p className="state error left" role="alert">{error}</p>}

        <h3 className="sub">People with access</h3>
        {list.length === 0 && <p className="muted-s">Only you can see this document.</p>}
        <ul className="people">
          {list.map((p) => (
            <li key={p.user._id}>
              <div>
                <strong>{p.user.name}</strong>
                <div className="muted-s">{p.user.email}</div>
              </div>
              <select aria-label={`Permission for ${p.user.name}`} value={p.role} onChange={(e) => changeRole(p, e.target.value)}>
                <option value="editor">Can edit</option>
                <option value="viewer">Can view</option>
              </select>
              <button className="btn small danger-text" onClick={() => remove(p)}>Remove</button>
            </li>
          ))}
        </ul>
        <div className="dialog-actions">
          <button className="btn" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
}
