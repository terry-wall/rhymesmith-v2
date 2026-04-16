import { Router } from 'express';
import { SuggestionController } from '../controllers/suggestion-controller';
import { validationMiddleware } from '../middleware/validation';

const router = Router();
const suggestionController = new SuggestionController();

router.put('/:id', validationMiddleware, suggestionController.updateSuggestion);
router.delete('/:id', validationMiddleware, suggestionController.deleteSuggestion);

export default router;
