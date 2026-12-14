import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useBlocker, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { postKeys, postQuery } from "../api/post-queries";
import { ApiError, errorMessage, postsApi, type Post, type PostInput } from "../api/posts";
import { ErrorState, LoadingState } from "../components/page-state";
import { PostBreadcrumbs } from "../components/post-breadcrumbs";
import { PostConflictReview } from "../components/post-conflict-review";
import { postFields, postValues } from "../components/post-fields";
import { PostForm } from "../components/post-form";
import type { LayoutContext } from "../layout";
import { usePostsLocation } from "../post-navigation";

const emptyPost = { title: "", author: "", content: "" };

function Editor({ post, refreshFailed }: { post?: Post; refreshFailed?: boolean }) {
  // A background refresh cannot advance the version the draft was based on.
  const [original, setOriginal] = useState(post);
  const [draft, setDraft] = useState(() => postValues(post ?? emptyPost));
  const [review, setReview] = useState<Post | null>(null);
  const reviewButton = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const id = original?.id;
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { notify } = useOutletContext<LayoutContext>();
  const { listTo, listState } = usePostsLocation();
  const dirty = postFields.some(({ key }) => draft[key] !== (original ?? emptyPost)[key]);
  const saved = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    dirty && !saved.current && currentLocation.pathname !== nextLocation.pathname
  );
  const blocked = blocker.state === "blocked";

  useEffect(() => {
    const element = dialog.current;
    if (blocked && element && !element.open) element.showModal();
    if (!blocked && element?.open) element.close();
  }, [blocked]);

  useEffect(() => {
    if (!dirty) return;
    function beforeUnload(event: BeforeUnloadEvent) {
      if (saved.current) return;
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);

  const save = useMutation({
    mutationFn: (input: PostInput) => original
      ? postsApi.update(original.id, input, original.version)
      : postsApi.create(input),
    onSuccess: (post) => {
      saved.current = true;
      queryClient.setQueryData(postKeys.detail(post.id), post);
      void queryClient.invalidateQueries({ queryKey: postKeys.lists });
      if (blocker.state === "blocked") blocker.reset();
      void navigate(`/posts/${post.id}`, { replace: true, state: listState });
      notify(id ? "Changes saved." : "Post created.");
    },
  });
  const latestPost = useMutation({
    mutationFn: (postId: string) => queryClient.fetchQuery(postQuery(postId)),
    onSuccess: setReview,
  });

  function applyReview(values: PostInput) {
    if (!review) return;
    setOriginal(review);
    setDraft(values);
    setReview(null);
    latestPost.reset();
    save.reset();
    heading.current?.focus();
  }

  const conflict = save.error instanceof ApiError && save.error.problem?.type === "post_version_conflict";
  const cancelTo = id ? `/posts/${id}` : listTo;
  const title = id ? "Edit post" : "New post";

  return (
    <>
      <PostBreadcrumbs label={title} parentId={id} />
      <header className="page-heading"><h1 ref={heading} tabIndex={-1}>{title}</h1></header>
      {refreshFailed && <p className="error-banner refresh-error" role="status">Couldn’t refresh the post. Your edits are still available.</p>}
      {conflict && id && (
        <div className="error-banner refresh-error edit-conflict" role="alert">
          <div>
            <strong>This post changed while you were editing.</strong>
            <p>{latestPost.isError ? errorMessage(latestPost.error) : "Review the latest version to keep working on this draft."}</p>
          </div>
          <button className="button button-secondary" type="button" ref={reviewButton} disabled={latestPost.isPending}
            onClick={() => latestPost.mutate(id)}>
            {latestPost.isPending ? "Loading latest…" : "Review changes"}
          </button>
        </div>
      )}
      <PostForm
        key={original?.version}
        values={draft}
        dirty={dirty}
        pending={save.isPending}
        error={conflict ? null : save.error}
        saveBlocked={conflict}
        submitLabel={id ? "Save changes" : "Create post"}
        cancelTo={cancelTo}
        cancelState={listState}
        change={setDraft}
        save={save.mutate}
      />
      {original && review && (
        <PostConflictReview original={original} draft={draft} latest={review} onContinue={applyReview} onCancel={() => {
          setReview(null);
          reviewButton.current?.focus();
        }} />
      )}
      <dialog
        className="action-dialog"
        ref={dialog}
        aria-labelledby="discard-title"
        aria-describedby="discard-description"
        onCancel={(event) => {
          event.preventDefault();
          if (blocker.state === "blocked") blocker.reset();
        }}
      >
        <h2 id="discard-title">Discard unsaved changes?</h2>
        <p id="discard-description">{save.isPending ? "Your post is being saved." : "Your changes will be lost if you leave this page."}</p>
        <div className="dialog-actions">
          <button className="button button-secondary" type="button" autoFocus onClick={() => {
            if (blocker.state === "blocked") blocker.reset();
          }}>Keep editing</button>
          <button className="button button-danger" type="button" disabled={save.isPending} onClick={() => {
            if (blocker.state === "blocked") blocker.proceed();
          }}>Discard changes</button>
        </div>
      </dialog>
    </>
  );
}

export function NewPost() {
  return <div className="narrow-page"><Editor /></div>;
}

export function EditPost() {
  const id = useParams().id!;
  const post = useQuery(postQuery(id));

  return (
    <div className="narrow-page">
      {post.data ? <Editor key={id} post={post.data} refreshFailed={post.isRefetchError} /> : (
        <>
          <PostBreadcrumbs label="Edit post" />
          {post.isPending ? <LoadingState label="Loading post…" /> : <ErrorState error={post.error} retry={() => { void post.refetch(); }} />}
        </>
      )}
    </div>
  );
}
