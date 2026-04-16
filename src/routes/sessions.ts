import { Router } from 'express';
import { SessionController } from '../controllers/session-controller';
import { validationMiddleware } from '../middleware/validation';

const router = Router();
const sessionController = new SessionController();

router.post('/', validationMiddleware, sessionController.createSession);
router.get('/:id', validationMiddleware, sessionController.getSession);
router.put('/:id', validationMiddleware, sessionController.updateSession);
router.delete('/:id', validationMiddleware, sessionController.deleteSession);
router.get('/', validationMiddleware, sessionController.listSessions);

export default router;
