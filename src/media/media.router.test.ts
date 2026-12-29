import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("an item address that cannot be decoded", () => {
  it.each(["get", "patch", "delete"] as const)(
    "returns 400 with an id error for %s",
    async (method) => {
      const res = await agent[method]("/media/%E0");

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.id");
    },
  );

  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media/%E0");

    expect(res.status).toBe(401);
  });
});

describe("GET /media", () => {
  async function listTitles(query: string): Promise<string[]> {
    const res = await agent.get(`/media?${query}`);
    expect(res.status).toBe(200);
    const { items } = res.body as { items: { title: string }[] };
    return items.map((item) => item.title);
  }

  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });

  describe("filtered by type", () => {
    // Listed from the oldest to the newest.
    const seed = [
      { title: "Book three", type: "book", status: "completed", rating: 3 },
      { title: "Movie", type: "movie", status: "completed", rating: 4 },
      { title: "Book planned", type: "book", status: "planned" },
      { title: "Series", type: "series", status: "in_progress" },
      { title: "Book unrated", type: "book", status: "completed" },
      { title: "Game old", type: "game", status: "planned" },
      { title: "Book five", type: "book", status: "completed", rating: 5 },
      { title: "Game new", type: "game", status: "planned" },
    ];

    beforeEach(async () => {
      for (const item of seed) {
        await agent.post("/media").send(item);
      }
    });

    it.each([
      [
        "type=book",
        ["Book five", "Book unrated", "Book planned", "Book three"],
      ],
      ["type=movie", ["Movie"]],
      ["type=series", ["Series"]],
      ["type=game", ["Game new", "Game old"]],
      [
        "type=book&status=completed",
        ["Book five", "Book unrated", "Book three"],
      ],
      [
        "type=book&sort=rating",
        ["Book five", "Book three", "Book unrated", "Book planned"],
      ],
    ])("lists only the matching items: %s", async (query, expected) => {
      expect(await listTitles(query)).toEqual(expected);
    });

    it("lists items of every type without the filter", async () => {
      expect(await listTitles("")).toHaveLength(seed.length);
    });

    it("filters and sorts the list before it is divided into pages", async () => {
      const query =
        "type=book&status=completed&sort=rating&order=asc&perPage=2";

      const pages = [
        await listTitles(`${query}&page=1`),
        await listTitles(`${query}&page=2`),
      ];

      expect(pages).toEqual([["Book three", "Book five"], ["Book unrated"]]);
    });

    it.each([
      ["type=book&perPage=3", 3, 4, 2],
      ["type=book&status=completed&perPage=2", 2, 3, 2],
      ["type=book&perPage=3&page=9", 0, 4, 2],
      ["type=movie&status=planned", 0, 0, 0],
    ])(
      "counts only the matching items: %s",
      async (query, itemsOnPage, totalItems, totalPages) => {
        const res = await agent.get(`/media?${query}`);

        expect(res.status).toBe(200);
        expect(res.body).toMatchObject({ totalItems, totalPages });
        const { items } = res.body as { items: unknown[] };
        expect(items).toHaveLength(itemsOnPage);
      },
    );

    it("leaves out the items of another user", async () => {
      const other = request.agent(app);
      await other
        .post("/auth/register")
        .send({ email: "other@example.com", password: "password123" });
      await other.post("/media").send({ title: "Other game", type: "game" });

      const res = await other.get("/media?type=game");

      expect(res.body).toMatchObject({
        items: [{ title: "Other game" }],
        totalItems: 1,
      });
    });
  });

  it("returns 401 without a session for an invalid type", async () => {
    const res = await request(app).get("/media?type=podcast");

    expect(res.status).toBe(401);
  });

  describe("sorted by rating", () => {
    // Listed from the oldest to the newest.
    const seed = [
      { title: "Three old", type: "book", status: "completed", rating: 3 },
      { title: "Planned old", type: "book", status: "planned" },
      { title: "Unrated", type: "book", status: "completed" },
      { title: "Five", type: "book", status: "completed", rating: 5 },
      { title: "One", type: "book", status: "completed", rating: 1 },
      { title: "Planned new", type: "book", status: "planned" },
      { title: "Three new", type: "book", status: "completed", rating: 3 },
    ];
    const descending = [
      "Five",
      "Three new",
      "Three old",
      "One",
      "Planned new",
      "Unrated",
      "Planned old",
    ];
    const ascending = [
      "One",
      "Three new",
      "Three old",
      "Five",
      "Planned new",
      "Unrated",
      "Planned old",
    ];

    beforeEach(async () => {
      for (const item of seed) {
        await agent.post("/media").send(item);
      }
    });

    it.each([
      ["sort=rating", descending],
      ["sort=rating&order=desc", descending],
      ["sort=rating&order=asc", ascending],
      ["sort=rating&status=planned", ["Planned new", "Planned old"]],
      ["sort=rating&page=2", []],
      ["sort=rating&status=in_progress", []],
    ])(
      "orders rated items, then unrated ones, newest first on ties: %s",
      async (query, expected) => {
        expect(await listTitles(query)).toEqual(expected);
      },
    );

    it("sorts the filtered list before it is divided into pages", async () => {
      const query = "sort=rating&order=asc&status=completed&perPage=2";

      const pages = [
        await listTitles(`${query}&page=1`),
        await listTitles(`${query}&page=2`),
        await listTitles(`${query}&page=3`),
      ];

      expect(pages).toEqual([
        ["One", "Three new"],
        ["Three old", "Five"],
        ["Unrated"],
      ]);
    });

    it("keeps the totals of the filtered list", async () => {
      const res = await agent.get(
        "/media?sort=rating&status=completed&perPage=2",
      );

      expect(res.body).toMatchObject({ totalItems: 5, totalPages: 3 });
    });
  });

  it.each([
    ["type=podcast", ["type"]],
    ["type=", ["type"]],
    ["type=BOOK", ["type"]],
    ["type=book&type=book", ["type"]],
    ["type=book&type=movie", ["type"]],
    ["type=podcast&status=done", ["status", "type"]],
    ["type=podcast&order=asc", ["order", "type"]],
    ["sort=title", ["sort"]],
    ["sort=", ["sort"]],
    ["sort=RATING", ["sort"]],
    ["sort=rating&sort=rating", ["sort"]],
    ["sort=rating&order=up", ["order"]],
    ["sort=rating&order=", ["order"]],
    ["sort=rating&order=ASC", ["order"]],
    ["sort=rating&order=asc&order=desc", ["order"]],
    ["order=asc", ["order"]],
    ["order=desc", ["order"]],
    ["order=up", ["order"]],
    ["page=0&order=asc", ["order", "page"]],
    ["sort=title&order=asc", ["sort"]],
  ])("rejects an invalid type or sorting: %s", async (query, fields) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    const { errors } = res.body as { errors: Record<string, string[]> };
    expect(Object.keys(errors).sort()).toEqual(fields);
    // One message per field.
    expect(Object.values(errors).flat()).toHaveLength(fields.length);
  });

  it("returns 401 without a session for invalid sorting", async () => {
    const res = await request(app).get("/media?sort=title");

    expect(res.status).toBe(401);
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });
});
