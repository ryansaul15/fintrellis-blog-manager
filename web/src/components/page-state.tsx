import { AlertCircle, FileText, LoaderCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { ApiError, errorMessage } from "../api/posts";

export function LoadingState({ label = "Loading posts…" }: { label?: string }) {
  return <div className="panel state" role="status"><LoaderCircle className="spin" size={22} />{label}</div>;
}

export function ErrorState({ error, retry }: { error: unknown; retry: () => void }) {
  if (error instanceof ApiError && (error.status === 404 || error.problem?.title === "Invalid post ID")) {
    return <MissingState title="Post not found" description="This post may have been deleted or the link is incorrect." />;
  }

  return (
    <div className="panel state" role="alert">
      <AlertCircle size={24} aria-hidden="true" />
      <h2>Couldn’t load this view</h2>
      <p>{errorMessage(error)}</p>
      <button className="button button-secondary" onClick={retry}>Try again</button>
    </div>
  );
}

export function MissingState({ title, description }: { title: string; description: string }) {
  return (
    <div className="panel state">
      <FileText size={24} aria-hidden="true" />
      <h1>{title}</h1>
      <p>{description}</p>
      <Link className="button button-secondary" to="/">Back to posts</Link>
    </div>
  );
}
