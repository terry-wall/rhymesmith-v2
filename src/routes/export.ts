import { Router } from 'express';
import { ExportController } from '../controllers/export-controller';
import { validationMiddleware } from '../middleware/validation';

const router = Router();
const exportController = new ExportController();

// Mount export at sessions level
router.get('/sessions/:id', validationMiddleware, exportController.exportSession);

export default router;
