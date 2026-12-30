import { Navigate, type RouteObject } from 'react-router';
import {
  ChallengeDetailPage,
  ChallengesPage,
  CircleDetailPage,
  CirclesPage,
  CollabDetailPage,
  CollaborationPage,
  ConnectProfilePage,
  HomeFeedPage,
  NetworkPage,
  OpportunitiesPage,
  PostDetailPage,
  SavedPage,
} from '../modules/connect';
import { DashboardPage } from '../modules/dashboard/DashboardPage';
import {
  EngagementDetailPage,
  EngagementsPage,
  FreelanceDashboardPage,
  FreelancerDetailPage,
  FreelancersPage,
  MarketplaceHomePage,
  MyProjectsPage,
  MyProposalsPage,
  MyServicesPage,
  PostProjectPage,
  ProjectDetailPage,
  ProjectsPage,
  RequestsPage,
  SavedFreelancePage,
  ServiceDetailPage,
  ServicesPage,
} from '../modules/freelancing';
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
import { ModulePreviewPage } from '../modules/shell';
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
          { path: 'dashboard', element: <DashboardPage /> },
          { path: 'onboarding', element: <OnboardingPage /> },
          { path: 'profile', element: <MyProfilePage /> },
          { path: 'profile/edit', element: <EditProfilePage /> },
          { path: 'people/:id', element: <PersonPage /> },
          { path: 'account', element: <AccountPage /> },

          /* U Connect (Step 10 — 8 sections + detail pages) */
          { path: 'connect', element: <HomeFeedPage /> },
          { path: 'connect/posts/:id', element: <PostDetailPage /> },
          { path: 'connect/network', element: <NetworkPage /> },
          {
            path: 'connect/discover',
            element: <Navigate to="/connect/network?tab=discover" replace />,
          },
          {
            path: 'connect/connections',
            element: <Navigate to="/connect/network?tab=connections" replace />,
          },
          { path: 'connect/challenges', element: <ChallengesPage /> },
          { path: 'connect/challenges/:id', element: <ChallengeDetailPage /> },
          { path: 'connect/collaboration', element: <CollaborationPage /> },
          { path: 'connect/collaboration/:id', element: <CollabDetailPage /> },
          { path: 'connect/circles', element: <CirclesPage /> },
          { path: 'connect/circles/:id', element: <CircleDetailPage /> },
          { path: 'connect/opportunities', element: <OpportunitiesPage /> },
          { path: 'connect/profile', element: <ConnectProfilePage /> },
          { path: 'connect/saved', element: <SavedPage /> },

          /* U Freelancing (Step 11 — fixed-price services + project marketplace + differentiators) */
          { path: 'freelancing', element: <MarketplaceHomePage /> },
          { path: 'freelancing/dashboard', element: <FreelanceDashboardPage /> },
          { path: 'freelancing/freelancers', element: <FreelancersPage /> },
          { path: 'freelancing/freelancers/:id', element: <FreelancerDetailPage /> },
          { path: 'freelancing/services', element: <ServicesPage /> },
          { path: 'freelancing/services/:id', element: <ServiceDetailPage /> },
          { path: 'freelancing/projects', element: <ProjectsPage /> },
          { path: 'freelancing/projects/new', element: <PostProjectPage /> },
          { path: 'freelancing/projects/:id', element: <ProjectDetailPage /> },
          { path: 'freelancing/my-services', element: <MyServicesPage /> },
          { path: 'freelancing/my-proposals', element: <MyProposalsPage /> },
          {
            path: 'freelancing/proposals',
            element: <Navigate to="/freelancing/my-proposals" replace />,
          },
          { path: 'freelancing/my-projects', element: <MyProjectsPage /> },
          { path: 'freelancing/requests', element: <RequestsPage /> },
          { path: 'freelancing/engagements', element: <EngagementsPage /> },
          { path: 'freelancing/engagements/:id', element: <EngagementDetailPage /> },
          { path: 'freelancing/saved', element: <SavedFreelancePage /> },

          /* U Learn shell routes (Step 12) */
          { path: 'learn', element: <ModulePreviewPage moduleId="learn" sectionTitle="Browse" /> },
          {
            path: 'learn/saved',
            element: (
              <ModulePreviewPage
                moduleId="learn"
                sectionTitle="Saved resources"
                sectionNote="Bookmarked courses, articles, and external video links."
              />
            ),
          },
          {
            path: 'learn/my-resources',
            element: (
              <ModulePreviewPage
                moduleId="learn"
                sectionTitle="My resources"
                sectionNote="Manage learning links you have published for the community."
              />
            ),
          },

          /* Unified Job Dashboard shell routes (Step 13) */
          { path: 'jobs', element: <ModulePreviewPage moduleId="jobs" sectionTitle="Find jobs" /> },
          {
            path: 'jobs/saved',
            element: (
              <ModulePreviewPage
                moduleId="jobs"
                sectionTitle="Saved jobs"
                sectionNote="Compare saved opportunities before submitting an application."
              />
            ),
          },
          {
            path: 'jobs/applications',
            element: (
              <ModulePreviewPage
                moduleId="jobs"
                sectionTitle="My applications"
                sectionNote="Follow every application and see the exact snapshot shared."
              />
            ),
          },
          {
            path: 'jobs/listings',
            element: (
              <ModulePreviewPage
                moduleId="jobs"
                sectionTitle="My listings"
                sectionNote="Recruiter workspace for posting jobs and reviewing applicants."
              />
            ),
          },

          /* U Chat shell route (Step 14) */
          { path: 'chat', element: <ModulePreviewPage moduleId="chat" /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
