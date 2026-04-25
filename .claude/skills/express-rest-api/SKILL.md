# Express REST API Architecture

**Description:** Layered Express/Node.js REST API architecture used in `apps/api`. Apply whenever adding or modifying routes, controllers, services, or middleware in the API app.

---

## Folder Structure

```
apps/api/src/
├── main.ts                     # Bootstrap: mounts /api router + global errorHandler
├── routes/
│   ├── index.ts                # Aggregates all domain routers under /api
│   └── <domain>.route.ts       # Thin: HTTP verb + middleware chain + controller delegate
├── controllers/
│   ├── index.ts                # Barrel: re-exports all controllers
│   └── <domain>.controller.ts  # Request/response handling, calls service, calls next(err)
├── services/
│   └── <domain>.service.ts     # Business logic, external APIs, data access
└── middlewares/
    └── errorHandler.ts         # Global 4-arg error handler, registered last in main.ts
```

---

## Layer Responsibilities

### Route (`routes/<domain>.route.ts`)
- Create `Router()`, apply middleware (multer, auth, validation), delegate to controller method.
- **No logic here.** One file per domain.
- Register in `routes/index.ts` via `router.use('/<domain>', domainRouter)`.

```typescript
import { Router } from 'express';
import { fooController } from '../controllers';

const router = Router();

router.get('/',        fooController.list);
router.post('/',       fooController.create);
router.get('/:id',     fooController.show);
router.put('/:id',     fooController.update);
router.delete('/:id',  fooController.destroy);

export default router;
```

### Controller (`controllers/<domain>.controller.ts`)
- Export a plain object with named async methods.
- Validate request shape (missing fields, bad params) — return early with `res.status(4xx).json(...)`.
- Call service, then `res.json({ status, data })` on success.
- On thrown errors: call `next(err)` — never `res.status(500)` directly.

```typescript
import { Request, Response, NextFunction } from 'express';
import { fooService } from '../services/foo.service';

export default {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const items = await fooService.findAll();
      res.status(200).json({ status: 200, data: items });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction) {
    const { name } = req.body;
    if (!name) {
      res.status(400).json({ status: 400, message: 'name is required.' });
      return;
    }
    try {
      const item = await fooService.create({ name });
      res.status(201).json({ status: 201, data: item });
    } catch (err) {
      next(err);
    }
  },
};
```

### Service (`services/<domain>.service.ts`)
- Pure business logic: no `req`, no `res`, no Express types.
- Export named functions or a plain object.
- Throws plain `Error` (or typed subclasses) — the controller calls `next(err)`.

```typescript
export async function findAll() {
  // DB query, external API call, etc.
}

export async function create(data: { name: string }) {
  // Validate, transform, persist
}
```

### Global Error Handler (`middlewares/errorHandler.ts`)
- Must be a **4-argument** function `(err, req, res, next)` — Express identifies it by arity.
- Registered **last** in `main.ts` via `app.use(errorHandler)`.
- Distinguish error types (library errors, validation errors, generic) and return consistent `{ status, message }`.

```typescript
import { Request, Response, NextFunction } from 'express';

export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction) {
  // Handle known error types first, then fall through to generic 500
  const message = err instanceof Error ? err.message : 'Internal server error.';
  res.status(500).json({ status: 500, message });
}
```

### Routes Barrel (`routes/index.ts`)
```typescript
import { Router } from 'express';
import fooRouter from './foo.route';
import barRouter from './bar.route';

const router = Router();
router.use('/foo', fooRouter);
router.use('/bar', barRouter);

export default router;
```

### Controllers Barrel (`controllers/index.ts`)
```typescript
export { default as fooController } from './foo.controller';
export { default as barController } from './bar.controller';
```

---

## Response Shape Convention

All responses use `{ status: number, data?: T, message?: string }`:

| Scenario | HTTP | Body |
|---|---|---|
| Success (list/show) | 200 | `{ status: 200, data: ... }` |
| Created | 201 | `{ status: 201, data: ... }` |
| Bad request / missing field | 400 | `{ status: 400, message: "..." }` |
| Unsupported input | 422 | `{ status: 422, message: "..." }` |
| Server / service error | 500 | `{ status: 500, message: "..." }` |

---

## Checklist: Adding a New Domain

1. **Service** — create `src/services/<domain>.service.ts`, export business logic functions.
2. **Controller** — create `src/controllers/<domain>.controller.ts`, export default object with named methods. Add to `controllers/index.ts` barrel.
3. **Route** — create `src/routes/<domain>.route.ts`, wire verbs to controller methods. Register in `routes/index.ts`.
4. **No changes needed** to `main.ts` or `middlewares/errorHandler.ts`.

---

## File Naming

| Layer | Convention | Example |
|---|---|---|
| Route | `<domain>.route.ts` | `user.route.ts` |
| Controller | `<domain>.controller.ts` | `user.controller.ts` |
| Service | `<domain>.service.ts` | `user.service.ts` |
| Middleware | `<name>.ts` (camelCase) | `errorHandler.ts`, `attachUser.ts` |

---

## Real Example: `/api/doc/ai`

```
routes/doc.route.ts        POST /ai  →  multer  →  docController.summarize
controllers/doc.controller.ts         validates file, calls service, next(err)
services/ai.service.ts                calls Claude API, returns DocumentSummary
middlewares/errorHandler.ts           catches Anthropic.APIError, SyntaxError, generic
```

This is the canonical pattern for all new endpoints in this project.
