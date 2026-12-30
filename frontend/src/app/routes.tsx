import type { RouteObject } from 'react-router';
import { SystemStatusPage } from '../modules/home/SystemStatusPage';
import { CrashPage, NotFoundPage } from './ErrorPages';
import { Layout } from './Layout';

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    errorElement: <CrashPage />,
    children: [
      { index: true, element: <SystemStatusPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
