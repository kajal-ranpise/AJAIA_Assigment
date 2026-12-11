import { Router } from 'express';
import multer from 'multer';
import * as c from '../controllers/documentController.js';
import { validateId } from '../middleware/validateId.js';
import { requireAuth } from '../middleware/auth.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 2 * 1024 * 1024, files: 1 } });

const router = Router();
router.use(requireAuth);

router.route('/').post(c.createDocument).get(c.listDocuments);
router.post('/import', upload.single('file'), c.importDocument);

router.route('/:id').all(validateId).get(c.getDocument).patch(c.updateDocument).delete(c.deleteDocument);
router.post('/:id/share', validateId, c.shareDocument);
router.delete('/:id/share/:userId', validateId, c.unshareDocument);

export default router;
