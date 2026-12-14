export type PostInput = {
  title: string;
  content: string;
  author: string;
};

export type Post = PostInput & {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  version: number;
};

export type PostUpdate = PostInput & { version: number };

export type UpdateResult =
  | { status: "updated"; post: Post }
  | { status: "conflict" }
  | { status: "missing" };

export type Pagination = { page: number; pageSize: number };

export const postSorts = ["updated", "newest", "oldest"] as const;
export type PostSort = (typeof postSorts)[number];
export type PostListOptions = Pagination & { q?: string; sort?: PostSort };

export type PostPage = {
  data: Post[];
  meta: Pagination & { total: number };
};

export interface PostRepository {
  list(options: PostListOptions): Promise<PostPage>;
  find(id: string): Promise<Post | null>;
  create(input: PostInput): Promise<Post>;
  update(id: string, input: PostUpdate): Promise<UpdateResult>;
  delete(id: string): Promise<boolean>;
}
