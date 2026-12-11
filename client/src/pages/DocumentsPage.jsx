import { useEffect, useRef, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { listDocuments, createDocument, deleteDocument, importDocument } from '../api/documents.js';
import { errorMessage } from '../api/client.js';
import DocumentCard from '../components/DocumentCard.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

const ACCEPT = '.txt,.md,.markdown,.docx';
const MAX_MB = 2;

export default function DocumentsPage() {
  const [docs, setDocs] = useState([]);
  const [tab, setTab] = useState('owned');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    document.title = 'Docs';
    let active = true;
    listDocuments()
      .then((d) => active && setDocs(d))
      .catch((e) => active && setError(errorMessage(e, 'Could not load documents.')))
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const handleCreate = async () => {
    setBusy(true);
    setError('');
    try {
      navigate(`/doc/${(await createDocument())._id}`);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_MB * 1024 * 1024) return setError(`File is too large. Max ${MAX_MB} MB.`);
    setBusy(true);
    setError('');
    try {
      navigate(`/doc/${(await importDocument(file))._id}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  const confirmDelete = useCallback(async () => {
    const doc = toDelete;
    setToDelete(null);
    try {
      await deleteDocument(doc._id);
      setDocs((prev) => prev.filter((d) => d._id !== doc._id));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [toDelete]);

  const owned = docs.filter((d) => d.role === 'owner');
  const shared = docs.filter((d) => d.role !== 'owner');
  const visible = tab === 'owned' ? owned : shared;

  return (
    <section>
      <div className="page-head">
        <h1>Documents</h1>
        <div className="head-actions">
          <input ref={fileRef} type="file" accept={ACCEPT} hidden onChange={handleImport} />
          <button className="btn" onClick={() => fileRef.current.click()} disabled={busy}
            title="Create a new document from a file">
            Import file
          </button>
          <button className="btn primary" onClick={handleCreate} disabled={busy}>+ New document</button>
        </div>
      </div>
      <p className="muted-s">Import supports .txt, .md and .docx files up to {MAX_MB} MB. Each file becomes a new editable document.</p>

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={tab === 'owned'} className={tab === 'owned' ? 'active' : ''} onClick={() => setTab('owned')}>
          My documents ({owned.length})
        </button>
        <button role="tab" aria-selected={tab === 'shared'} className={tab === 'shared' ? 'active' : ''} onClick={() => setTab('shared')}>
          Shared with me ({shared.length})
        </button>
      </div>

      {error && <p className="state error" role="alert">{error}</p>}
      {loading && <p className="state">Loading…</p>}
      {!loading && visible.length === 0 && (
        <p className="state">
          {tab === 'owned' ? 'No documents yet. Create one or import a file.' : 'Nothing has been shared with you yet.'}
        </p>
      )}

      <div className="grid">
        {visible.map((d) => <DocumentCard key={d._id} doc={d} onDelete={setToDelete} />)}
      </div>

      <ConfirmDialog
        open={!!toDelete}
        title="Delete document?"
        message={toDelete ? `“${toDelete.title}” will be permanently deleted for you and everyone it is shared with.` : ''}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </section>
  );
}
