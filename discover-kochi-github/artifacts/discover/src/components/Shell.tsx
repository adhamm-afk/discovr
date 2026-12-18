import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";

const GLOW_TARGET_SELECTOR = [
  ".dx-card",
  ".dx-spotlight-glass",
  ".dx-dock",
  ".dx-thing",
  ".dx-info",
  ".dx-chip",
  ".dx-toplink",
  ".dx-btn",
  ".dx-action",
  ".dx-review-card",
  ".dx-login-card",
  ".dx-admin-place",
  ".dx-admin-review",
  ".dx-admin-button",
].join(",");

export function Shell({ children }: { children: ReactNode }) {
  const { user, isLoading, isAuthenticated, login, logout } = useAuth();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let lastEvent: PointerEvent | null = null;

    const applyPointer = () => {
      frame = 0;
      const event = lastEvent;
      if (!event) return;

      root.style.setProperty("--mx", `${event.clientX}px`);
      root.style.setProperty("--my", `${event.clientY}px`);
      if (!root.classList.contains("dx-pointer-active")) {
        root.classList.add("dx-pointer-active");
      }

      const target = (event.target as Element | null)?.closest<HTMLElement>(GLOW_TARGET_SELECTOR);
      if (target) {
        const rect = target.getBoundingClientRect();
        target.style.setProperty("--gx", `${event.clientX - rect.left}px`);
        target.style.setProperty("--gy", `${event.clientY - rect.top}px`);
      }
    };

    const schedule = (event: PointerEvent) => {
      lastEvent = event;
      if (!frame) {
        frame = window.requestAnimationFrame(applyPointer);
      }
    };

    const clearPointer = () => {
      root.classList.remove("dx-pointer-active");
    };

    root.addEventListener("pointermove", schedule, { passive: true });
    root.addEventListener("pointerdown", schedule, { passive: true });
    root.addEventListener("pointerleave", clearPointer, { passive: true });

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      root.removeEventListener("pointermove", schedule);
      root.removeEventListener("pointerdown", schedule);
      root.removeEventListener("pointerleave", clearPointer);
    };
  }, []);

  return (
    <div className="dx" ref={rootRef}>
      <div className="dx-cursor-glow" aria-hidden="true" />
      <header className="dx-top">
        <Link href="/" className="dx-brand" data-testid="link-home">discov<em>er.</em></Link>
        <span className="dx-kicker dx-hide-sm">A little closer · Kochi field guide</span>
        <nav className="dx-topnav" aria-label="Main navigation">
          <Link href="/" className="dx-toplink">Explore places</Link>
          {user?.isAdmin && <Link href="/admin" className="dx-toplink">Guide desk</Link>}
          {!isLoading && (isAuthenticated
            ? <button className="dx-toplink dx-top-button" onClick={logout}>Log out</button>
            : <button className="dx-toplink dx-top-button" onClick={login}>Log in</button>)}
        </nav>
      </header>
      <main className="dx-main">{children}</main>
      <footer className="dx-foot">
        <span className="dx-brand sm">discov<em>er.</em></span>
        <p>A local-first guide to useful places around Kochi. Sample listings are marked; confirm details locally before you go.</p>
      </footer>
    </div>
  );
}
