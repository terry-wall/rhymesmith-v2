import { Router } from 'express';
import { VerseController } from '../controllers/verse-controller';
import { validationMiddleware } from '../middleware/validation';

const router = Router();
const verseController = new VerseController();

// Note: verse creation is handled via sessions route
router.get('/:id', validationMiddleware, verseController.getVerse);
router.put('/:id', validationMiddleware, verseController.updateVerse);
router.delete('/:id', validationMiddleware, verseController.deleteVerse);

export default router;
