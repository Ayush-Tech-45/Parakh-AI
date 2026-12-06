import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ParakhProvider } from './context/ParakhContext';
import { BenchmarkLibraryPage } from './pages/BenchmarkLibraryPage';
import { ExecutionHistoryPage } from './pages/ExecutionHistoryPage';
import { GeneratedTasksPage } from './pages/GeneratedTasksPage';
import { HarborExportPage } from './pages/HarborExportPage';
import { IntegrationsPage } from './pages/IntegrationsPage';
import { OverviewPage } from './pages/OverviewPage';
import { ReportsAnalyticsPage } from './pages/ReportsAnalyticsPage';
import { RepositoryExplorerPage } from './pages/RepositoryExplorerPage';
import {
  DocumentationPage,
  ProfilePage,
  SettingsPage,
  SupportPage,
} from './pages/SecondaryPages';
import { TaskStudioPage } from './pages/TaskStudioPage';
import { ValidationCenterPage } from './pages/ValidationCenterPage';

export default function App() {
  return (
    <ParakhProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/repositories" element={<RepositoryExplorerPage />} />
            <Route path="/studio" element={<TaskStudioPage />} />
            <Route path="/tasks" element={<GeneratedTasksPage />} />
            <Route path="/tasks/:taskId" element={<GeneratedTasksPage />} />
            <Route path="/validation" element={<ValidationCenterPage />} />
            <Route path="/library" element={<BenchmarkLibraryPage />} />
            <Route path="/history" element={<ExecutionHistoryPage />} />
            <Route path="/reports" element={<ReportsAnalyticsPage />} />
            <Route path="/export" element={<HarborExportPage />} />
            <Route path="/export/:taskId" element={<HarborExportPage />} />
            <Route path="/integrations" element={<IntegrationsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/docs" element={<DocumentationPage />} />
            <Route path="/support" element={<SupportPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </ParakhProvider>
  );
}
