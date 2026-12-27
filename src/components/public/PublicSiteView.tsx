import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye, Monitor, Smartphone, Tablet } from 'lucide-react';
import { SectionRenderer } from './SectionRenderer.tsx';
import type { PublicSitePayload } from '../../types/cms.ts';

interface PublicSiteViewProps {
  siteData: PublicSitePayload;
  currentSlug: string;
  onNavigate: (path: string) => void;
  isPreview?: boolean;
  onExitPreview?: () => void;
}

export const PublicSiteView: React.FC<PublicSiteViewProps> = ({
  siteData,
  currentSlug,
  onNavigate,
  isPreview = false,
  onExitPreview,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth > 760) setMenuOpen(false);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const { settings, menus, pages, announcements, newsEvents } = siteData;

  const activePage =
    (currentSlug
      ? pages.find((p) => p.slug === currentSlug)
      : pages.find((p) => p.isHomepage) || pages[0]) || pages[0];

  const handleNavClick = (e: React.MouseEvent, href: string, openInNewTab?: boolean) => {
    setMenuOpen(false);
    if (!href) return;
    if (openInNewTab || href.startsWith('http') || href.startsWith('tel:') || href.startsWith('mailto:')) {
      return;
    }
    if (href.startsWith('#')) {
      e.preventDefault();
      // If we're on a subpage and user clicked a homepage anchor, go home first
      if (activePage && !activePage.isHomepage) {
        onNavigate('/');
        setTimeout(() => {
          document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth' });
        }, 120);
      } else {
        document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }
    e.preventDefault();
    onNavigate(href);
  };

  const scrollToTop = (e: React.MouseEvent) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const containerWidthClass =
    isPreview && previewDevice === 'mobile'
      ? 'max-w-[390px] mx-auto shadow-2xl border-x border-slate-300 my-4'
      : isPreview && previewDevice === 'tablet'
      ? 'max-w-[820px] mx-auto shadow-2xl border-x border-slate-300 my-4'
      : 'w-full';

  return (
    <div className={isPreview ? 'min-h-screen bg-slate-200' : ''}>
      {isPreview && (
        <div className="sticky top-0 z-50 bg-slate-900 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onExitPreview || (() => onNavigate('/admin'))}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 rounded text-xs font-semibold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
            </button>
            <div className="flex items-center gap-2 text-xs">
              <Eye className="w-4 h-4 text-amber-400" />
              <span className="font-semibold">Draft Preview Mode</span>
              <span className="text-slate-400">· Viewing unpublished changes ({activePage?.title})</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {pages.length > 1 && (
              <select
                value={activePage?.slug || ''}
                onChange={(e) => onNavigate(`/preview/${e.target.value}`)}
                className="bg-slate-800 border border-slate-700 rounded px-2.5 py-1 text-xs text-white"
                aria-label="Select page to preview"
              >
                {pages.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.title} (/{p.slug})
                  </option>
                ))}
              </select>
            )}
            <div className="flex items-center bg-slate-800 rounded p-0.5 border border-slate-700">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`p-1.5 rounded ${previewDevice === 'desktop' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'}`}
                title="Desktop preview"
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('tablet')}
                className={`p-1.5 rounded ${previewDevice === 'tablet' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'}`}
                title="Tablet preview"
              >
                <Tablet className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`p-1.5 rounded ${previewDevice === 'mobile' ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'}`}
                title="Mobile preview"
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div
        className={`springout-site ${containerWidthClass}`}
        style={
          {
            '--purple': settings.primaryColor || '#3a2057',
            '--gold': settings.accentColor || '#e8bd70',
            '--cream': settings.creamColor || '#faf8f4',
          } as React.CSSProperties
        }
      >
        {settings.announcementEnabled && (
          <div className="announcement">
            <span className="announcement-dot" />
            <span>{settings.announcementText}</span>
            <span className="announcement-divider">✦</span>
            <span>{settings.announcementMotto}</span>
          </div>
        )}

        <header className={`site-header ${scrolled ? 'scrolled' : ''}`} id="top">
          <nav className="navbar container" aria-label="Main navigation">
            <a
              className="brand"
              href="/"
              aria-label={`${settings.schoolName} ${settings.schoolSubName} home`}
              onClick={(e) => handleNavClick(e, '/')}
            >
              <img src={settings.logoUrl || '/images/school-badge.png'} alt={`${settings.schoolName} badge`} />
              <span className="brand-copy">
                <strong>{settings.schoolName}</strong>
                <small>{settings.schoolSubName}</small>
              </span>
            </a>

            <button
              type="button"
              className="menu-toggle"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <span />
              <span />
            </button>

            <div className={`nav-links ${menuOpen ? 'open' : ''}`}>
              {(menus.header || []).map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  className={item.isCta ? 'nav-cta' : undefined}
                  target={item.openInNewTab ? '_blank' : undefined}
                  rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                  onClick={(e) => handleNavClick(e, item.href, item.openInNewTab)}
                >
                  {item.label}
                  {item.isCta && <span>↗</span>}
                </a>
              ))}
            </div>
          </nav>
        </header>

        <main>
          {activePage ? (
            activePage.sections.map((section) => (
              <SectionRenderer
                key={section.id}
                section={section}
                announcements={announcements}
                newsEvents={newsEvents}
                onNavigate={onNavigate}
              />
            ))
          ) : (
            <section className="section">
              <div className="container text-center py-20">
                <h2>Page Not Found</h2>
                <p>The page you requested could not be found.</p>
                <a href="/" className="button button-purple mt-6" onClick={(e) => handleNavClick(e, '/')}>
                  Return Home <span>↗</span>
                </a>
              </div>
            </section>
          )}
        </main>

        <footer className="footer">
          <div className="container footer-main">
            <a className="brand footer-brand" href="#top" onClick={scrollToTop}>
              <img src={settings.logoUrl || '/images/school-badge.png'} alt="" />
              <span className="brand-copy">
                <strong>{settings.schoolName}</strong>
                <small>{settings.schoolSubName}</small>
              </span>
            </a>
            <p>{settings.footerTagline}</p>
            <div className="flex items-center gap-6">
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/admin');
                }}
                className="text-[10px] tracking-[0.14em] uppercase text-[#c8b8d3] hover:text-[#e8bd70] transition-colors"
              >
                Editor’s Portal
              </a>
              <a className="back-top" href="#top" onClick={scrollToTop}>
                BACK TO TOP ↑
              </a>
            </div>
          </div>
          <div className="container footer-bottom">
            <span>
              © {new Date().getFullYear()} {settings.schoolName} {settings.schoolSubName}
            </span>
            <span>{settings.motto}</span>
            <span>{settings.footerCopyrightNote}</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
