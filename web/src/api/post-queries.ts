import { queryOptions } from "@tanstack/react-query";
import { postsApi, type PostListOptions } from "./posts";

export const postKeys = {
  lists: ["posts", "list"] as const,
  list: (options: PostListOptions) => ["posts", "list", options] as const,
  detail: (id: string) => ["posts", "detail", id] as const,
};

export const postQuery = (id: string) => queryOptions({
  queryKey: postKeys.detail(id),
  queryFn: ({ signal }) => postsApi.get(id, signal),
});
