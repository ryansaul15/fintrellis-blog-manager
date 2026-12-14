import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronLeft, ChevronRight, FileText, LayoutGrid, List, Pencil, Plus, Search, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { maxPostSearchLength, postsApi, type Post, type PostSort } from "../api/posts";
import { postKeys } from "../api/post-queries";
import { ErrorState, LoadingState } from "../components/page-state";
import { AuthorName, PostDate, PostExcerpt } from "../components/post-meta";
import { usePostsLocation } from "../post-navigation";

type View = "list" | "grid";
type PostCollectionProps = { posts: Post[]; listState: { postsSearch: string } };

export function PostsList() {
  const [params, setParams] = useSearchParams();
  const { listState } = usePostsLocation();
  const pageParam = params.get("page") ?? "";
  const page = /^(?:[1-9][0-9]{0,5}|1000000)$/.test(pageParam) ? Number(pageParam) : 1;
  const view: View = params.get("view") === "grid" ? "grid" : "list";
  const sortParam = params.get("sort");
  const sort: PostSort = sortParam === "newest" || sortParam === "oldest" ? sortParam : "updated";
  const q = (params.get("q") ?? "").replaceAll("\u0000", "").slice(0, maxPostSearchLength).trim();
  const [searchDraft, setSearchDraft] = useState({ applied: q, value: q });
  const searchInput = useRef<HTMLInputElement>(null);

  if (searchDraft.applied !== q) setSearchDraft({ applied: q, value: q });

  const options = { page, q, sort };
  const query = useQuery({
    queryKey: postKeys.list(options),
    queryFn: ({ signal }) => postsApi.list(options, signal),
  });
  const total = query.data?.meta.total ?? 0;
  const pageSize = query.data?.meta.pageSize ?? 10;
  const pageCount = query.data ? Math.max(1, Math.ceil(total / pageSize)) : page;

  useEffect(() => {
    if (page <= pageCount) return;
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      if (pageCount > 1) next.set("page", String(pageCount));
      else next.delete("page");
      return next;
    }, { replace: true });
  }, [page, pageCount, setParams]);

  const applySearch = useCallback((value: string) => {
    const term = value.trim();
    if (term === q) return;
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      if (term) next.set("q", term);
      else next.delete("q");
      next.delete("page");
      return next;
    }, { replace: true });
  }, [q, setParams]);

  useEffect(() => {
    if (searchDraft.value.trim() === q) return;
    const timer = window.setTimeout(() => applySearch(searchDraft.value), 250);
    return () => window.clearTimeout(timer);
  }, [searchDraft.value, q, applySearch]);

  function clearSearch() {
    setSearchDraft({ applied: q, value: "" });
    applySearch("");
    searchInput.current?.focus();
  }

  function setView(nextView: View) {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      if (nextView === "grid") next.set("view", "grid");
      else next.delete("view");
      return next;
    }, { replace: true });
  }

  function setSort(nextSort: string) {
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      if (nextSort === "updated") next.delete("sort");
      else next.set("sort", nextSort);
      next.delete("page");
      return next;
    }, { replace: true });
  }

  function pageHref(nextPage: number) {
    const next = new URLSearchParams(params);
    if (nextPage > 1) next.set("page", String(nextPage));
    else next.delete("page");
    return { pathname: "/", search: next.toString() };
  }

  return (
    <>
      <header className="page-heading collection-heading">
        <h1>Blog posts</h1>
        <Link className="button button-primary" to="/posts/new" state={listState}>
          <Plus size={18} aria-hidden="true" /> New post
        </Link>
      </header>

      <section className="panel posts-panel" aria-label="Post collection">
        <div className="list-toolbar">
          <form className="collection-search" role="search" onSubmit={(event) => {
            event.preventDefault();
            applySearch(searchDraft.value);
          }}>
            <Search size={17} aria-hidden="true" />
            <label className="visually-hidden" htmlFor="posts-search">Search posts</label>
            <input
              id="posts-search"
              ref={searchInput}
              type="search"
              placeholder="Search by title, author, or content"
              maxLength={maxPostSearchLength}
              value={searchDraft.value}
              onChange={(event) => setSearchDraft({ applied: q, value: event.currentTarget.value })}
            />
            {searchDraft.value && (
              <button type="button" onClick={clearSearch} aria-label="Clear search"><X size={15} aria-hidden="true" /></button>
            )}
          </form>
          <div className="collection-controls">
            <label className="post-sort">
              <span className="visually-hidden">Sort posts</span>
              <select value={sort} onChange={(event) => setSort(event.currentTarget.value)}>
                <option value="updated">Recently updated</option>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </label>
            <div className="view-switch" role="group" aria-label="Post layout">
              <button type="button" onClick={() => setView("list")} aria-pressed={view === "list"} aria-label="List view" title="List view">
                <List size={17} aria-hidden="true" />
              </button>
              <button type="button" onClick={() => setView("grid")} aria-pressed={view === "grid"} aria-label="Grid view" title="Grid view">
                <LayoutGrid size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {query.isPending || page > pageCount ? <LoadingState /> : query.isError ? (
          <ErrorState error={query.error} retry={() => { void query.refetch(); }} />
        ) : query.data.data.length === 0 ? (
          <div className="state">
            <span className="document-tile">{q ? <Search size={21} aria-hidden="true" /> : <FileText size={21} aria-hidden="true" />}</span>
            {q ? (
              <>
                <h2>No matching posts</h2>
                <p>Try a different title, author, or phrase.</p>
                <button className="button button-secondary" type="button" onClick={clearSearch}>Clear search</button>
              </>
            ) : (
              <>
                <h2>No posts yet</h2>
                <p>Create a post to start your collection.</p>
                <Link className="button button-primary" to="/posts/new" state={listState}><Plus size={17} aria-hidden="true" /> New post</Link>
              </>
            )}
          </div>
        ) : (
          <>
            {view === "list"
              ? <PostTable posts={query.data.data} listState={listState} />
              : <PostGrid posts={query.data.data} listState={listState} />}
            <div className="pagination">
              <span role="status">{pageCount > 1
                ? `Showing ${(page - 1) * pageSize + 1}–${Math.min(page * pageSize, total)} of ${total} posts`
                : `${total} ${q ? "matching " : ""}${total === 1 ? "post" : "posts"}`}</span>
              {pageCount > 1 && (
                <nav aria-label="Post pages">
                  {page > 1 && <Link className="button button-secondary" to={pageHref(page - 1)}><ChevronLeft size={16} aria-hidden="true" /> Previous</Link>}
                  {page < pageCount && <Link className="button button-secondary" to={pageHref(page + 1)}>Next <ChevronRight size={16} aria-hidden="true" /></Link>}
                </nav>
              )}
            </div>
          </>
        )}
      </section>
    </>
  );
}

