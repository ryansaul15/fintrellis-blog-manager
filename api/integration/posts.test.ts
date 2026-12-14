import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import type { Server } from "node:http";
import { createRequire } from "node:module";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import pino from "pino";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { createDatabase } from "../src/database.js";
import type { PostInput, PostUpdate } from "../src/posts/post.js";
import { PostService } from "../src/posts/post-service.js";
import { PrismaPostRepository } from "../src/posts/prisma-post-repository.js";

const input: PostInput = {
  title: "Original post title",
  author: "Test Author",
  content: "A post saved in the real PostgreSQL integration suite.",
};
type ApiPost = PostInput & { id: string; version: number };

describe("Posts API with PostgreSQL", () => {
  const schema = `posts_it_${randomUUID().replaceAll("-", "")}`;
  const databaseUrl = new URL(process.env.TEST_DATABASE_URL
    ?? "postgresql://blog:blog@127.0.0.1:5434/blog_manager");
  databaseUrl.searchParams.set("schema", schema);
  const db = createDatabase(databaseUrl.href);
  let schemaCreated = false;
  let server: Server | undefined;
  let baseUrl: string;

  beforeAll(async () => {
    // SQL identifiers cannot be parameters. This name is generated from a fixed prefix and a UUID.
    await db.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
    schemaCreated = true;
    const prismaCli = createRequire(import.meta.url).resolve("prisma/build/index.js");
    await promisify(execFile)(process.execPath, [prismaCli, "migrate", "deploy"], {
      cwd: fileURLToPath(new URL("../", import.meta.url)),
      env: { ...process.env, DATABASE_URL: databaseUrl.href },
      timeout: 25_000,
    });

    const app = createApp({
      postService: new PostService(new PrismaPostRepository(db)),
      logger: pino({ level: "silent" }),
      allowedOrigins: [],
    });
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/posts`;
  }, 30_000);

  beforeEach(async () => {
    await db.post.deleteMany();
  });

  afterAll(async () => {
    const listeningServer = server;
    try {
      if (listeningServer) {
        await new Promise<void>((resolve, reject) => {
          listeningServer.close((error) => error ? reject(error) : resolve());
        });
      }
    } finally {
      try {
        if (schemaCreated) await db.$executeRawUnsafe(`DROP SCHEMA "${schema}" CASCADE`);
      } finally {
        await db.$disconnect();
      }
    }
  });

  async function createPost(data = input) {
    const response = await fetch(baseUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    expect(response.status).toBe(201);
    const post: ApiPost = await response.json();
    expect(response.headers.get("Location")).toBe(`/api/posts/${post.id}`);
    expect(post).toMatchObject({ ...data, version: 1 });
    return post;
  }

  function updatePost(id: string, data: PostUpdate) {
    return fetch(`${baseUrl}/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  }

  it("migrates a fresh schema and persists create, read, paginated list and delete", async () => {
    const first = await createPost();
    const second = await createPost({ ...input, title: "Second post title" });
    await db.post.update({ where: { id: second.id }, data: { updatedAt: new Date("2000-01-01") } });
    const updated = await updatePost(first.id, { ...input, title: "Updated first post", version: first.version });
    expect(updated.status).toBe(200);
    expect(await updated.json()).toMatchObject({ id: first.id, title: "Updated first post", version: 2 });

    const pageOne = await fetch(`${baseUrl}?pageSize=1`);
    expect(pageOne.status).toBe(200);
    expect(await pageOne.json()).toMatchObject({
      data: [{ id: first.id }],
      meta: { page: 1, pageSize: 1, total: 2 },
    });
    const pageTwo = await fetch(`${baseUrl}?page=2&pageSize=1`);
    expect(await pageTwo.json()).toMatchObject({ data: [{ id: second.id }] });

    const read = await fetch(`${baseUrl}/${first.id}`);
    expect(await read.json()).toMatchObject({ id: first.id, title: "Updated first post", version: 2 });
    expect((await fetch(`${baseUrl}/${first.id}`, { method: "DELETE" })).status).toBe(204);
    expect((await fetch(`${baseUrl}/${first.id}`)).status).toBe(404);
    expect((await updatePost(first.id, { ...input, version: 2 })).status).toBe(404);
  });

  it("searches before paginating, treats punctuation literally, and applies the chosen sort", async () => {
    const first = await createPost({ ...input, title: "The 50%_ target" });
    const second = await createPost({ ...input, author: "50%_ Desk" });
    const third = await createPost({ ...input, content: "A target of 50%_ is literal here." });
    const other = await createPost({ ...input, title: "The 50x target" });
    await db.post.update({ where: { id: first.id }, data: { createdAt: new Date("2025-01-01") } });
    await db.post.update({ where: { id: second.id }, data: { createdAt: new Date("2025-01-02") } });
    await db.post.update({ where: { id: third.id }, data: { createdAt: new Date("2025-01-03") } });

    const query = new URLSearchParams({ q: "50%_", sort: "oldest", page: "2", pageSize: "1" });
    const page = await fetch(`${baseUrl}?${query}`);
    expect(page.status).toBe(200);
    expect(await page.json()).toMatchObject({
      data: [{ id: second.id }],
      meta: { page: 2, pageSize: 1, total: 3 },
    });

    query.set("sort", "newest");
    query.set("page", "1");
    const newest = await fetch(`${baseUrl}?${query}`);
    expect(newest.status).toBe(200);
    expect(await newest.json()).toMatchObject({ data: [{ id: third.id }] });

    const caseInsensitive = await fetch(`${baseUrl}?q=TARGET&sort=oldest`);
    expect(caseInsensitive.status).toBe(200);
    const matches = await caseInsensitive.json();
    expect(matches.meta.total).toBe(3);
    expect(matches.data.map(({ id }: ApiPost) => id)).toEqual([first.id, third.id, other.id]);
  });

  it("rejects an older draft and preserves the already saved values", async () => {
    const post = await createPost();
    const saved = { ...input, title: "Title saved by the first editor" };

    expect((await updatePost(post.id, { ...saved, version: post.version })).status).toBe(200);
    const conflict = await updatePost(post.id, { ...input, author: "Stale Editor", version: post.version });
    expect(conflict.status).toBe(409);
    expect(await conflict.json()).toMatchObject({ type: "post_version_conflict" });
    expect(await db.post.findUniqueOrThrow({ where: { id: post.id } })).toMatchObject({ ...saved, version: 2 });

    const reapplied = await updatePost(post.id, { ...saved, author: "Second Editor", version: 2 });
    expect(reapplied.status).toBe(200);
    expect(await reapplied.json()).toMatchObject({ ...saved, author: "Second Editor", version: 3 });
  });

  it("accepts exactly one of two simultaneous saves using the same version", async () => {
    const post = await createPost();
    const candidates = [
      { ...input, title: "First concurrent edit", version: post.version },
      { ...input, title: "Second concurrent edit", version: post.version },
    ];
    const responses = await Promise.all(candidates.map((candidate) => updatePost(post.id, candidate)));
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);

    const winner = candidates[responses.findIndex(({ status }) => status === 200)];
    const saved = await db.post.findUniqueOrThrow({ where: { id: post.id } });
    expect(saved).toMatchObject({ title: winner.title, version: 2 });
  });
});
