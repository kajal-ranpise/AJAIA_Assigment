import Document from '../models/Document.js';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { cleanContent } from '../utils/sanitize.js';
import { fileToDocument, isSupported, SUPPORTED_EXTENSIONS } from '../utils/importFile.js';

const RANK = { viewer: 1, editor: 2, owner: 3 };
const NEED = { view: 1, edit: 2, owner: 3 };

export function roleFor(doc, userId) {
  const ownerId = doc.owner?._id ?? doc.owner;
  if (String(ownerId) === String(userId)) return 'owner';
  const share = doc.sharedWith.find((s) => String(s.user?._id ?? s.user) === String(userId));
  return share ? share.role : null;
}

// Loads a document and checks access. Responds and returns null on failure.
// No access at all -> 404 (don't reveal the document exists). Insufficient role -> 403.
async function loadWithAccess(req, res, need) {
  const doc = await Document.findById(req.params.id)
    .populate('owner', 'name email')
    .populate('sharedWith.user', 'name email');
  const role = doc && roleFor(doc, req.user.id);
  if (!doc || !role) {
    res.status(404).json({ message: 'Document not found' });
    return null;
  }
  if (RANK[role] < NEED[need]) {
    res.status(403).json({ message: 'You do not have permission to do that' });
    return null;
  }
  return { doc, role };
}

const sharingList = (doc) =>
  doc.sharedWith.map((s) => ({
    user: { _id: s.user._id, name: s.user.name, email: s.user.email },
    role: s.role,
  }));

function present(doc, role) {
  return {
    _id: doc._id,
    title: doc.title,
    content: doc.content,
    updatedAt: doc.updatedAt,
    createdAt: doc.createdAt,
    owner: { _id: doc.owner._id, name: doc.owner.name, email: doc.owner.email },
    role,
    // Only the owner sees who else has access
    sharedWith: role === 'owner' ? sharingList(doc) : undefined,
  };
}

export const createDocument = asyncHandler(async (req, res) => {
  const data = { owner: req.user.id };
  if (req.body.title !== undefined) data.title = req.body.title;
  const doc = await Document.create(data);
  res.status(201).json({ _id: doc._id, title: doc.title, role: 'owner' });
});

export const importDocument = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: `Choose a file to import (${SUPPORTED_EXTENSIONS.join(', ')})` });
  }
  if (!isSupported(req.file.originalname)) {
    return res.status(400).json({ message: `Unsupported file type. Allowed: ${SUPPORTED_EXTENSIONS.join(', ')}` });
  }
  let parsed;
  try {
    parsed = await fileToDocument(req.file);
  } catch (e) {
    if (e.status) throw e;
    return res.status(422).json({ message: 'Could not read that file. It may be corrupted.' });
  }
  const doc = await Document.create({ ...parsed, owner: req.user.id });
  res.status(201).json({ _id: doc._id, title: doc.title, role: 'owner' });
});

export const listDocuments = asyncHandler(async (req, res) => {
  const docs = await Document.find(
    { $or: [{ owner: req.user.id }, { 'sharedWith.user': req.user.id }] },
    '_id title updatedAt owner sharedWith'
  )
    .populate('owner', 'name email')
    .sort({ updatedAt: -1 });

  res.json(
    docs.map((d) => {
      const role = roleFor(d, req.user.id);
      return {
        _id: d._id,
        title: d.title,
        updatedAt: d.updatedAt,
        owner: { _id: d.owner._id, name: d.owner.name, email: d.owner.email },
        role,
        sharedCount: role === 'owner' ? d.sharedWith.length : undefined,
      };
    })
  );
});

export const getDocument = asyncHandler(async (req, res) => {
  const found = await loadWithAccess(req, res, 'view');
  if (found) res.json(present(found.doc, found.role));
});

export const updateDocument = asyncHandler(async (req, res) => {
  const found = await loadWithAccess(req, res, 'edit');
  if (!found) return;
  const { doc } = found;
  if (req.body.title !== undefined) doc.title = req.body.title;
  if (req.body.content !== undefined) doc.content = cleanContent(req.body.content);
  await doc.save();
  res.json(present(doc, found.role));
});

export const deleteDocument = asyncHandler(async (req, res) => {
  const found = await loadWithAccess(req, res, 'owner');
  if (!found) return;
  await found.doc.deleteOne();
  res.json({ message: 'Document deleted' });
});

export const shareDocument = asyncHandler(async (req, res) => {
  const found = await loadWithAccess(req, res, 'owner');
  if (!found) return;
  const { doc } = found;
  const email = String(req.body.email || '').toLowerCase().trim();
  const role = req.body.role || 'editor';

  if (!email) return res.status(400).json({ message: 'Enter the email of the person to share with' });
  if (!['viewer', 'editor'].includes(role)) return res.status(400).json({ message: 'Role must be viewer or editor' });

  const target = await User.findOne({ email });
  if (!target) return res.status(404).json({ message: 'No user found with that email' });
  if (String(target._id) === String(doc.owner._id))
    return res.status(400).json({ message: 'You already own this document' });

  const existing = doc.sharedWith.find((s) => String(s.user._id) === String(target._id));
  if (existing) existing.role = role;
  else doc.sharedWith.push({ user: target, role });
  await doc.save();
  await doc.populate('sharedWith.user', 'name email');
  res.json({ sharedWith: sharingList(doc) });
});

export const unshareDocument = asyncHandler(async (req, res) => {
  const found = await loadWithAccess(req, res, 'owner');
  if (!found) return;
  const { doc } = found;
  doc.sharedWith = doc.sharedWith.filter((s) => String(s.user._id) !== req.params.userId);
  await doc.save();
  res.json({ sharedWith: sharingList(doc) });
});
