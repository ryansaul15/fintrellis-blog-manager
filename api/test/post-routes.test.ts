import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import pino from "pino";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import type { Post, PostRepository } from "../src/posts/post.js";
import { PostService } from "../src/posts/post-service.js";

const input = { title: "Post title", author: "Maya Joseph", content: "This is a valid post body." };
const post: Post = {
  ...input,
  version: 1,
  id: "ddd91326-ef73-46a6-b2ae-679c2835bf91",
  createdAt: new Date("2026-12-01T07:30:00Z"),
  updatedAt: new Date("2026-12-01T07:30:00Z"),
};

describe("Posts HTTP API", () => {
  const repository = {
    list: vi.fn<PostRepository["list"]>(),
    find: vi.fn<PostRepository["find"]>(),
    create: vi.fn<PostRepository["create"]>(),
    update: vi.fn<PostRepository["update"]>(),
    delete: vi.fn<PostRepository["delete"]>(),
  };
  let server: Server;
  let url: string;

  beforeAll(async () => {
    const app = createApp({
      postService: new PostService(repository),
      logger: pino({ level: "silent" }),
      allowedOrigins: ["http://localhost:5173"],
    });
    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  });

  beforeEach(() => vi.resetAllMocks());

  afterAll(async () => {
    if (server) await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  });

  function send(path: string, body: string, method = "POST") {
    return fetch(`${url}${path}`, { method, body, headers: { "Content-Type": "application/json" } });
  }

  it("serves a liveness endpoint", async () => {
    const response = await fetch(`${url}/health`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
  });

  it("returns the page and pagination metadata", async () => {
    const data = { data: [post], meta: { page: 1, pageSize: 10, total: 1 } };
    repository.list.mockResolvedValue(data);
    const response = await fetch(`${url}/posts`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(JSON.parse(JSON.stringify(data)));
    expect(repository.list).toHaveBeenCalledWith({ page: 1, pageSize: 10 });
  });

  it.each(["page=0", "page=1e2", "page=1&page=2", "pageSize=101", "extra=1", "sort=other", "q=one&q=two", `q=${"x".repeat(121)}`])(
    "rejects invalid list options (%s)",
    async (query) => {
      const response = await fetch(`${url}/posts?${query}`);
      expect(response.status).toBe(400);
      expect(await response.json()).toMatchObject({ type: "validation_error" });
      expect(repository.list).not.toHaveBeenCalled();
    },
  );

  it("creates a post, trims input, and returns its location", async () => {
    repository.create.mockResolvedValue(post);
    const response = await send("/posts", JSON.stringify({ ...input, title: "  Post title " }));
    expect(response.status).toBe(201);
    expect(response.headers.get("location")).toBe(`/api/posts/${post.id}`);
    expect(await response.json()).toMatchObject({ id: post.id, ...input });
    expect(repository.create).toHaveBeenCalledWith(input);
  });

  it("returns field errors and a matching request ID", async () => {
    const response = await send("/posts", JSON.stringify({ title: " ", author: "", content: "too short" }));
    expect(response.status).toBe(400);
    expect(response.headers.get("content-type")).toContain("application/problem+json");
    expect(await response.json()).toMatchObject({
      type: "validation_error",
      status: 400,
      errors: { title: expect.any(Array), author: expect.any(Array), content: expect.any(Array) },
      requestId: response.headers.get("x-request-id"),
    });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it("handles malformed and oversized request bodies", async () => {
    const malformed = await send("/posts", "{title:");
    expect(malformed.status).toBe(400);
    expect(await malformed.json()).toMatchObject({ type: "invalid_json" });
    const oversized = await send("/posts", JSON.stringify({ ...input, content: "a".repeat(132_000) }));
    expect(oversized.status).toBe(413);
    expect(await oversized.json()).toMatchObject({ type: "payload_too_large" });
  });

  it("reads an existing post", async () => {
    repository.find.mockResolvedValue(post);
    const response = await fetch(`${url}/posts/${post.id}`);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: post.id });
  });

  it("validates post IDs before calling the repository", async () => {
    const response = await fetch(`${url}/posts/invalid`);
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ title: "Invalid post ID" });
    expect(repository.find).not.toHaveBeenCalled();
  });

  it("updates and deletes a post", async () => {
    const changes = { ...input, title: "Updated post title", version: post.version };
    const saved = { ...post, ...changes, version: 2 };
    repository.update.mockResolvedValue({ status: "updated", post: saved });
    repository.delete.mockResolvedValue(true);
    const updated = await send(`/posts/${post.id}`, JSON.stringify(changes), "PUT");
    expect(updated.status).toBe(200);
    expect(await updated.json()).toMatchObject({ id: post.id, ...changes, version: 2 });
    expect(repository.update).toHaveBeenCalledWith(post.id, changes);

    const deleted = await fetch(`${url}/posts/${post.id}`, { method: "DELETE" });
    expect(deleted.status).toBe(204);
    expect(await deleted.text()).toBe("");
  });

  it.each([undefined, 0, 1.5, "1"])("rejects a PUT without a valid version (%s)", async (version) => {
    const response = await send(`/posts/${post.id}`, JSON.stringify({ ...input, version }), "PUT");
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ errors: { version: expect.any(Array) } });
    expect(repository.update).not.toHaveBeenCalled();
  });

  it("returns a 409 problem when the saved version is stale", async () => {
    repository.update.mockResolvedValue({ status: "conflict" });
    const response = await send(`/posts/${post.id}`, JSON.stringify({ ...input, version: post.version }), "PUT");
    expect(response.status).toBe(409);
    expect(await response.json()).toMatchObject({
      type: "post_version_conflict",
      status: 409,
      requestId: response.headers.get("x-request-id"),
    });
  });

  it("returns a consistent 404 for missing posts and routes", async () => {
    repository.find.mockResolvedValue(null);
    repository.update.mockResolvedValue({ status: "missing" });
    repository.delete.mockResolvedValue(false);
    const missing = await fetch(`${url}/posts/${post.id}`);
    expect(missing.status).toBe(404);
    expect(await missing.json()).toMatchObject({ type: "post_not_found" });

    const update = await send(`/posts/${post.id}`, JSON.stringify({ ...input, version: post.version }), "PUT");
    expect(update.status).toBe(404);
    const removal = await fetch(`${url}/posts/${post.id}`, { method: "DELETE" });
    expect(removal.status).toBe(404);

    const unknownRoute = await fetch(`${url}/unknown`);
    expect(unknownRoute.status).toBe(404);
    expect(await unknownRoute.json()).toMatchObject({ type: "route_not_found" });
  });

  it("does not expose sensitive failure details", async () => {
    repository.find.mockRejectedValue(new Error("internal database details"));
    const response = await fetch(`${url}/posts/${post.id}`);
    expect(response.status).toBe(500);
    const problem = await response.json();
    expect(problem).toMatchObject({ type: "internal_error", status: 500 });
    expect(JSON.stringify(problem)).not.toContain("internal database details");
    expect(problem).not.toHaveProperty("stack");
  });

  it("allows only configured CORS origins", async () => {
    repository.list.mockResolvedValue({ data: [], meta: { page: 1, pageSize: 10, total: 0 } });
    const allowed = await fetch(`${url}/posts`, { headers: { Origin: "http://localhost:5173" } });
    expect(allowed.headers.get("access-control-allow-origin")).toBe("http://localhost:5173");
    const denied = await fetch(`${url}/posts`, { headers: { Origin: "https://other.example" } });
    expect(denied.headers.get("access-control-allow-origin")).toBeNull();
    expect(denied.headers.get("x-content-type-options")).toBe("nosniff");
  });
});
