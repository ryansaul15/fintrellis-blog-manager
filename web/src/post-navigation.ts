import { useLocation } from "react-router-dom";

export function usePostsLocation() {
  const { pathname, search, state } = useLocation();
  const candidate: unknown = pathname === "/" ? search : state?.postsSearch;
  const listSearch = typeof candidate === "string" ? candidate : "";
  return {
    listTo: { pathname: "/", search: listSearch },
    listState: { postsSearch: listSearch },
  };
}
