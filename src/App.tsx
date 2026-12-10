import { useEffect, lazy, Suspense } from 'react';
import { Navigate, RouterProvider, createHashRouter } from 'react-router';
import AppLayout, { type AppRouteHandle } from './components/layout/AppLayout/AppLayout';
const EditPage = lazy(() => import('./components/pages/EditPage/EditPage')); 
import LoginPage from './components/pages/LoginPage/LoginPage';
import RunPage from './components/pages/RunPage/RunPage';
import RunRightPanel from './components/pages/RunPage/RunRightPanel/RunRightPanel';
import { ROUTES } from './routes';
import { useLogStore } from './stores/logStore';
import { useScenarioStore } from './stores/scenarioStore';

const runHandle: AppRouteHandle = { rightPanel: <RunRightPanel /> };

const router = createHashRouter([
  { path: ROUTES.login, element: <LoginPage /> },
  {
    element: <AppLayout theme="ocean" />,
    children: [
      { path: ROUTES.run, element: <RunPage />, handle: runHandle },
      { path: ROUTES.edit, element: <Suspense fallback={<p>Opening message editor…</p>}><EditPage /></Suspense> },
    ],
  },
  { path: '*', element: <Navigate to={ROUTES.run} replace /> },
]);

const App = () => {
  const loadScenario = useScenarioStore((state) => state.load);
  const loadSentHistory = useLogStore((state) => state.loadSentHistory);

  useEffect(() => {
    void loadScenario();
    void loadSentHistory();
  }, [loadScenario, loadSentHistory]);

  return <RouterProvider router={router} />;
};

export default App;
