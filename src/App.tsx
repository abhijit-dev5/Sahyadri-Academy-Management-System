import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import Layout from '@/components/Layout';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import Students from '@/pages/Students';
import Courses from '@/pages/Courses';
import Batches from '@/pages/Batches';
import Attendance from '@/pages/Attendance';
import StudyRoom from '@/pages/StudyRoom';
import Fees from '@/pages/Fees';
import Notices from '@/pages/Notices';
import { Spinner } from '@/components/ui';

const VALID_ROUTES = ['/', '/students', '/courses', '/batches', '/attendance', '/study-room', '/fees', '/notices'];

function useHashRoute() {
  const [route, setRoute] = useState(() => window.location.hash.replace('#', '') || '/');
  useEffect(() => {
    const onHash = () => setRoute(window.location.hash.replace('#', '') || '/');
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  const navigate = (path) => {
    window.location.hash = path;
    setRoute(path);
  };
  return [route, navigate];
}

function Shell() {
  const { admin, loading } = useAuth();
  const [route, navigate] = useHashRoute();

  if (loading) {
    return (
      <div className="login-wrap">
        <Spinner label="Loading..." />
      </div>
    );
  }

  if (!admin) return <Login />;

  const page = VALID_ROUTES.includes(route) ? route : '/';

  const pages = {
    '/': <Dashboard />,
    '/students': <Students />,
    '/courses': <Courses />,
    '/batches': <Batches />,
    '/attendance': <Attendance />,
    '/study-room': <StudyRoom />,
    '/fees': <Fees />,
    '/notices': <Notices />,
  };

  return (
    <Layout currentPage={page} onNavigate={navigate}>
      {pages[page]}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Shell />
    </AuthProvider>
  );
}
