import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import ContentPage from './components/ContentPage.jsx';
import ContactPage from './components/ContactPage.jsx';
import DetailPage from './components/DetailPage.jsx';
import Footer from './components/Footer.jsx';
import GivingPage from './components/giving/GivingPage.jsx';
import Hero from './components/Hero.jsx';
import ListingPage from './components/ListingPage.jsx';
import MinistriesSection from './components/MinistriesSection.jsx';
import Navbar from './components/Navbar.jsx';
import NotFound from './components/NotFound.jsx';
import RouteErrorBoundary from './components/RouteErrorBoundary.jsx';
import SermonsSection from './components/SermonsSection.jsx';
import VisitSection from './components/VisitSection.jsx';
import { ScrollNavigationProvider } from './ScrollNavigation.jsx';
import { listings } from './config/listings.js';
import { details } from './config/details.js';
import { GivingConfigProvider } from './hooks/useGivingConfig.jsx';
import AdminLayout, { AdminGate, AdminLogin } from './admin/AdminApp.jsx';
import AdminContentEditor, { AdminContentList, AdminHome } from './admin/ContentManager.jsx';
import { AdminPageEditor, AdminPagesList } from './admin/PageManager.jsx';

function LandingPage() {
  return (
    <>
      <Navbar />
      <main className="landing-page">
        <Hero />
        <VisitSection />
        <SermonsSection />
        <MinistriesSection />
      </main>
      <Footer />
    </>
  );
}

export default function App() {
  return (
    <ScrollNavigationProvider>
      <GivingConfigProvider>
        <RouteBoundary>
          <AppRoutes />
        </RouteBoundary>
      </GivingConfigProvider>
    </ScrollNavigationProvider>
  );
}

function RouteBoundary({ children }) {
  const { pathname } = useLocation();
  return <RouteErrorBoundary key={pathname}>{children}</RouteErrorBoundary>;
}

function AppRoutes() {
  const location = useLocation();
  const normalizedPath = location.pathname.replace(/\/+$/, '').toLowerCase() || '/';

  if (normalizedPath !== location.pathname) {
    return (
      <Navigate
        replace
        to={{ pathname: normalizedPath, search: location.search, hash: location.hash }}
      />
    );
  }

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/admin/login" element={<AdminLogin />} />
      <Route
        path="/admin/pages/:slug/preview"
        element={<AdminGate><ContentPage adminPreview /></AdminGate>}
      />
      <Route path="/admin/*" element={<AdminGate><AdminLayout /></AdminGate>}>
        <Route index element={<AdminHome />} />
        <Route path="pages" element={<AdminPagesList />} />
        <Route path="pages/:slug" element={<AdminPageEditor />} />
        <Route path="sermons" element={<AdminContentList type="sermons" />} />
        <Route path="sermons/new" element={<AdminContentEditor type="sermons" isNewRoute />} />
        <Route path="sermons/:slug" element={<AdminContentEditor type="sermons" />} />
        <Route path="posts" element={<AdminContentList type="posts" />} />
        <Route path="posts/new" element={<AdminContentEditor type="posts" isNewRoute />} />
        <Route path="posts/:slug" element={<AdminContentEditor type="posts" />} />
      </Route>
      <Route path="/sermons/:slug" element={<DetailPage config={details.sermons} />} />
      <Route path="/blog/:slug" element={<DetailPage config={details.posts} />} />
      <Route path="/events/:slug" element={<DetailPage config={details.events} />} />
      <Route path="/contact" element={<ContactPage />} />
      <Route path="/give" element={<GivingPage />} />
      <Route path="/sermons" element={<ListingPage config={listings.sermons} />} />
      <Route path="/blog" element={<ListingPage config={listings.blog} />} />
      <Route path="/events" element={<ListingPage config={listings.events} />} />
      <Route path="/staff" element={<ListingPage config={listings.staff} />} />
      <Route path="/:slug" element={<ContentPage />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
