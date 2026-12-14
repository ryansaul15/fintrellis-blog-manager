import { useEffect, useRef, useState } from "react";
import { Check, FileText, X } from "lucide-react";
import { Link, Outlet, useLocation } from "react-router-dom";

import { usePostsLocation } from "./post-navigation";

export type LayoutContext = { notify: (message: string) => void };

export function Layout() {
  const { pathname } = useLocation();
  const { listTo } = usePostsLocation();
  const [notice, setNotice] = useState<{ message: string } | null>(null);
  const main = useRef<HTMLElement>(null);
  const previousPath = useRef(pathname);

  useEffect(() => {
    if (previousPath.current !== pathname) {
      window.scrollTo(0, 0);
      main.current?.focus({ preventScroll: true });
      previousPath.current = pathname;
    }
  }, [pathname]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 5_000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const context: LayoutContext = { notify: (message) => setNotice({ message }) };
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <div className="shell header-inner">
          <Link className="brand" to={listTo}>
            <span className="brand-icon"><FileText size={19} strokeWidth={2} aria-hidden="true" /></span>
            Post Manager
          </Link>
          <nav className="primary-nav" aria-label="Main navigation">
            <Link to={listTo} className={pathname === "/" || pathname.startsWith("/posts/") ? "nav-active" : undefined} aria-current={pathname === "/" ? "page" : undefined}>Posts</Link>
          </nav>
        </div>
      </header>
      <main id="main-content" className="shell main-content" ref={main} tabIndex={-1}>
        <Outlet context={context} />
      </main>
      <div className="live-region" role="status">
        {notice && <div className="toast"><Check size={18} aria-hidden="true" /><span>{notice.message}</span><button type="button" onClick={() => setNotice(null)} aria-label="Dismiss notification"><X size={16} aria-hidden="true" /></button></div>}
      </div>
    </>
  );
}
