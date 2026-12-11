import { Link } from 'react-router-dom';

const fmt = (d) => new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const ROLE_LABEL = { owner: 'Owned by you', editor: 'Shared · can edit', viewer: 'Shared · view only' };

export default function DocumentCard({ doc, onDelete }) {
  const isOwner = doc.role === 'owner';
  return (
    <div className="card">
      <Link to={`/doc/${doc._id}`} className="card-link">
        <div className="card-preview" aria-hidden="true" />
        <h3>{doc.title}</h3>
        <p>Last edited {fmt(doc.updatedAt)}</p>
      </Link>
      <div className="card-foot">
        <span className={`badge ${isOwner ? 'owned' : 'shared'}`}>{ROLE_LABEL[doc.role]}</span>
        {isOwner && doc.sharedCount > 0 && <span className="muted-s">{doc.sharedCount} shared</span>}
      </div>
      {!isOwner && <p className="muted-s">From {doc.owner.name}</p>}
      {isOwner && (
        <button className="btn small danger-text" aria-label={`Delete ${doc.title}`} onClick={() => onDelete(doc)}>
          Delete
        </button>
      )}
    </div>
  );
}
