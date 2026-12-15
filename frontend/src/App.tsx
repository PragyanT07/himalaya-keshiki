import React from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { LocaleProvider } from './context/LocaleContext';
import { CuratorProvider } from './context/CuratorContext';
import { CuratorPhotoOverlay } from './components/CuratorPhotoOverlay';
import { KeshikiLoader } from './components/KeshikiLoader';
import { Navbar } from './components/Navbar';
import { SideLocalePanel } from './components/SideLocalePanel';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { AllTreksPage } from './pages/AllTreksPage';
import { ToursAndActivitiesPage } from './pages/ToursAndActivitiesPage';
import { BlogPage } from './pages/BlogPage';
import { CompanyPage } from './pages/CompanyPage';
import { TrekDetailPage } from './pages/TrekDetailPage';
import { ThamelDispatchPage } from './pages/ThamelDispatchPage';
import { DevBulkStudioPage } from './pages/DevBulkStudioPage';
import { NotFoundPage } from './pages/NotFoundPage';

const AppShell: React.FC = () => {
  const location = useLocation();
  const isDispatchRoute = location.pathname.startsWith('/thamel-dispatch');
  const isDevRoute = location.pathname.startsWith('/dev-studio');

  if (isDispatchRoute || isDevRoute) {
    return (
      <Routes>
        <Route path="/thamel-dispatch" element={<ThamelDispatchPage />} />
        <Route path="/dev-studio" element={<DevBulkStudioPage />} />
      </Routes>
    );
  }

  return (
    <>
      <KeshikiLoader />
      <div className="flex min-h-screen flex-col bg-[#080B12]">
        <Navbar />
        <SideLocalePanel />
        <div className="flex-1">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/treks" element={<AllTreksPage />} />
            <Route path="/tours-and-activities" element={<ToursAndActivitiesPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogPage />} />
            <Route path="/company" element={<CompanyPage />} />
            <Route path="/company/:slug" element={<CompanyPage />} />
            <Route path="/trek/:slug" element={<TrekDetailPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </div>
        <Footer />
      </div>
    </>
  );
};

export const App: React.FC = () => {
  return (
    <LocaleProvider>
      <CuratorProvider>
        <BrowserRouter>
          <AppShell />
          <CuratorPhotoOverlay />
        </BrowserRouter>
      </CuratorProvider>
    </LocaleProvider>
  );
};

export default App;
