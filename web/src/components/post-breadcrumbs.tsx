import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { usePostsLocation } from "../post-navigation";

export function PostBreadcrumbs({ label, parentId }: { label: string; parentId?: string }) {
  const { listTo, listState } = usePostsLocation();
  return (
    <nav className="breadcrumbs" aria-label="Breadcrumb">
      <Link to={listTo}>All posts</Link>
      {parentId && (
        <>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to={`/posts/${parentId}`} state={listState}>Post</Link>
        </>
      )}
      <ChevronRight size={14} aria-hidden="true" />
      <span aria-current="page">{label}</span>
    </nav>
  );
}
