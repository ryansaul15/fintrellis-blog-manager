import type { PostInput, PostListOptions, PostRepository, PostUpdate } from "./post.js";

export class PostNotFound extends Error {
  constructor() {
    super("This post could not be found.");
  }
}

export class PostVersionConflict extends Error {
  constructor() {
    super("This post changed since you opened it.");
  }
}

export class PostService {
  constructor(private readonly repository: PostRepository) {}

  list(options: PostListOptions) {
    return this.repository.list(options);
  }

  async get(id: string) {
    const post = await this.repository.find(id);
    if (!post) throw new PostNotFound();
    return post;
  }

  create(input: PostInput) {
    return this.repository.create(input);
  }

  async update(id: string, input: PostUpdate) {
    const result = await this.repository.update(id, input);
    if (result.status === "missing") throw new PostNotFound();
    if (result.status === "conflict") throw new PostVersionConflict();
    return result.post;
  }

  async delete(id: string) {
    if (!(await this.repository.delete(id))) throw new PostNotFound();
  }
}
