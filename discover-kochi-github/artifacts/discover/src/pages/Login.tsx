import { Link } from "wouter";
import { ArrowLeft, Compass, LogIn } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import { usePageMeta } from "@/lib/meta";

export default function Login() {
  usePageMeta("Log in to Discover", "Sign in to share a useful local review. Browsing the Kochi guide is always open.");
  const { login, isAuthenticated, isLoading } = useAuth();
  return <section className="dx-login-page">
    <Link href="/" className="dx-back-link"><ArrowLeft size={15} /> Back to the guide</Link>
    <div className="dx-login-card">
      <span className="dx-login-mark"><Compass size={22} /></span>
      <span className="dx-kicker">A note from the neighbourhood</span>
      <h1>Good places get better with local notes.</h1>
      <p>Sign in to rate a place, share what to expect, and add photos from your visit. You can keep exploring without an account.</p>
      {isLoading ? <div className="dx-login-skeleton" aria-label="Checking sign-in status" />
        : isAuthenticated ? <><p className="dx-success" role="status">You’re signed in. Head back to the place you visited and leave a note.</p><Link className="dx-btn" href="/">Explore the guide</Link></>
          : <button className="dx-btn" onClick={login} data-testid="button-login"><LogIn size={16} /> Log in</button>}
    </div>
    <p className="dx-login-foot">Browsing remains open. No account needed to find directions.</p>
  </section>;
}
