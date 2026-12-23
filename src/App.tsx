// Original App.tsx preserved for restoration; every previous import and route remains below as a comment.
// import ContributorOnly from "@/components/auth/ContributorOnly";
// import { lazy, Suspense } from "react";
// import Docs from "./pages/Docs";
// import { Toaster } from "@/components/ui/toaster";
// import { Toaster as Sonner } from "@/components/ui/sonner";
// import { TooltipProvider } from "@/components/ui/tooltip";
// import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
// import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
// import AdminLayout from "./components/admin/AdminLayout";
//
// // Route Code Splitting: Lazy load page components to minimize initial JS bundle size
// const Index = lazy(() => import("./pages/Index"));
// const BetaRequest = lazy(() => import("./pages/BetaRequest"));
// const Contact = lazy(() => import("./pages/Contact"));
// const Login = lazy(() => import("./pages/Login"));
// const OAuthConsent = lazy(() => import("./pages/OAuthConsent"));
// const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
// const ResetPassword = lazy(() => import("./pages/ResetPassword"));
// const EmailVerified = lazy(() => import("./pages/EmailVerified"));
// const Feed = lazy(() => import("./pages/Feed"));
// const Profile = lazy(() => import("./pages/Profile"));
// const Overview = lazy(() => import("./pages/dashboard/Overview"));
// const DashContributions = lazy(() => import("./pages/dashboard/DashContributions"));
// const ReputationPage = lazy(() => import("./pages/dashboard/Reputation"));
// const AnalyticsDash = lazy(() => import("./pages/dashboard/Analytics"));
// const DashReferrals = lazy(() => import("./pages/dashboard/Referrals"));
// const DashSettings = lazy(() => import("./pages/dashboard/Settings"));
// const DashFeedback = lazy(() => import("./pages/dashboard/Feedback"));
//
// const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
// const Dashboard = lazy(() => import("./pages/admin/Dashboard"));
// const ContactsManager = lazy(() => import("./pages/admin/ContactsManager"));
// const DocsManager = lazy(() => import("./pages/admin/DocsManager"));
// const ContributionsManager = lazy(() => import("./pages/admin/ContributionsManager"));
// const ContributeTasksManager = lazy(() => import("./pages/admin/ContributeTasksManager"));
// const PointsManager = lazy(() => import("./pages/admin/PointsManager"));
// const UsersManager = lazy(() => import("./pages/admin/UsersManager"));
// const SettingsManager = lazy(() => import("./pages/admin/SettingsManager"));
// const AnalyticsPage = lazy(() => import("./pages/admin/AnalyticsPage"));
// const BetaRequestsManager = lazy(() => import("./pages/admin/BetaRequestsManager"));
// const ProjectRequestsManager = lazy(() => import("./pages/admin/ProjectRequestsManager"));
// const ReportsManager = lazy(() => import("./pages/admin/ReportsManager"));
// const ProjectsManager = lazy(() => import("./pages/admin/ProjectsManager"));
// const ContributorsManager = lazy(() => import("./pages/admin/ContributorsManager"));
//
// const ProjectOverview = lazy(() => import("./pages/project/ProjectOverview"));
// const ProjectContributors = lazy(() => import("./pages/project/ProjectContributors"));
// const ProjectActivity = lazy(() => import("./pages/project/ProjectActivity"));
// const ProjectEvaluate = lazy(() => import("./pages/project/ProjectEvaluate"));
// const ProjectAnalytics = lazy(() => import("./pages/project/ProjectAnalytics"));
// const ProjectAIAnalyst = lazy(() => import("./pages/project/ProjectAIAnalyst"));
// const ProjectSettings = lazy(() => import("./pages/project/ProjectSettings"));
//
// const Changelog = lazy(() => import("./pages/Changelog"));
// const Privacy = lazy(() => import("./pages/Privacy"));
// const Terms = lazy(() => import("./pages/Terms"));
// const NotFound = lazy(() => import("./pages/NotFound"));
// const ProjectRequest = lazy(() => import("./pages/ProjectRequest"));
// const ProjectDetail = lazy(() => import("./pages/ProjectDetail"));
// const AdminProjectDetail = lazy(() => import("./pages/admin/ProjectDetail"));
//
// const queryClient = new QueryClient();
//
// const PageLoader = () => (
//   <div className="min-h-screen flex flex-col items-center justify-center bg-background gap-4">
//     <div className="flex items-center gap-2">
//       <img src="/logo.png" alt="RaidFi" className="w-8 h-8" />
//       <span className="text-xl font-bold text-gradient tracking-tight" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
//         RaidFi
//       </span>
//     </div>
//     <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
//     <p className="text-xs text-muted-foreground tracking-wide font-medium">Launching soon</p>
//   </div>
// );
//
// const BetaAccessRedirect = () => {
//   const location = useLocation();
//   return <Navigate to={`/signup${location.search}`} replace />;
// };
//
// const App = () => (
//   <QueryClientProvider client={queryClient}>
//     <TooltipProvider>
//       <Toaster />
//       <Sonner />
//       <BrowserRouter>
//         <Suspense fallback={<PageLoader />}>
//           <Routes>
//             <Route path="/" element={<Index />} />
//             <Route path="/index" element={<Navigate to="/" replace />} />
//             <Route path="/beta" element={<BetaRequest />} />
//             <Route path="/waitlist" element={<Navigate to="/beta" replace />} />
//             <Route path="/waitlist/confirmed" element={<Navigate to="/beta" replace />} />
//             <Route path="/contact" element={<Contact />} />
//             <Route path="/login" element={<Login />} />
//             <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
//             <Route path="/signup" element={<Login />} />
//             <Route path="/beta-access" element={<BetaAccessRedirect />} />
//             <Route path="/forgot-password" element={<ForgotPassword />} />
//             <Route path="/reset-password" element={<ResetPassword />} />
//             <Route path="/email-verified" element={<EmailVerified />} />
//             <Route path="/whitepaper" element={<Navigate to="/docs" replace />} />
//             <Route path="/docs" element={<Docs />} />
//             <Route path="/docs/:slug" element={<Docs />} />
//             <Route path="/changelog" element={<Changelog />} />
//             <Route path="/privacy" element={<Privacy />} />
//             <Route path="/terms" element={<Terms />} />
//             <Route path="/contributions" element={<Navigate to="/dashboard/contributions" replace />} />
//             <Route path="/feed" element={<Feed />} />
//             <Route path="/explore" element={<Feed />} />
//             <Route path="/project-request" element={<ProjectRequest />} />
//             <Route path="/u/:code" element={<Profile />} />
//             <Route path="/p/:slug" element={<ProjectDetail />} />
//             {/* Contributor dashboard (MVP) */}
//             <Route path="/dashboard" element={<ContributorOnly><Overview /></ContributorOnly>} />
//             <Route path="/dashboard/contributions" element={<ContributorOnly><DashContributions /></ContributorOnly>} />
//             <Route path="/dashboard/reputation" element={<ContributorOnly><ReputationPage /></ContributorOnly>} />
//             <Route path="/dashboard/analytics" element={<ContributorOnly><AnalyticsDash /></ContributorOnly>} />
//             <Route path="/dashboard/referrals" element={<ContributorOnly><DashReferrals /></ContributorOnly>} />
//             <Route path="/dashboard/settings" element={<ContributorOnly><DashSettings /></ContributorOnly>} />
//             <Route path="/dashboard/feedback" element={<ContributorOnly><DashFeedback /></ContributorOnly>} />
//
//             {/* Project workspace */}
//             <Route path="/project" element={<ProjectOverview />} />
//             <Route path="/project/contributors" element={<ProjectContributors />} />
//             <Route path="/project/activity" element={<ProjectActivity />} />
//             <Route path="/project/evaluate" element={<ProjectEvaluate />} />
//             <Route path="/project/analytics" element={<ProjectAnalytics />} />
//             <Route path="/project/ai" element={<ProjectAIAnalyst />} />
//             <Route path="/project/settings" element={<ProjectSettings />} />
//
//             {/* Admin */}
//
//             <Route path="/admin/login" element={<AdminLogin />} />
//             <Route path="/admin" element={<AdminLayout requiredPermission="dashboard"><Dashboard /></AdminLayout>} />
//             <Route path="/admin/contribute-tasks" element={<AdminLayout requiredPermission="contribute-tasks"><ContributeTasksManager /></AdminLayout>} />
//             <Route path="/admin/contacts" element={<AdminLayout requiredPermission="contacts"><ContactsManager /></AdminLayout>} />
//             <Route path="/admin/whitepaper" element={<AdminLayout requiredPermission="whitepaper"><DocsManager /></AdminLayout>} />
//             <Route path="/admin/contributions" element={<AdminLayout requiredPermission="contributions"><ContributionsManager /></AdminLayout>} />
//             <Route path="/admin/points" element={<AdminLayout requiredPermission="points"><PointsManager /></AdminLayout>} />
//             <Route path="/admin/users" element={<AdminLayout requiredPermission="users"><UsersManager /></AdminLayout>} />
//             <Route path="/admin/analytics" element={<AdminLayout requiredPermission="dashboard"><AnalyticsPage /></AdminLayout>} />
//             <Route path="/admin/settings" element={<AdminLayout requiredPermission="settings"><SettingsManager /></AdminLayout>} />
//             <Route path="/admin/beta" element={<AdminLayout requiredPermission="beta"><BetaRequestsManager /></AdminLayout>} />
//             <Route path="/admin/projects" element={<AdminLayout requiredPermission="projects"><ProjectRequestsManager /></AdminLayout>} />
//             <Route path="/admin/manage-projects" element={<AdminLayout requiredPermission="manage-projects"><ProjectsManager /></AdminLayout>} />
//             <Route path="/admin/manage-projects/:id" element={<AdminLayout requiredPermission="manage-projects"><AdminProjectDetail /></AdminLayout>} />
//             <Route path="/admin/contributors" element={<AdminLayout requiredPermission="contributors"><ContributorsManager /></AdminLayout>} />
//             <Route path="/admin/reports" element={<AdminLayout requiredPermission="reports"><ReportsManager /></AdminLayout>} />
//
//             <Route path="*" element={<NotFound />} />
//           </Routes>
//         </Suspense>
//       </BrowserRouter>
//     </TooltipProvider>
//   </QueryClientProvider>
// );
//
// export default App;

