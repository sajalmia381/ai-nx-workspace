import { Request, Response, NextFunction } from 'express';
import { isSupportedMime, summarizeDocument } from '../services/ai.service';

export default {
  async summarize(req: Request, res: Response, next: NextFunction) {
    if (!req.file) {
      res.status(400).json({ status: 400, message: 'No file uploaded. Send a file via multipart/form-data with field name "file".' });
      return;
    }

    const { mimetype, originalname, buffer } = req.file;

    if (!isSupportedMime(mimetype)) {
      res.status(422).json({ status: 422, message: `Unsupported file type: ${mimetype}. Supported: PDF and text-based files.` });
      return;
    }

    try {
      const summary = await summarizeDocument(buffer, mimetype, originalname);
      res.status(200).json({ status: 200, data: summary });
    } catch (err) {
      next(err);
    }
  },
};
