import { Router } from 'express';
import multer from 'multer';
import { docController } from '../controllers';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.post('/ai', upload.single('file'), docController.summarize);

export default router;
