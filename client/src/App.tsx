import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { AppLayout } from './components/layout/AppLayout.js';
import { RequireFeature } from './components/RequireFeature.js';
import { RequireAdmin, RequireAuth, RequireRoles } from './components/RequireAuth.js';
import { AboutProductPage } from './pages/AboutProductPage.js';
import { AllocationPage } from './pages/AllocationPage.js';
import { DeliveryPage } from './pages/DeliveryPage.js';
import { DonorsPage } from './pages/DonorsPage.js';
import { ExcursionPage } from './pages/ExcursionPage.js';
import { ExpiryPage } from './pages/ExpiryPage.js';
import { ExportPage } from './pages/ExportPage.js';
import { FeaturePlaceholderPage } from './pages/FeaturePlaceholderPage.js';
import { FractionationPage } from './pages/FractionationPage.js';
import { HomePage } from './pages/HomePage.js';
import { LabPage } from './pages/LabPage.js';
import { LoginPage } from './pages/LoginPage.js';
import { NotFoundPage } from './pages/NotFoundPage.js';
import { ReportsPage } from './pages/ReportsPage.js';
import { RequestsPage } from './pages/RequestsPage.js';
import { StockPage } from './pages/StockPage.js';
import { TemperaturePage } from './pages/TemperaturePage.js';
import { UsersPage } from './pages/UsersPage.js';

const DevComponentsPage = import.meta.env.DEV
  ? lazy(async () => {
      const module = await import('./pages/dev/ComponentsPage.js');
      return { default: module.ComponentsPage };
    })
  : null;

export function App() {
  return (
    <Routes>
      {DevComponentsPage ? (
        <Route
          path="/dev/komponen"
          element={
            <Suspense
              fallback={<p className="p-6 text-sm text-ink-muted">Memuat galeri komponen...</p>}
            >
              <DevComponentsPage />
            </Suspense>
          }
        />
      ) : null}
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="tentang" element={<AboutProductPage />} />
          <Route
            path="stok"
            element={
              <RequireRoles allow={['ADMIN', 'STOCK_OFFICER']}>
                <StockPage />
              </RequireRoles>
            }
          />
          <Route
            path="permintaan"
            element={
              <RequireRoles allow={['ADMIN', 'STOCK_OFFICER', 'HOSPITAL_STAFF']}>
                <RequestsPage />
              </RequireRoles>
            }
          />
          <Route
            path="alokasi"
            element={
              <RequireRoles allow={['ADMIN', 'STOCK_OFFICER']}>
                <AllocationPage />
              </RequireRoles>
            }
          />
          <Route
            path="laporan"
            element={
              <RequireRoles allow={['ADMIN', 'STOCK_OFFICER']}>
                <ReportsPage />
              </RequireRoles>
            }
          />
          <Route
            path="users"
            element={
              <RequireAdmin>
                <UsersPage />
              </RequireAdmin>
            }
          />
          <Route
            path="fitur/donorManagement"
            element={
              <RequireFeature
                feature="donorManagement"
                allow={['ADMIN', 'DONOR_OFFICER']}
              >
                <DonorsPage />
              </RequireFeature>
            }
          />
          <Route
            path="fitur/labTesting"
            element={
              <RequireFeature feature="labTesting" allow={['ADMIN', 'LAB_OFFICER']}>
                <LabPage />
              </RequireFeature>
            }
          />
          <Route
            path="fitur/fractionation"
            element={
              <RequireFeature feature="fractionation" allow={['ADMIN', 'LAB_OFFICER']}>
                <FractionationPage />
              </RequireFeature>
            }
          />
          <Route
            path="fitur/csvExport"
            element={
              <RequireFeature feature="csvExport" allow={['ADMIN', 'STOCK_OFFICER']}>
                <ExportPage />
              </RequireFeature>
            }
          />
          <Route
            path="fitur/temperatureMonitoring"
            element={
              <RequireFeature
                feature="temperatureMonitoring"
                allow={['ADMIN', 'STOCK_OFFICER']}
              >
                <TemperaturePage />
              </RequireFeature>
            }
          />
          <Route
            path="fitur/excursionAlert"
            element={
              <RequireFeature feature="excursionAlert" allow={['ADMIN', 'STOCK_OFFICER']}>
                <ExcursionPage />
              </RequireFeature>
            }
          />
          <Route
            path="fitur/expiryAlert"
            element={
              <RequireFeature feature="expiryAlert" allow={['ADMIN', 'STOCK_OFFICER']}>
                <ExpiryPage />
              </RequireFeature>
            }
          />
          <Route
            path="fitur/delivery"
            element={
              <RequireFeature
                feature="delivery"
                allow={['ADMIN', 'STOCK_OFFICER', 'HOSPITAL_STAFF']}
              >
                <DeliveryPage />
              </RequireFeature>
            }
          />
          <Route path="fitur/:featureId" element={<FeaturePlaceholderPage />} />
          <Route path="404" element={<NotFoundPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
