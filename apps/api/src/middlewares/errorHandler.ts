import { Request, Response, NextFunction } from 'express';
import Anthropic from '@anthropic-ai/sdk';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction) {
  if (err instanceof Anthropic.APIError) {
    res.status(err.status ?? 500).json({ status: err.status ?? 500, message: err.message });
    return;
  }

  if (err instanceof SyntaxError) {
    res.status(500).json({ status: 500, message: 'AI returned malformed response.' });
    return;
  }

  const message = err instanceof Error ? err.message : 'Internal server error.';
  res.status(500).json({ status: 500, message });
}
