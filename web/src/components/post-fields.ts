import type { PostInput } from "../api/posts";

export const postFields = [
  { key: "title", label: "Title", placeholder: "Give your post a title", min: 3, max: 150 },
  { key: "author", label: "Author", placeholder: "Enter the author’s name", min: 2, max: 80 },
  { key: "content", label: "Content", placeholder: "Write your post here…", min: 10, max: 20_000 },
] as const;

export function postValues({ title, author, content }: PostInput): PostInput {
  return { title, author, content };
}
