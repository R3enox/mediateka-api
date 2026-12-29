import type { NextFunction, Request, Response } from "express";
import { Router } from "express";
import { ZodError } from "zod";
import { authenticate } from "../middleware/authenticate.ts";
import { validate } from "../middleware/validate.ts";
import { create, getById, list, remove, update } from "./media.controller.ts";
import {
  createMediaSchema,
  listMediaQuerySchema,
  mediaIdParamsSchema,
  updateMediaSchema,
} from "./media.schema.ts";

export const mediaRouter = Router();

mediaRouter.use(authenticate);

mediaRouter.get("/", validate({ query: listMediaQuerySchema }), list);
mediaRouter.post("/", validate({ body: createMediaSchema }), create);
mediaRouter.get("/:id", validate({ params: mediaIdParamsSchema }), getById);
mediaRouter.patch(
  "/:id",
  validate({ params: mediaIdParamsSchema, body: updateMediaSchema }),
  update,
);
mediaRouter.delete("/:id", validate({ params: mediaIdParamsSchema }), remove);

// Express throws a URIError before `validate` runs when it cannot decode the
// id, for example "%E0". Report it like any other invalid id.
mediaRouter.use(
  (err: unknown, _req: Request, _res: Response, next: NextFunction): void => {
    next(
      err instanceof URIError
        ? new ZodError([
            { code: "custom", path: ["id"], message: "Invalid encoding" },
          ])
        : err,
    );
  },
);
