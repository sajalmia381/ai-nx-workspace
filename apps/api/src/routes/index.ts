import { Router } from 'express';
import docRouter from './doc.route';

const router = Router();

router.use('/doc', docRouter);

export default router;
