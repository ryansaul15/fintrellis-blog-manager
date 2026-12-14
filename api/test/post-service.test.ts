import { beforeEach, describe, expect, it, vi } from "vitest";
import { PostNotFound, PostService, PostVersionConflict } from "../src/posts/post-service.js";
import type { Post, PostRepository } from "../src/posts/post.js";

const post: Post = {
  id: "ddd91326-ef73-46a6-b2ae-679c2835bf91",
  title: "Writing useful tests",
  version: 1,
  content: "Give each test a clear reason to exist.",
  author: "Maya Joseph",
  createdAt: new Date("2026-12-01T07:30:00Z"),
  updatedAt: new Date("2026-12-01T07:30:00Z"),
};
const { title, content, author } = post;
const input = { title, content, author };

describe("PostService", () => {
  const repository = {
    list: vi.fn<PostRepository["list"]>(),
    find: vi.fn<PostRepository["find"]>(),
    create: vi.fn<PostRepository["create"]>(),
    update: vi.fn<PostRepository["update"]>(),
    delete: vi.fn<PostRepository["delete"]>(),
  };
  const service = new PostService(repository);

  beforeEach(() => vi.resetAllMocks());

  it("returns the requested page of posts", async () => {
    const pagination = { page: 2, pageSize: 1 };
    const result = { data: [post], meta: { ...pagination, total: 2 } };
    repository.list.mockResolvedValue(result);

    await expect(service.list(pagination)).resolves.toEqual(result);
    expect(repository.list).toHaveBeenCalledWith(pagination);
  });

  it("returns an existing post by ID", async () => {
    repository.find.mockResolvedValue(post);
    await expect(service.get(post.id)).resolves.toEqual(post);
    expect(repository.find).toHaveBeenCalledWith(post.id);
  });

  it("creates a post with the submitted fields", async () => {
    repository.create.mockResolvedValue(post);
    await expect(service.create(input)).resolves.toEqual(post);
    expect(repository.create).toHaveBeenCalledWith(input);
  });

  it("updates a post with one repository operation", async () => {
    const updated = { ...post, title: "Writing reliable tests", version: 2 };
    const changes = { ...input, title: updated.title, version: post.version };
    repository.update.mockResolvedValue({ status: "updated", post: updated });
    await expect(service.update(post.id, changes)).resolves.toEqual(updated);
    expect(repository.update).toHaveBeenCalledWith(post.id, changes);
    expect(repository.find).not.toHaveBeenCalled();
  });

  it("deletes a post", async () => {
    repository.delete.mockResolvedValue(true);
    await expect(service.delete(post.id)).resolves.toBeUndefined();
    expect(repository.delete).toHaveBeenCalledWith(post.id);
  });

  it("reports a missing post for a read, update, or delete", async () => {
    repository.find.mockResolvedValue(null);
    repository.update.mockResolvedValue({ status: "missing" });
    repository.delete.mockResolvedValue(false);

    await expect(service.get(post.id)).rejects.toBeInstanceOf(PostNotFound);
    await expect(service.update(post.id, { ...input, version: post.version })).rejects.toBeInstanceOf(PostNotFound);
    await expect(service.delete(post.id)).rejects.toBeInstanceOf(PostNotFound);
  });

  it("surfaces a version conflict without retrying the write", async () => {
    repository.update.mockResolvedValue({ status: "conflict" });
    await expect(service.update(post.id, { ...input, version: post.version })).rejects.toBeInstanceOf(PostVersionConflict);
    expect(repository.update).toHaveBeenCalledTimes(1);
  });

  it("lets the HTTP layer handle unexpected infrastructure errors", async () => {
    const failure = new Error("Connection unavailable");
    repository.create.mockRejectedValue(failure);
    await expect(service.create(input)).rejects.toBe(failure);
  });
});
