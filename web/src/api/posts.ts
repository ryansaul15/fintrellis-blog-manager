export type PostInput = {
  title: string;
  author: string;
  content: string;
};

export type Post = PostInput & {
  id: string;
  createdAt: string;
  updatedAt: string;
  version: number;
};

export type PostSort = "updated" | "newest" | "oldest";
export type PostListOptions = { page: number; q: string; sort: PostSort };

export const maxPostSearchLength = 120;

export type PostPage = {
  data: Post[];
  meta: { page: number; pageSize: number; total: number };
};

type Problem = {
  type?: string;
  title?: string;
  detail?: string;
  errors?: Record<string, string[]>;
  requestId?: string;
};

export class ApiError extends Error {
  constructor(readonly status: number, readonly problem?: Problem) {
    super(problem?.detail || "The request could not be completed.");
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json, application/problem+json");
  if (options.body) headers.set("Content-Type", "application/json");

  let response: Response;
  try {
    response = await fetch(`/api${path}`, { ...options, headers });
  } catch (error) {
    if (options.signal?.aborted) throw error;
    throw new Error("Couldn’t reach the server. Check your connection and try again.");
  }

  if (!response.ok) {
    const problem = await response.json().catch(() => undefined);
    throw new ApiError(response.status, problem);
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

export const postsApi = {
  list: ({ page, q, sort }: PostListOptions, signal?: AbortSignal) => {
    const params = new URLSearchParams({ page: String(page), sort });
    if (q) params.set("q", q);
    return request<PostPage>(`/posts?${params}`, { signal });
  },
  get: (id: string, signal?: AbortSignal) => request<Post>(`/posts/${encodeURIComponent(id)}`, { signal }),
  create: (input: PostInput) => request<Post>("/posts", {
    method: "POST",
    body: JSON.stringify(input),
  }),
  update: (id: string, input: PostInput, version: number) => request<Post>(`/posts/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify({ ...input, version }),
  }),
  delete: (id: string) => request<void>(`/posts/${encodeURIComponent(id)}`, { method: "DELETE" }),
};

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
