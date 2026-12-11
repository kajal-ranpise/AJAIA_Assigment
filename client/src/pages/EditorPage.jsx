import { useEffect, useRef, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Toolbar from '../components/Toolbar.jsx';
import ShareDialog from '../components/ShareDialog.jsx';
import useDebouncedCallback from '../hooks/useDebouncedCallback.js';
import { getDocument, updateDocument } from '../api/documents.js';
import { errorMessage } from '../api/client.js';

const DEFAULT_TITLE = 'Untitled document';

export default function EditorPage() {
  const { id } = useParams();
  const [status, setStatus] = useState('loading'); // loading | ready | notfound | error
  const [meta, setMeta] = useState(null); // { role, owner, sharedWith }
  const [title, setTitle] = useState('');
  const [saveState, setSaveState] = useState('saved'); // saved | dirty | saving | error
  const [saveError, setSaveError] = useState('');
  const [sharing, setSharing] = useState(false);
  const savedTitle = useRef('');
  const loaded = useRef(false);
  const dirty = useRef(false);
  const editorRef = useRef(null);
  const latestHtml = useRef('');

  const canEdit = meta ? meta.role !== 'viewer' : false;

  const save = useCallback(async () => {
    if (!editorRef.current || !loaded.current) return;
    setSaveState('saving');
    try {
      await updateDocument(id, { content: editorRef.current.getHTML() });
      dirty.current = false;
      setSaveState('saved');
      setSaveError('');
    } catch (e) {
      setSaveState('error');
      setSaveError(errorMessage(e));
    }
  }, [id]);

  const debouncedSave = useDebouncedCallback(save, 1500);

  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [1, 2, 3] } }), Underline],
    content: '',
    editable: false,
    editorProps: { attributes: { 'aria-label': 'Document content' } },
    onUpdate: () => {
      if (!loaded.current) return;
      dirty.current = true;
      latestHtml.current = editorRef.current?.getHTML() ?? latestHtml.current;
      setSaveState('dirty');
      debouncedSave();
    },
  });

  useEffect(() => { editorRef.current = editor; }, [editor]);

  // Load the document
  useEffect(() => {
    if (!editor) return;
    let active = true;
    loaded.current = false;
    setStatus('loading');
    getDocument(id)
      .then((doc) => {
        if (!active) return;
        editor.commands.setContent(doc.content || '', false);
        editor.setEditable(doc.role !== 'viewer');
        setMeta({ role: doc.role, owner: doc.owner, sharedWith: doc.sharedWith || [] });
        setTitle(doc.title);
        savedTitle.current = doc.title;
        document.title = `${doc.title} – Docs`;
        loaded.current = true;
        setStatus('ready');
      })
      .catch((err) => {
        if (!active) return;
        setStatus([400, 404].includes(err.response?.status) ? 'notfound' : 'error');
      });
    return () => { active = false; };
  }, [id, editor]);

  // Flush pending save when leaving the page
  useEffect(() => () => {
    if (dirty.current) {
      debouncedSave.cancel();
      updateDocument(id, { content: latestHtml.current }).catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Warn on tab close with unsaved changes
  useEffect(() => {
    const handler = (e) => {
      if (dirty.current) { e.preventDefault(); e.returnValue = ''; }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, []);

  const manualSave = useCallback(() => {
    if (!canEdit) return;
    debouncedSave.cancel();
    save();
  }, [canEdit, debouncedSave, save]);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); manualSave(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [manualSave]);

  const commitTitle = async () => {
    if (!canEdit) return;
    const next = title.trim() || DEFAULT_TITLE;
    setTitle(next);
    if (next === savedTitle.current) return;
    setSaveState('saving');
    try {
      await updateDocument(id, { title: next });
      savedTitle.current = next;
      document.title = `${next} – Docs`;
      setSaveState(dirty.current ? 'dirty' : 'saved');
    } catch (e) {
      setSaveState('error');
      setSaveError(errorMessage(e));
    }
  };

  if (status === 'loading') return <p className="state">Loading…</p>;
  if (status === 'notfound')
    return <p className="state">Document not found, or you don’t have access. <Link to="/">Back to documents</Link></p>;
  if (status === 'error')
    return <p className="state error">Could not load the document. <Link to="/">Back to documents</Link></p>;

  const label = { saved: 'Saved', dirty: 'Unsaved changes', saving: 'Saving…', error: 'Error saving, retry' }[saveState];
  const isOwner = meta.role === 'owner';

  return (
    <section>
      <div className="editor-head">
        <Link to="/" className="back">← Back to documents</Link>
        <input
          className="title-input"
          value={title}
          maxLength={150}
          readOnly={!canEdit}
          aria-label="Document title"
          onChange={(e) => setTitle(e.target.value)}
          onBlur={commitTitle}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        <div className="save-area">
          {isOwner ? (
            <button className="btn" onClick={() => setSharing(true)}>
              Share{meta.sharedWith.length > 0 ? ` (${meta.sharedWith.length})` : ''}
            </button>
          ) : (
            <span className="badge shared">
              {meta.role === 'viewer' ? 'View only' : 'Can edit'} · owned by {meta.owner.name}
            </span>
          )}
          {canEdit && (
            <>
              <span className={`save-status ${saveState}`} role="status" title={saveError}>{label}</span>
              <button className="btn primary" onClick={manualSave} disabled={saveState === 'saving'}>
                {saveState === 'error' ? 'Retry' : 'Save'}
              </button>
            </>
          )}
        </div>
      </div>
      {saveState === 'error' && saveError && <p className="state error left" role="alert">{saveError}</p>}

      {canEdit && <div className="toolbar-wrap">{editor && <Toolbar editor={editor} />}</div>}

      <div className="page">
        <EditorContent editor={editor} />
      </div>

      {sharing && (
        <ShareDialog
          docId={id}
          initial={meta.sharedWith}
          onClose={() => setSharing(false)}
          onChange={(list) => setMeta((m) => ({ ...m, sharedWith: list }))}
        />
      )}
    </section>
  );
}
