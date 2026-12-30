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
import { ModuleGate } from '../modules/shell/ModuleGate';
import { UChatPage } from '../modules/chat';
import {
  CareerBridgePage,
  CreateCoursePage,
  InstructorCourseEditorPage,
  InstructorCoursesPage,
  InstructorDashboardPage,
  InstructorReviewsPage,
  LearnAdminApprovalsPage,
  LearnAdminAuditPage,
  LearnAdminCategoriesPage,
  LearnAdminEcosystemPage,
  LearnAdminInstructorsPage,
  LearnAdminOverviewPage,
  LearnAssessmentsPage,
  LearnCertificatesPage,
  LearnCommunityPage,
  LearnCourseDetailPage,
  LearnExplorePage,
  LearnHomePage,
  LearnLabPage,
  LearnLivePage,
  LearnMentorsPage,
  LearnPathDetailPage,
  LearnPathsPage,
  LearnProjectDetailPage,
  LearnProjectsPage,
  LearnResourcesPage,
  LearnRevisionPage,
  LearnSavedPage,
  MentorWorkspacePage,
  MyLearningPage,
  OrganisationWorkspacePage,
  PublicCertificateVerifyPage,
} from '../modules/learn';
import { LegalCompliancePage } from '../modules/legal/LegalCompliancePage';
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
      { path: 'legal', element: <LegalCompliancePage initialTab="terms" /> },
      { path: 'terms', element: <LegalCompliancePage initialTab="terms" /> },
      { path: 'privacy', element: <LegalCompliancePage initialTab="privacy" /> },
      { path: 'cookies', element: <LegalCompliancePage initialTab="cookies" /> },
      { path: 'learn/verify/:code', element: <PublicCertificateVerifyPage /> },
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
          {
            element: <ModuleGate moduleId="connect" />,
            children: [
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
            ],
          },

          /* U Freelancing (Step 11 — fixed-price services + project marketplace + differentiators) */
          {
            element: <ModuleGate moduleId="freelancing" />,
            children: [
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
            ],
          },

          /* U LEARN – Phases 1–3 Complete Learning Ecosystem */
          {
            element: <ModuleGate moduleId="learn" />,
            children: [
              { path: 'learn', element: <LearnHomePage /> },
              { path: 'learn/explore', element: <LearnExplorePage /> },
              { path: 'learn/courses/:courseId', element: <LearnCourseDetailPage /> },
              { path: 'learn/paths', element: <LearnPathsPage /> },
              { path: 'learn/paths/:pathId', element: <LearnPathDetailPage /> },
              { path: 'learn/projects', element: <LearnProjectsPage /> },
              { path: 'learn/projects/:projectId', element: <LearnProjectDetailPage /> },
              { path: 'learn/assessments', element: <LearnAssessmentsPage /> },
              { path: 'learn/lab', element: <LearnLabPage /> },
              { path: 'learn/live', element: <LearnLivePage /> },
              { path: 'learn/mentors', element: <LearnMentorsPage /> },
              { path: 'learn/revision', element: <LearnRevisionPage /> },
              { path: 'learn/community', element: <LearnCommunityPage /> },
              { path: 'learn/certificates', element: <LearnCertificatesPage /> },
              { path: 'learn/portfolio', element: <CareerBridgePage /> },
              { path: 'learn/my-learning', element: <MyLearningPage /> },
              { path: 'learn/resources', element: <LearnResourcesPage /> },
              { path: 'learn/saved', element: <LearnSavedPage /> },
              { path: 'learn/my-resources', element: <InstructorCoursesPage /> },
              { path: 'instructor', element: <InstructorDashboardPage /> },
              { path: 'instructor/courses', element: <InstructorCoursesPage /> },
              { path: 'instructor/courses/new', element: <CreateCoursePage /> },
              { path: 'instructor/courses/:courseId', element: <InstructorCourseEditorPage /> },
              { path: 'instructor/reviews', element: <InstructorReviewsPage /> },
              { path: 'mentor', element: <MentorWorkspacePage /> },
              { path: 'org', element: <OrganisationWorkspacePage /> },
              { path: 'admin/learn', element: <LearnAdminOverviewPage /> },
              { path: 'admin/learn/approvals', element: <LearnAdminApprovalsPage /> },
              { path: 'admin/learn/instructors', element: <LearnAdminInstructorsPage /> },
              { path: 'admin/learn/categories', element: <LearnAdminCategoriesPage /> },
              { path: 'admin/learn/moderation', element: <LearnAdminEcosystemPage /> },
              { path: 'admin/learn/audit', element: <LearnAdminAuditPage /> },
            ],
          },

          /* U CAREER – Unified Job Dashboard (Candidate Workspace) */
          {
            element: <ModuleGate moduleId="jobs" />,
            children: [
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
            ],
          },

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

          /* U Chat – Complete Unified Communication Workspace */
          {
            element: <ModuleGate moduleId="chat" />,
            children: [{ path: 'chat', element: <UChatPage /> }],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