function PostTable({ posts, listState }: PostCollectionProps) {
  return (
    <table className="post-table" aria-label="Blog posts">
      <thead>
        <tr>
          <th scope="col">Title</th>
          <th scope="col" className="table-author">Author</th>
          <th scope="col" className="table-date">Last updated</th>
          <th scope="col" className="table-actions"><span className="visually-hidden">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        {posts.map((post) => (
          <tr key={post.id}>
            <td>
              <div className="post-summary">
                <Link className="post-name" to={`/posts/${post.id}`} state={listState}>{post.title}</Link>
                <PostExcerpt content={post.content} />
                <span className="mobile-meta">{post.author}<span aria-hidden="true"> · </span><PostDate value={post.updatedAt} /></span>
              </div>
            </td>
            <td className="table-author"><AuthorName name={post.author} /></td>
            <td className="table-date"><PostDate value={post.updatedAt} /></td>
            <td className="table-actions">
              <Link className="button button-secondary row-edit" to={`/posts/${post.id}/edit`} state={listState} aria-label={`Edit ${post.title}`}>
                <Pencil size={14} aria-hidden="true" /><span>Edit</span>
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function PostGrid({ posts, listState }: PostCollectionProps) {
  return (
    <ul className="post-grid">
      {posts.map((post) => (
        <li className="panel post-card" key={post.id}>
          <div className="card-top">
            <span className="document-tile"><FileText size={18} aria-hidden="true" /></span>
            <Link className="button button-secondary row-edit" to={`/posts/${post.id}/edit`} state={listState} aria-label={`Edit ${post.title}`}>
              <Pencil size={14} aria-hidden="true" /><span>Edit</span>
            </Link>
          </div>
          <h3><Link className="post-name" to={`/posts/${post.id}`} state={listState}>{post.title}</Link></h3>
          <PostExcerpt content={post.content} />
          <div className="card-meta"><AuthorName name={post.author} /><PostDate value={post.updatedAt} /></div>
        </li>
      ))}
    </ul>
  );
}
