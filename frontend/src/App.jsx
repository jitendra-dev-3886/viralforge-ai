import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { lazy, Suspense, useContext } from "react";

import Home from "./pages/home/Home";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ResetPassword from "./pages/auth/ResetPassword";
import OAuthCallback from "./pages/auth/OAuthCallback";
import SetPassword from "./pages/auth/SetPassword";
import AppShell from "./layouts/AppShell";

import { BrandProvider } from "./context/BrandContext";
import { ProjectProvider } from "./context/ProjectContext";
import { NicheProvider } from "./context/NicheContext";
import { AuthContext } from "./context/AuthContext";

const Dashboard = lazy(() => import("./pages/dashboard/Dashboard"));
const AIStudio = lazy(() => import("./pages/ai/AIStudio"));
const Templates = lazy(() => import("./pages/ai/Templates"));
const BrandPage = lazy(() => import("./pages/brand/BrandPage"));
const CreateBrand = lazy(() => import("./pages/brand/CreateBrand"));
const EditBrand = lazy(() => import("./pages/brand/EditBrand"));
const ProjectList = lazy(() => import("./pages/Project/ProjectList"));
const ProjectCreate = lazy(() => import("./pages/Project/ProjectCreate"));
const ProjectEdit = lazy(() => import("./pages/Project/ProjectEdit"));
const ProjectDetail = lazy(() => import("./pages/Project/ProjectDetail"));
const Generate = lazy(() => import("./pages/content/Generate"));
const ImagesPage = lazy(() => import("./pages/images/Images"));
const VoicePage = lazy(() => import("./pages/voice/Voice"));
const RenderPage = lazy(() => import("./pages/render/Render"));
const DownloaderPage = lazy(() => import("./pages/downloader/Downloader"));
const ScenesPage = lazy(() => import("./pages/scenes/Scenes"));
const SubtitlePage = lazy(() => import("./pages/subtitle/Subtitle"));
const ExportPage = lazy(() => import("./pages/export/Export"));
const HistoryPage = lazy(() => import("./pages/history/HistoryPage"));
const Analytics = lazy(() => import("./pages/analytics/Analytics"));
const SettingsPage = lazy(() => import("./pages/settings/SettingsPage"));
const Scheduler = lazy(() => import("./pages/settings/Scheduler"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const ContentEditor = lazy(() => import("./pages/content/ContentEditor"));
const BillingPage = lazy(() => import("./pages/settings/BillingPage"));
const CreationWorkspace = lazy(() => import("./pages/workspace/CreationWorkspace"));
const AutoMode = lazy(() => import("./pages/settings/AutoMode"));

function AdminRoute() {
    const { user } = useContext(AuthContext);
    return user?.is_super_admin ? <AdminDashboard /> : <Navigate to="/dashboard" replace />;
}

function App() {

    return (

        <ProjectProvider>
            <BrandProvider>
              <NicheProvider>

                <BrowserRouter>

                    <Suspense fallback={<p role="status" className="p-6 text-slate-500">Loading...</p>}>
                    <Routes>

                    <Route
                        path="/"
                        element={<Home />}
                    />

                    <Route
                        path="/login"
                        element={<Login />}
                    />

                    <Route
                        path="/register"
                        element={<Register />}
                    />

                    <Route
                        path="/forgot-password"
                        element={<ForgotPassword />}
                    />

                    <Route
                        path="/reset-password"
                        element={<ResetPassword />}
                    />

                    <Route path="/auth/callback" element={<OAuthCallback />} />
                    <Route path="/set-password" element={<SetPassword />} />

                    <Route element={<AppShell />}>
                    <Route path="/billing" element={<Suspense fallback={<p>Loading plans...</p>}><BillingPage /></Suspense>} />
                    <Route path="/auto-mode" element={<Suspense fallback={<p>Loading Auto Mode...</p>}><AutoMode /></Suspense>} />
                    <Route path="/creation-workspace" element={<Suspense fallback={<p role="status" className="p-6 text-slate-500">Loading creation workspace...</p>}><CreationWorkspace /></Suspense>} />

                    <Route
                        path="/dashboard"
                        element={<Dashboard />}
                    />

                    <Route
                        path="/projects"
                        element={<ProjectList />}
                    />

                    <Route
                        path="/projects/create"
                        element={<ProjectCreate />}
                    />

                    <Route
                        path="/projects/:id/edit"
                        element={<ProjectEdit />}
                    />

                    <Route
                        path="/projects/:id"
                        element={<ProjectDetail />}
                    />

                    <Route
                        path="/generate"
                        element={<Generate />}
                    />

                    <Route
                        path="/images"
                        element={<ImagesPage />}
                    />

                    <Route
                        path="/media"
                        element={<ImagesPage />}
                    />

                    <Route
                        path="/voice"
                        element={<VoicePage />}
                    />

                    <Route
                        path="/render"
                        element={<RenderPage />}
                    />

                    <Route
                        path="/downloader"
                        element={<DownloaderPage />}
                    />

                    <Route
                        path="/scenes"
                        element={<ScenesPage />}
                    />

                    <Route
                        path="/subtitle"
                        element={<SubtitlePage />}
                    />

                    <Route
                        path="/history"
                        element={<HistoryPage />}
                    />
                    <Route path="/content/:id/edit" element={<ContentEditor />} />

                    <Route
                        path="/analytics"
                        element={<Analytics />}
                    />

                    <Route
                        path="/export"
                        element={<ExportPage />}
                    />

                    <Route
                        path="/settings"
                        element={<SettingsPage />}
                    />
                    <Route path="/admin" element={<AdminRoute />} />

                    <Route
                        path="/scheduler"
                        element={<Scheduler />}
                    />

                    <Route                        path="/brands"
                        element={<BrandPage />}
                    />

                    <Route
                        path="/brands/create"
                        element={<CreateBrand />}
                    />

                    <Route
                        path="/brands/:id/edit"
                        element={<EditBrand />}
                    />

                    <Route
                        path="/templates"
                        element={<Templates />}
                    />

                    <Route
                        path="/ai-studio"
                        element={<AIStudio />}
                    />

                    </Route>

                </Routes>
                    </Suspense>

            </BrowserRouter>

              </NicheProvider>
            </BrandProvider>
        </ProjectProvider>

    );

}

export default App;
