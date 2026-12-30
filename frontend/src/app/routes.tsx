import type { RouteObject } from 'react-router';
import { LandingPage } from '../modules/home/LandingPage';
import { SystemStatusPage } from '../modules/home/SystemStatusPage';
import { ForSignedIn, ForVisitors } from '../modules/identity';
import { AccountPage } from '../modules/identity/pages/AccountPage';
import { EditProfilePage } from '../modules/identity/pages/EditProfilePage';
import { MyProfilePage } from '../modules/identity/pages/MyProfilePage';
import { OnboardingPage } from '../modules/identity/pages/OnboardingPage';
import { PersonPage } from '../modules/identity/pages/PersonPage';
import { RegisterPage } from '../modules/identity/pages/RegisterPage';
import { SignInPage } from '../modules/identity/pages/SignInPage';
import { VerifyPage } from '../modules/identity/pages/VerifyPage';
import { CrashPage, NotFoundPage } from './ErrorPages';
import { Layout } from './Layout';

export const routes: RouteObject[] = [
  {
    element: <Layout />,
    errorElement: <CrashPage />,
    children: [
      { index: true, element: <LandingPage /> },
      { path: 'status', element: <SystemStatusPage /> },
      {
        element: <ForVisitors />,
        children: [
          { path: 'register', element: <RegisterPage /> },
          { path: 'sign-in', element: <SignInPage /> },
        ],
      },
      {
        element: <ForSignedIn stage="unverified" />,
        children: [{ path: 'verify', element: <VerifyPage /> }],
      },
      {
        element: <ForSignedIn stage="verified" />,
        children: [
          { path: 'onboarding', element: <OnboardingPage /> },
          { path: 'profile', element: <MyProfilePage /> },
          { path: 'profile/edit', element: <EditProfilePage /> },
          { path: 'people/:id', element: <PersonPage /> },
          { path: 'account', element: <AccountPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
