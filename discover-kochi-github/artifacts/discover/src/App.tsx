import { useEffect, type ReactNode } from 'react';
import { ErrorBoundary } from '@/components/error-boundary';
import NotFound from '@/pages/not-found';
import { Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { Shell } from '@/components/Shell';
import Discovery from '@/pages/Discovery';
import Destination from '@/pages/Destination';
import Login from '@/pages/Login';
import Admin from '@/pages/Admin';

function Router() {
  const [location] = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [location]);
  return (
    <Shell>
      <RoutedErrorBoundary>
        <div key={location} className="dx-route">
          <Switch>
            <Route path="/" component={Discovery} />
            <Route path="/destinations/:id" component={Destination} />
            <Route path="/login" component={Login} />
            <Route path="/admin" component={Admin} />
            <Route component={NotFound} />
          </Switch>
        </div>
      </RoutedErrorBoundary>
    </Shell>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Router />
    </WouterRouter>
  );
}

export default App;
