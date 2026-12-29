import { readFileSync } from "node:fs";
import { validate } from "@readme/openapi-parser";
import type { Router } from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { app } from "../app.ts";
import { authRouter } from "../auth/auth.router.ts";
import { mediaRouter } from "../media/media.router.ts";
import { docsRouter } from "./docs.router.ts";

const DESCRIPTION_PATH = "docs/openapi.yaml";

// Express does not expose the path a router is mounted on, so list it here.
// A test below checks these paths.
const describedRouters = new Map<Router, string>([
  [authRouter, "/auth"],
  [mediaRouter, "/media"],
]);

const HTTP_METHODS = new Set([
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
  "trace",
]);

// Express has `match` on each layer, but its types do not include it.
type Layer = Router["stack"][number] & { match(path: string): unknown };

function matches(layer: Router["stack"][number], path: string): boolean {
  return Boolean((layer as Layer).match(path));
}

function endpointsInCode(): string[] {
  return [...describedRouters].flatMap(([router, prefix]) =>
    router.stack.flatMap(({ route }) => {
      if (route === undefined) {
        return [];
      }
      const path = `${prefix}${route.path === "/" ? "" : route.path}`;
      const methods = new Set(route.stack.map(({ method }) => method));
      return [...methods].map(
        (method) => `${method} ${path.replace(/:(\w+)/g, "{$1}")}`,
      );
    }),
  );
}

function endpointsInDescription(): string[] {
  const { paths } = parse(readFileSync(DESCRIPTION_PATH, "utf8")) as {
    paths: Record<string, Record<string, unknown>>;
  };
  return Object.entries(paths).flatMap(([path, item]) =>
    Object.keys(item)
      .filter((key) => HTTP_METHODS.has(key))
      .map((method) => `${method} ${path}`),
  );
}

describe("GET /docs", () => {
  it("shows the page without login", async () => {
    const res = await request(app).get("/docs").redirects(1);

    expect(res.status).toBe(200);
    expect(res.text).toContain('id="swagger-ui"');
  });
});

describe("docs/openapi.yaml", () => {
  it("is a valid OpenAPI description", async () => {
    expect(await validate(DESCRIPTION_PATH)).toMatchObject({ valid: true });
  });

  it("has the same endpoints as the code", () => {
    expect(endpointsInDescription().sort()).toEqual(endpointsInCode().sort());
  });

  it("covers every mounted router and route", () => {
    const known: unknown[] = [...describedRouters.keys(), docsRouter];
    const appLayers = app.router.stack;
    const routerLayers = [...describedRouters.keys()].flatMap(
      ({ stack }) => stack,
    );
    // Middleware without a path runs for "/" too. Anything else that is not a
    // route is an endpoint the test above cannot see.
    const hidden = [...appLayers, ...routerLayers].filter(
      (layer) =>
        layer.route === undefined &&
        !known.includes(layer.handle) &&
        ("stack" in layer.handle || !matches(layer, "/")),
    );

    expect(appLayers.filter(({ route }) => route !== undefined)).toEqual([]);
    expect(hidden).toEqual([]);
  });

  it.each(
    [...describedRouters].map(([router, prefix]) => ({ router, prefix })),
  )("finds a router at $prefix", ({ router, prefix }) => {
    const layers = app.router.stack.filter(({ handle }) => handle === router);

    expect(layers).toHaveLength(1);
    expect(layers.every((layer) => matches(layer, prefix))).toBe(true);
    expect(layers.some((layer) => matches(layer, "/"))).toBe(false);
  });
});
