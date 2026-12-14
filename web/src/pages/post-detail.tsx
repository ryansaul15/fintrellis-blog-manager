import { useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle, Pencil, Trash2 } from "lucide-react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { errorMessage, postsApi } from "../api/posts";
import { postKeys, postQuery } from "../api/post-queries";
import { ErrorState, LoadingState } from "../components/page-state";
import { PostBreadcrumbs } from "../components/post-breadcrumbs";
import { AuthorName, PostDate } from "../components/post-meta";
import type { LayoutContext } from "../layout";
import { usePostsLocation } from "../post-navigation";

export function PostDetail() {
  const id = useParams().id!;
  const post = useQuery(postQuery(id));
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { notify } = useOutletContext<LayoutContext>();
  const dialog = useRef<HTMLDialogElement>(null);
  const { listTo, listState } = usePostsLocation();
  const deletion = useMutation({
    mutationFn: () => postsApi.delete(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: postKeys.lists });
      queryClient.removeQueries({ queryKey: postKeys.detail(id), exact: true });

      void navigate(listTo, { replace: true });
      notify("Post deleted.");
    },
  });

  return (
    <div className="narrow-page">
      <PostBreadcrumbs label="Post details" />

      {post.isPending ? <LoadingState label="Loading post…" /> : post.isError ? (
        <ErrorState error={post.error} retry={() => { void post.refetch(); }} />
      ) : (
        <article className="panel article">
          <header className="article-header">
            <h1>{post.data.title}</h1>
            <div className="article-actions">
              <Link className="button button-secondary" to={`/posts/${id}/edit`} state={listState}><Pencil size={16} aria-hidden="true" /> Edit</Link>
              <button className="button button-secondary danger-text" type="button" onClick={() => {
                deletion.reset();
                dialog.current?.showModal();
              }}><Trash2 size={16} aria-hidden="true" /> Delete</button>
            </div>
          </header>
          <div className="article-meta">
            <AuthorName name={post.data.author} />
            <span>Updated <PostDate value={post.data.updatedAt} /></span>
          </div>
          <div className="article-body">{post.data.content}</div>
          <dialog
            className="action-dialog"
            ref={dialog}
            aria-labelledby="delete-title"
            aria-describedby="delete-description"
            onCancel={(event) => { if (deletion.isPending) event.preventDefault(); }}
          >
            <h2 id="delete-title">Delete this post?</h2>
            <p id="delete-description"><strong>{post.data.title}</strong> will be permanently removed.</p>
            {deletion.isError && <p className="error-banner" role="alert">{errorMessage(deletion.error)}</p>}
            <div className="dialog-actions">
              <button className="button button-secondary" type="button" autoFocus disabled={deletion.isPending} onClick={() => dialog.current?.close()}>Cancel</button>
              <button className="button button-danger" type="button" disabled={deletion.isPending} onClick={() => deletion.mutate()}>
                {deletion.isPending && <LoaderCircle size={16} className="spin" aria-hidden="true" />}
                {deletion.isPending ? "Deleting…" : "Delete post"}
              </button>
            </div>
          </dialog>
        </article>
      )}
    </div>
  );
}
