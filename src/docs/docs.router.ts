import { readFileSync } from "node:fs";
import { Router } from "express";
import swaggerUi from "swagger-ui-express";
import { parse } from "yaml";

// Read once at startup: a missing file or broken YAML stops the server.
const description = parse(
  readFileSync(new URL("../../docs/openapi.yaml", import.meta.url), "utf8"),
) as swaggerUi.JsonObject;

export const docsRouter = Router();

docsRouter.use(swaggerUi.serve);
docsRouter.get("/", swaggerUi.setup(description));
