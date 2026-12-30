import type { RouteObject } from 'react-router';
import {
  AdminAuditPage,
  AdminJobsPage,
  AdminOverviewPage,
  AdminReportsPage,
  AdminRolesPage,
  AdminVerificationsPage,
  ApplicationDetailPage,
  ApplicationsPage,
  AssessmentsPage,
  CandidateComparisonPage,
  CareerDnaPage,
  CareerHomePage,
  CareerSimulatorPage,
  CareerTwinPage,
  EmployerApplicationDetailPage,
  EmployerCompanyPage,
  EmployerDashboardPage,
  EmployerJobsPage,
  ExploreJobsPage,
  HiringAnalyticsPage,
  HiringPipelinePage,
  InterviewArenaPage,
  InterviewsPage,
  JobDetailPage,
  PostJobPage,
  ProofToJobPage,
  SavedAndInvitesPage,
  SkillGapPage,
  TalentDiscoveryPage,
  TalentPoolPage,
} from '../modules/career';
import { DashboardPage } from '../modules/dashboard/DashboardPage';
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

          /* U Connect shell routes (Step 10) */
          {
            path: 'connect',
            element: <ModulePreviewPage moduleId="connect" sectionTitle="Feed" />,
          },
          {
            path: 'connect/discover',
            element: (
              <ModulePreviewPage
                moduleId="connect"
                sectionTitle="Discover people"
                sectionNote="Find professionals, freelancers, clients, and learners using the shared profile model."
              />
            ),
          },
          {
            path: 'connect/connections',
            element: (
              <ModulePreviewPage
                moduleId="connect"
                sectionTitle="Connections"
                sectionNote="Review mutual connections and incoming connection requests."
              />
            ),
          },

          /* U Freelancing shell routes (Step 11) */
          {
            path: 'freelancing',
            element: <ModulePreviewPage moduleId="freelancing" sectionTitle="Marketplace" />,
          },
          {
            path: 'freelancing/proposals',
            element: (
              <ModulePreviewPage
                moduleId="freelancing"
                sectionTitle="My proposals"
                sectionNote="Track submitted proposals and review client decisions."
              />
            ),
          },
          {
            path: 'freelancing/projects',
            element: (
              <ModulePreviewPage
                moduleId="freelancing"
                sectionTitle="My projects"
                sectionNote="Client workspace for creating projects and reviewing incoming proposals."
              />
            ),
          },
          {
            path: 'freelancing/engagements',
            element: (
              <ModulePreviewPage
                moduleId="freelancing"
                sectionTitle="Engagements"
                sectionNote="Track milestones and simulated payment status (no money moves)."
              />
            ),
          },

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

          /* U CAREER – Unified Job Dashboard (Candidate Workspace) */
          { path: 'jobs', element: <CareerHomePage /> },
          { path: 'jobs/explore', element: <ExploreJobsPage /> },
          { path: 'jobs/explore/:jobId', element: <JobDetailPage /> },
          { path: 'jobs/career-twin', element: <CareerTwinPage /> },
          { path: 'jobs/career-dna', element: <CareerDnaPage /> },
          { path: 'jobs/skill-gap', element: <SkillGapPage /> },
          { path: 'jobs/proof-to-job', element: <ProofToJobPage /> },
          { path: 'jobs/applications', element: <ApplicationsPage /> },
          { path: 'jobs/applications/:appId', element: <ApplicationDetailPage /> },
          { path: 'jobs/interview-arena', element: <InterviewArenaPage /> },
          { path: 'jobs/simulator', element: <CareerSimulatorPage /> },
          { path: 'jobs/saved', element: <SavedAndInvitesPage /> },
          { path: 'jobs/listings', element: <EmployerJobsPage /> },

          /* U CAREER – Employer & Recruiter Workspace */
          { path: 'employer', element: <EmployerDashboardPage /> },
          { path: 'employer/company', element: <EmployerCompanyPage /> },
          { path: 'employer/jobs', element: <EmployerJobsPage /> },
          { path: 'employer/jobs/new', element: <PostJobPage /> },
          { path: 'employer/jobs/:jobId/edit', element: <PostJobPage /> },
          { path: 'employer/talent-discovery', element: <TalentDiscoveryPage /> },
          { path: 'employer/compare', element: <CandidateComparisonPage /> },
          { path: 'employer/pipeline', element: <HiringPipelinePage /> },
          { path: 'employer/pipeline/:appId', element: <EmployerApplicationDetailPage /> },
          { path: 'employer/assessments', element: <AssessmentsPage /> },
          { path: 'employer/interviews', element: <InterviewsPage /> },
          { path: 'employer/talent-pool', element: <TalentPoolPage /> },
          { path: 'employer/analytics', element: <HiringAnalyticsPage /> },

          /* U CAREER – Platform Administration Workspace */
          { path: 'admin/career', element: <AdminOverviewPage /> },
          { path: 'admin/career/verifications', element: <AdminVerificationsPage /> },
          { path: 'admin/career/jobs', element: <AdminJobsPage /> },
          { path: 'admin/career/reports', element: <AdminReportsPage /> },
          { path: 'admin/career/roles', element: <AdminRolesPage /> },
          { path: 'admin/career/audit', element: <AdminAuditPage /> },

          /* U Chat shell route (Step 14) */
          { path: 'chat', element: <ModulePreviewPage moduleId="chat" /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