import { useState } from "react";

const App = () => {
  const REQUEST_DEADLINE = "January 25, 2027";
  const PURGE_DATE = "February 3, 2027";
  const SUPPORT_EMAIL = "support@raidfi.site";
  const [announcementOpen, setAnnouncementOpen] = useState(false);

  const exportBody = [
    "Hello,",
    "",
    "I am requesting an export of my beta data.",
    "",
    "Registered signup email: ",
    "Connected X handle: ",
    "",
    "Please verify my identity against the records associated with my registered signup email.",
  ].join("\n");
  const deletionBody = [
    "Hello,",
    "",
    "I am requesting immediate erasure of my account records and associated beta data.",
    "",
    "Registered signup email: ",
    "",
    "Please verify my identity against the records associated with my registered signup email.",
  ].join("\n");

  return (
    <>
      <style>{`
        .beta-pause-root {
          box-sizing: border-box;
          min-height: 100vh;
          min-height: 100svh;
          display: grid;
          place-items: center;
          padding: 40px 20px;
          background: hsl(var(--background));
          color: hsl(var(--foreground));
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }
        .beta-pause-root *, .beta-pause-root *::before, .beta-pause-root *::after { box-sizing: border-box; }
        .pause-panel {
          width: min(100%, 620px);
          padding: clamp(28px, 6vw, 56px);
          border: 1px solid hsl(var(--border));
          border-radius: 20px;
          background: hsl(var(--card));
          box-shadow: 0 18px 55px hsl(var(--primary) / 0.08);
        }
        .pause-kicker {
          display: flex;
          align-items: center;
          gap: 9px;
          color: hsl(var(--muted-foreground));
          font-size: 11px;
          font-weight: 700;
          letter-spacing: .14em;
          text-transform: uppercase;
        }
        .pause-dot { width: 7px; height: 7px; border-radius: 50%; background: hsl(var(--accent)); }
        .pause-panel h1 {
          margin: 28px 0 0;
          color: hsl(var(--foreground));
          font-size: clamp(32px, 7vw, 46px);
          font-weight: 650;
          letter-spacing: -.045em;
          line-height: 1.08;
        }
        .pause-subtitle {
          max-width: 470px;
          margin: 16px 0 0;
          color: hsl(var(--muted-foreground));
          font-size: 16px;
          line-height: 1.7;
        }
        .pause-primary {
          min-height: 50px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          margin-top: 28px;
          padding: 0 20px;
          border: 1px solid hsl(var(--primary));
          border-radius: 10px;
          background: hsl(var(--primary));
          color: hsl(var(--primary-foreground));
          font-size: 14px;
          font-weight: 650;
          text-decoration: none;
          transition: background .16s ease, transform .16s ease;
        }
        .pause-primary:hover { background: hsl(var(--primary) / 0.9); transform: translateY(-1px); }
        .pause-disclosure {
          width: 100%;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-top: 30px;
          padding: 18px 0 0;
          border: 0;
          border-top: 1px solid hsl(var(--border));
          background: transparent;
          color: hsl(var(--primary));
          font: inherit;
          font-size: 13px;
          font-weight: 650;
          text-align: left;
          cursor: pointer;
        }
        .pause-disclosure:hover { color: hsl(var(--accent)); }
        .pause-announcement {
          margin-top: 18px;
          padding: 22px;
          border: 1px solid hsl(var(--border));
          border-radius: 13px;
          background: hsl(var(--card));
          color: hsl(var(--muted-foreground));
          font-size: 13px;
          line-height: 1.65;
        }
        .pause-announcement p { margin: 0; }
        .pause-dates {
          display: grid;
          gap: 8px;
          margin: 18px 0;
          padding: 14px 15px;
          border-radius: 9px;
          background: hsl(var(--muted));
          color: hsl(var(--foreground));
        }
        .pause-dates p { display: flex; justify-content: space-between; gap: 12px; }
        .pause-dates strong { color: hsl(var(--primary)); font-weight: 650; text-align: right; }
        .pause-purge { margin-top: 14px !important; }
        .pause-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 20px; }
        .pause-action {
          min-height: 42px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          padding: 0 13px;
          border: 1px solid hsl(var(--border));
          border-radius: 8px;
          background: hsl(var(--card));
          color: hsl(var(--primary));
          font-size: 12px;
          font-weight: 650;
          text-decoration: none;
          transition: background .15s ease, border-color .15s ease;
        }
        .pause-action:hover { border-color: hsl(var(--accent)); background: hsl(var(--accent) / 0.08); }
        .pause-action-delete { color: hsl(var(--destructive)); }
        .pause-action-delete:hover { border-color: hsl(var(--destructive) / 0.4); background: hsl(var(--destructive) / 0.05); }
        @media (max-width: 520px) {
          .beta-pause-root { padding: 20px 14px; }
          .pause-panel { border-radius: 16px; }
          .pause-dates p { display: block; }
          .pause-dates strong { display: block; text-align: left; }
          .pause-actions { flex-direction: column; }
          .pause-action { width: 100%; }
        }
      `}</style>
      <main className="beta-pause-root">
        <section className="pause-panel" aria-labelledby="pause-title">
          <div className="pause-kicker"><span className="pause-dot" aria-hidden="true" />Beta notice</div>
          <h1 id="pause-title">Beta is paused</h1>
          <p className="pause-subtitle">
            The RaidFi beta environment is currently paused while we prepare the next release.
          </p>
          <a className="pause-primary" href="https://raidfi.site">
            Visit raidfi.site <span aria-hidden="true">↗</span>
          </a>
          <button
            className="pause-disclosure"
            type="button"
            aria-expanded={announcementOpen}
            aria-controls="beta-announcement"
            onClick={() => setAnnouncementOpen((open) => !open)}
          >
            <span>Data rights &amp; beta announcement</span>
            <span aria-hidden="true">{announcementOpen ? "▲" : "▼"}</span>
          </button>
          {announcementOpen && (
            <div className="pause-announcement" id="beta-announcement">
              <p>
                As part of concluding this beta cycle, RaidFi is conducting a scheduled data purge to ensure no test or social records remain unnecessarily stored on servers.
              </p>
              <div className="pause-dates">
                <p><span>Request deadline:</span><strong>{REQUEST_DEADLINE}</strong></p>
                <p><span>Scheduled data purge:</span><strong>{PURGE_DATE}</strong></p>
              </div>
              <p className="pause-purge">
                After the purge date, all beta contributor data, activity logs, and linked account identifiers will be permanently and irreversibly wiped.
              </p>
              <p className="pause-purge">
                To request data, email from your registered signup email so your identity can be verified against records without requiring login.
              </p>
              <div className="pause-actions">
                <a
                  className="pause-action"
                  href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("[RaidFi Beta] Data Export Request")}&body=${encodeURIComponent(exportBody)}`}
                >
                  Request Data Export
                </a>
                <a
                  className="pause-action pause-action-delete"
                  href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("[RaidFi Beta] Account & Data Deletion Request")}&body=${encodeURIComponent(deletionBody)}`}
                >
                  Request Immediate Deletion
                </a>
              </div>
            </div>
          )}
        </section>
      </main>
    </>
  );
};

export default App;
