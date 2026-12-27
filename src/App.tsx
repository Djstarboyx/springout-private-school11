import { useEffect, useState } from 'react';
import { cmsApi } from './lib/api.ts';
import { PublicSiteView } from './components/public/PublicSiteView.tsx';
import { AuthPortal } from './components/admin/AuthPortal.tsx';
import { AdminDashboard } from './components/admin/AdminDashboard.tsx';
import type { PublicSitePayload, UserRecord } from './types/cms.ts';

export default function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname || '/');
  const [publicSite, setPublicSite] = useState<PublicSitePayload | null>(null);
  const [previewSite, setPreviewSite] = useState<PublicSitePayload | null>(null);
  const [user, setUser] = useState<UserRecord | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loadingSite, setLoadingSite] = useState(true);

  const loadPublicSite = async () => {
    try {
      const data = await cmsApi.getPublicSite();
      setPublicSite(data);
    } finally {
      setLoadingSite(false);
    }
  };

  const loadPreviewSite = async () => {
    try {
      const data = await cmsApi.getPreviewSite();
      setPreviewSite(data);
    } catch {
      setPreviewSite(null);
    }
  };

  const checkSession = async () => {
    try {
      const res = await cmsApi.me();
      setUser(res.user);
    } catch {
      setUser(null);
    } finally {
      setAuthChecked(true);
    }
  };

  useEffect(() => {
    loadPublicSite();
    checkSession();

    const onPopState = () => {
      setPathname(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (to: string) => {
    if (!to.startsWith('/')) {
      window.location.href = to;
      return;
    }
    if (to !== window.location.pathname) {
      window.history.pushState({}, '', to);
      setPathname(to);
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    if (to === '/' || (!to.startsWith('/admin') && !to.startsWith('/preview'))) {
      loadPublicSite();
    }
    if (to.startsWith('/preview')) {
      loadPreviewSite();
    }
  };

  useEffect(() => {
    if (pathname.startsWith('/preview') && user) {
      loadPreviewSite();
    }
  }, [pathname, user]);

  // Route: /admin (Protected Editor's Portal)
  if (pathname.startsWith('/admin')) {
    if (!authChecked) {
      return (
        <div className="min-h-screen bg-[#f5f3f7] flex items-center justify-center text-sm text-slate-600">
          Verifying Editor’s Portal session...
        </div>
      );
    }
    if (!user) {
      return (
        <AuthPortal
          onAuthenticated={(loggedInUser) => {
            setUser(loggedInUser);
          }}
          onBackToSite={() => navigate('/')}
        />
      );
    }
    return (
      <AdminDashboard
        user={user}
        onLogout={() => {
          setUser(null);
          navigate('/admin');
        }}
        onOpenPublicSite={() => navigate('/')}
        onOpenPreview={(slug) => navigate(`/preview/${slug}`)}
        onLivePublished={loadPublicSite}
      />
    );
  }

  // Route: /preview or /preview/:slug (Protected Draft Preview)
  if (pathname.startsWith('/preview')) {
    if (!authChecked) {
      return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center text-sm text-slate-600">
          Loading draft preview...
        </div>
      );
    }
    if (!user) {
      return (
        <AuthPortal
          onAuthenticated={(loggedInUser) => {
            setUser(loggedInUser);
          }}
          onBackToSite={() => navigate('/')}
        />
      );
    }
    if (!previewSite) {
      return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center text-sm text-slate-600">
          Loading unpublished draft content...
        </div>
      );
    }
    const slug = pathname.replace(/^\/preview\/?/, '');
    return (
      <PublicSiteView
        siteData={previewSite}
        currentSlug={slug}
        onNavigate={navigate}
        isPreview
        onExitPreview={() => navigate('/admin')}
      />
    );
  }

  // Public Website Route (/ or /:slug)
  if (loadingSite || !publicSite) {
    return (
      <div className="min-h-screen bg-[#faf8f4] flex items-center justify-center text-sm text-[#3a2057]">
        Loading Springout Private Schools...
      </div>
    );
  }

  const slug = pathname === '/' ? '' : pathname.replace(/^\//, '');
  return <PublicSiteView siteData={publicSite} currentSlug={slug} onNavigate={navigate} />;
}
