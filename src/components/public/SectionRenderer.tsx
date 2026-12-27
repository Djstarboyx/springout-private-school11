import React from 'react';
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, GripVertical, Trash2 } from 'lucide-react';
import type {
  AnnouncementItem,
  ButtonProps,
  CmsSection,
  ImageProps,
  NewsEventItem,
  TextStyleProps,
} from '../../types/cms.ts';

export type InspectorFocus = 'text' | 'image' | 'buttons' | 'layout';

interface SectionRendererProps {
  section: CmsSection;
  announcements?: AnnouncementItem[];
  newsEvents?: NewsEventItem[];
  onNavigate?: (href: string) => void;
  editorMode?: boolean;
  isSelected?: boolean;
  index?: number;
  totalCount?: number;
  onSelectSection?: (sectionId: string, focus?: InspectorFocus) => void;
  onMoveSection?: (index: number, direction: -1 | 1) => void;
  onDuplicateSection?: (sectionId: string) => void;
  onToggleVisibility?: (sectionId: string) => void;
  onDeleteSection?: (sectionId: string) => void;
  onDragStart?: (index: number) => void;
  onDragOver?: (e: React.DragEvent, index: number) => void;
  onDrop?: (index: number) => void;
}

function toTextStyle(style?: TextStyleProps): React.CSSProperties {
  if (!style) return {};
  const css: React.CSSProperties = {};
  if (style.fontSize) css.fontSize = `${style.fontSize}px`;
  if (style.color) css.color = style.color;
  if (style.textAlign) css.textAlign = style.textAlign;
  if (style.fontWeight) css.fontWeight = style.fontWeight;
  return css;
}

function toImageStyle(img?: ImageProps): React.CSSProperties {
  if (!img) return {};
  const css: React.CSSProperties = {};
  if (img.width) css.width = img.width;
  if (img.height) css.height = img.height;
  if (img.objectFit) css.objectFit = img.objectFit;
  if (img.objectPosition) css.objectPosition = img.objectPosition;
  return css;
}

function renderMultiline(text: string): React.ReactNode {
  const lines = String(text || '').split('\n');
  return lines.map((line, i) => (
    <React.Fragment key={i}>
      {line}
      {i < lines.length - 1 && <br />}
    </React.Fragment>
  ));
}

export const SectionRenderer: React.FC<SectionRendererProps> = ({
  section,
  announcements = [],
  newsEvents = [],
  onNavigate,
  editorMode = false,
  isSelected = false,
  index = 0,
  totalCount = 1,
  onSelectSection,
  onMoveSection,
  onDuplicateSection,
  onToggleVisibility,
  onDeleteSection,
  onDragStart,
  onDragOver,
  onDrop,
}) => {
  if (!section.visible && !editorMode) {
    return null;
  }

  const handleLinkClick = (e: React.MouseEvent, href: string, openInNewTab?: boolean) => {
    if (editorMode) {
      e.preventDefault();
      e.stopPropagation();
      onSelectSection?.(section.id, 'buttons');
      return;
    }
    if (!href) return;
    if (openInNewTab || href.startsWith('http') || href.startsWith('tel:') || href.startsWith('mailto:')) {
      return;
    }
    if (href.startsWith('#')) {
      e.preventDefault();
      const targetEl = document.getElementById(href.slice(1));
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }
    if (onNavigate) {
      e.preventDefault();
      onNavigate(href);
    }
  };

  const renderButton = (btn: ButtonProps, idx: number) => {
    const customStyle: React.CSSProperties = {};
    if (btn.bgColor) customStyle.backgroundColor = btn.bgColor;
    if (btn.textColor) customStyle.color = btn.textColor;

    if (btn.variant === 'link') {
      return (
        <a
          key={btn.id || idx}
          className="text-link"
          href={btn.href || '#'}
          style={customStyle}
          target={btn.openInNewTab ? '_blank' : undefined}
          rel={btn.openInNewTab ? 'noopener noreferrer' : undefined}
          onClick={(e) => handleLinkClick(e, btn.href, btn.openInNewTab)}
        >
          <span className="play-icon">↓</span> {btn.label}
        </a>
      );
    }

    const variantClass =
      btn.variant === 'gold'
        ? 'button button-gold'
        : btn.variant === 'outline'
        ? 'button button-outline'
        : 'button button-purple';

    return (
      <a
        key={btn.id || idx}
        className={variantClass}
        href={btn.href || '#'}
        style={customStyle}
        target={btn.openInNewTab ? '_blank' : undefined}
        rel={btn.openInNewTab ? 'noopener noreferrer' : undefined}
        onClick={(e) => handleLinkClick(e, btn.href, btn.openInNewTab)}
      >
        {btn.label} <span>↗</span>
      </a>
    );
  };

  const sectionWrapperStyle: React.CSSProperties = {};
  if (section.layout?.backgroundColor) sectionWrapperStyle.backgroundColor = section.layout.backgroundColor;
  if (section.layout?.textColor) sectionWrapperStyle.color = section.layout.textColor;
  if (section.layout?.paddingTop !== undefined && section.type !== 'intro_strip' && section.type !== 'hero') {
    sectionWrapperStyle.paddingTop = `${section.layout.paddingTop}px`;
  }
  if (section.layout?.paddingBottom !== undefined && section.type !== 'intro_strip' && section.type !== 'hero') {
    sectionWrapperStyle.paddingBottom = `${section.layout.paddingBottom}px`;
  }

  const headingStyle = toTextStyle(section.styles?.heading);
  const bodyStyle = toTextStyle(section.styles?.body);
  const isReversed = section.layout?.layoutVariant === 'reversed';

  const pickFocus = (e: React.MouseEvent, focus: InspectorFocus) => {
    if (!editorMode) return;
    e.stopPropagation();
    onSelectSection?.(section.id, focus);
  };

  const renderContent = () => {
    const c = section.content || {};

    switch (section.type) {
      case 'hero': {
        const mainImg = section.images?.main;
        return (
          <section className="hero" id={section.anchorId || 'home'} style={sectionWrapperStyle}>
            <div className="hero-orb orb-one" />
            <div className="hero-orb orb-two" />
            <div
              className="container hero-layout"
              style={{
                paddingTop: section.layout?.paddingTop ? `${section.layout.paddingTop}px` : undefined,
                paddingBottom: section.layout?.paddingBottom ? `${section.layout.paddingBottom}px` : undefined,
              }}
            >
              <div className="hero-copy" style={isReversed ? { order: 2 } : undefined}>
                <div className="eyebrow" onClick={(e) => pickFocus(e, 'text')}>
                  <span className="eyebrow-line" /> {c.eyebrow}
                </div>
                <h1 style={headingStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {renderMultiline(c.headingStart)}{' '}
                  {c.headingAccent && <em>{c.headingAccent}</em>}
                </h1>
                <p className="hero-lede" style={bodyStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.lede}
                </p>
                <div className="hero-actions" onClick={(e) => pickFocus(e, 'buttons')}>
                  {(section.buttons || []).map((b, i) => renderButton(b, i))}
                </div>
                <div className="hero-motto" onClick={(e) => pickFocus(e, 'text')}>
                  <span className="motto-mark">“</span>
                  <span>
                    <strong>{c.mottoTitle}</strong>
                    <small>{c.mottoSubtitle}</small>
                  </span>
                </div>
              </div>
              <div className="hero-visual" style={isReversed ? { order: 1 } : undefined}>
                <div className="hero-photo-frame" onClick={(e) => pickFocus(e, 'image')}>
                  {mainImg?.src && (
                    <img
                      src={mainImg.src}
                      alt={mainImg.alt || 'School campus'}
                      style={toImageStyle(mainImg)}
                    />
                  )}
                </div>
                <div className="photo-label" onClick={(e) => pickFocus(e, 'text')}>
                  <span className="label-star">✳</span>
                  <span>
                    <strong>{c.photoLabelTitle}</strong>
                    <small>{c.photoLabelSubtitle}</small>
                  </span>
                </div>
                <div className="floating-note" onClick={(e) => pickFocus(e, 'text')}>
                  <span className="note-icon">✦</span>
                  <span>
                    <strong>{c.floatingNoteTitle}</strong>
                    <small>{c.floatingNoteSubtitle}</small>
                  </span>
                </div>
                <span className="visual-index">
                  {c.visualIndex} <i /> {c.visualIndexLabel}
                </span>
              </div>
            </div>
            <div className="hero-bottom container" onClick={(e) => pickFocus(e, 'text')}>
              <span>{c.bottomLeft}</span>
              <span className="scroll-cue">
                <span /> {c.bottomCenter}
              </span>
              <span>{c.bottomRight}</span>
            </div>
          </section>
        );
      }

      case 'intro_strip': {
        const btn = section.buttons?.[0];
        return (
          <section className="intro-strip" id={section.anchorId} style={sectionWrapperStyle}>
            <div className="container intro-strip-inner">
              <span className="strip-symbol">{c.symbol || '✳'}</span>
              <p style={bodyStyle} onClick={(e) => pickFocus(e, 'text')}>
                {c.leadText} <em>{c.accentText}</em>
              </p>
              {btn && (
                <a
                  href={btn.href || '#about'}
                  aria-label={btn.label || 'Learn more'}
                  onClick={(e) => handleLinkClick(e, btn.href, btn.openInNewTab)}
                >
                  ↗
                </a>
              )}
            </div>
          </section>
        );
      }

      case 'about': {
        const mainImg = section.images?.main;
        const secImg = section.images?.secondary;
        const values = Array.isArray(c.values) ? c.values : [];
        return (
          <section className="section about-section" id={section.anchorId || 'about'} style={sectionWrapperStyle}>
            <div className="container about-grid">
              <div
                className="about-visual"
                style={isReversed ? { order: 2 } : undefined}
                onClick={(e) => pickFocus(e, 'image')}
              >
                <div className="about-image-main">
                  {mainImg?.src && (
                    <img
                      src={mainImg.src}
                      alt={mainImg.alt || 'Springout pupils'}
                      style={toImageStyle(mainImg)}
                    />
                  )}
                </div>
                {secImg?.src && (
                  <div className="about-image-small">
                    <img src={secImg.src} alt={secImg.alt || 'Classroom'} style={toImageStyle(secImg)} />
                  </div>
                )}
                <div className="since-badge">
                  <span>{c.sinceLabel}</span>
                  <strong>{c.sinceYear}</strong>
                  <small>{renderMultiline(c.sinceCaption)}</small>
                </div>
              </div>
              <div className="about-copy" style={isReversed ? { order: 1 } : undefined}>
                <div className="eyebrow eyebrow-purple" onClick={(e) => pickFocus(e, 'text')}>
                  <span className="eyebrow-line" /> {c.eyebrow}
                </div>
                <h2 style={headingStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.headingStart} {c.headingAccent && <em>{c.headingAccent}</em>}
                </h2>
                <p className="large-copy" style={bodyStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.largeCopy}
                </p>
                <p style={bodyStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.bodyCopy}
                </p>
                <div className="value-list" onClick={(e) => pickFocus(e, 'text')}>
                  {values.map((val: any, idx: number) => (
                    <div key={val.id || idx}>
                      <span>{val.number}</span>
                      <p>
                        <strong>{val.title}</strong>
                        <small>{val.description}</small>
                      </p>
                      <b>↗</b>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-3" onClick={(e) => pickFocus(e, 'buttons')}>
                  {(section.buttons || []).map((b, i) => renderButton(b, i))}
                </div>
              </div>
            </div>
          </section>
        );
      }

      case 'academics': {
        const cards = Array.isArray(c.cards) ? c.cards : [];
        return (
          <section
            className="academics-section section"
            id={section.anchorId || 'academics'}
            style={sectionWrapperStyle}
          >
            <div className="container">
              <div className="section-heading">
                <div onClick={(e) => pickFocus(e, 'text')}>
                  <div className="eyebrow eyebrow-purple">
                    <span className="eyebrow-line" /> {c.eyebrow}
                  </div>
                  <h2 style={headingStyle}>
                    {c.headingStart}
                    <br />
                    {c.headingAccent && <em>{c.headingAccent}</em>}
                  </h2>
                </div>
                <p style={bodyStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.sectionDescription}
                </p>
              </div>
              <div
                className="program-grid"
                style={
                  section.layout?.columns
                    ? { gridTemplateColumns: `repeat(${section.layout.columns}, minmax(0, 1fr))` }
                    : undefined
                }
              >
                {cards.map((card: any, idx: number) => (
                  <article className="program-card" key={card.id || idx}>
                    <div className="program-top">
                      <span className="program-number">{card.tag}</span>
                      <span className="round-arrow">↗</span>
                    </div>
                    <div className="program-image" onClick={(e) => pickFocus(e, 'image')}>
                      {card.imageSrc && <img src={card.imageSrc} alt={card.imageAlt || card.title} />}
                    </div>
                    <h3 onClick={(e) => pickFocus(e, 'text')}>{card.title}</h3>
                    <p onClick={(e) => pickFocus(e, 'text')}>{card.description}</p>
                    <a
                      href={card.linkHref || '#contact'}
                      className="card-link"
                      onClick={(e) => handleLinkClick(e, card.linkHref)}
                    >
                      {card.linkLabel} <span>↗</span>
                    </a>
                  </article>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case 'statement': {
        return (
          <section className="statement-section" id={section.anchorId} style={sectionWrapperStyle}>
            <div className="statement-pattern" />
            <div className="container statement-content" onClick={(e) => pickFocus(e, 'text')}>
              <span className="statement-star">{c.symbol || '✳'}</span>
              <p style={headingStyle}>
                {c.quoteStart}
                <br />
                {c.quoteAccent && <em>{c.quoteAccent}</em>}
              </p>
              <span className="statement-caption">{c.caption}</span>
            </div>
          </section>
        );
      }

      case 'campus': {
        const items = Array.isArray(c.items) ? c.items : [];
        return (
          <section className="section campus-section" id={section.anchorId || 'facilities'} style={sectionWrapperStyle}>
            <div className="container">
              <div className="section-heading">
                <div onClick={(e) => pickFocus(e, 'text')}>
                  <div className="eyebrow eyebrow-purple">
                    <span className="eyebrow-line" /> {c.eyebrow}
                  </div>
                  <h2 style={headingStyle}>
                    {c.headingStart}
                    <br />
                    {c.headingAccent && <em>{c.headingAccent}</em>}
                  </h2>
                </div>
                <p style={bodyStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.sectionDescription}
                </p>
              </div>
              <div className="campus-grid">
                {items.map((item: any, idx: number) => (
                  <a
                    key={item.id || idx}
                    className={`campus-item ${item.featured || idx === 0 ? 'campus-large' : ''}`}
                    href={item.href || '#contact'}
                    onClick={(e) => {
                      if (editorMode) {
                        e.preventDefault();
                        e.stopPropagation();
                        onSelectSection?.(section.id, 'image');
                        return;
                      }
                      handleLinkClick(e, item.href);
                    }}
                  >
                    {item.imageSrc && <img src={item.imageSrc} alt={item.imageAlt || item.title} />}
                    <span className="campus-overlay">
                      <small>{item.tag}</small>
                      <strong>{item.title}</strong>
                      <b>↗</b>
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case 'gallery': {
        const items = Array.isArray(c.items) ? c.items : [];
        return (
          <section className="section gallery-section" id={section.anchorId || 'gallery'} style={sectionWrapperStyle}>
            <div className="container">
              <div className="section-heading">
                <div onClick={(e) => pickFocus(e, 'text')}>
                  <div className="eyebrow eyebrow-purple">
                    <span className="eyebrow-line" /> {c.eyebrow}
                  </div>
                  <h2 style={headingStyle}>
                    {c.headingStart}
                    <br />
                    {c.headingAccent && <em>{c.headingAccent}</em>}
                  </h2>
                </div>
                <p style={bodyStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.sectionDescription}
                </p>
              </div>
              <div
                className="gallery-grid"
                style={
                  section.layout?.columns
                    ? { gridTemplateColumns: `repeat(${section.layout.columns}, minmax(0, 1fr))` }
                    : undefined
                }
              >
                {items.map((item: any, idx: number) => (
                  <figure className="gallery-card" key={item.id || idx} onClick={(e) => pickFocus(e, 'image')}>
                    {item.mediaType === 'video' ? (
                      <video src={item.src} controls preload="metadata" />
                    ) : (
                      <img src={item.src} alt={item.alt || item.caption || 'School moment'} />
                    )}
                    <figcaption>{item.caption}</figcaption>
                  </figure>
                ))}
              </div>
              {c.showPortalBanner !== false && (
                <div className="gallery-admin">
                  <div onClick={(e) => pickFocus(e, 'text')}>
                    <strong>{c.portalHeadline || 'School staff?'}</strong>
                    <p>{c.portalDescription || 'Sign in to the Editor’s Portal to manage gallery media and website content.'}</p>
                  </div>
                  <div className="flex flex-wrap gap-3" onClick={(e) => pickFocus(e, 'buttons')}>
                    {(section.buttons || []).map((b, i) => renderButton(b, i))}
                  </div>
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'life': {
        const mainImg = section.images?.main;
        const secImg = section.images?.secondary;
        return (
          <section className="life-section section" id={section.anchorId || 'life'} style={sectionWrapperStyle}>
            <div className="container life-grid">
              <div className="life-copy" style={isReversed ? { order: 2 } : undefined}>
                <div className="eyebrow" onClick={(e) => pickFocus(e, 'text')}>
                  <span className="eyebrow-line" /> {c.eyebrow}
                </div>
                <h2 style={headingStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.headingStart}
                  <br />
                  {c.headingAccent && <em>{c.headingAccent}</em>}
                </h2>
                <p style={bodyStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.paragraphOne}
                </p>
                <p style={bodyStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.paragraphTwo}
                </p>
                <div className="flex flex-wrap gap-3" onClick={(e) => pickFocus(e, 'buttons')}>
                  {(section.buttons || []).map((b, i) => renderButton(b, i))}
                </div>
              </div>
              <div
                className="life-photos"
                style={isReversed ? { order: 1 } : undefined}
                onClick={(e) => pickFocus(e, 'image')}
              >
                {mainImg?.src && (
                  <div className="life-photo life-photo-one">
                    <img src={mainImg.src} alt={mainImg.alt || 'Students at Springout'} style={toImageStyle(mainImg)} />
                    <span>{c.photoOneCaption}</span>
                  </div>
                )}
                {secImg?.src && (
                  <div className="life-photo life-photo-two">
                    <img src={secImg.src} alt={secImg.alt || 'Growing together'} style={toImageStyle(secImg)} />
                    <span>{c.photoTwoCaption}</span>
                  </div>
                )}
                <div className="life-sticker">
                  {c.stickerLineOne}
                  <br />
                  <em>{c.stickerLineTwo}</em>
                  <br />
                  {c.stickerLineThree} <span>✳</span>
                </div>
              </div>
            </div>
          </section>
        );
      }

      case 'leadership': {
        const mainImg = section.images?.main;
        return (
          <section
            className="leadership-section section"
            id={section.anchorId || 'leadership'}
            style={sectionWrapperStyle}
          >
            <div className="container leadership-grid">
              <div
                className="leader-portrait"
                style={isReversed ? { order: 2 } : undefined}
                onClick={(e) => pickFocus(e, 'image')}
              >
                {mainImg?.src && (
                  <img
                    src={mainImg.src}
                    alt={mainImg.alt || 'Springout leadership'}
                    style={toImageStyle(mainImg)}
                  />
                )}
                <span className="portrait-caption">{c.portraitCaption}</span>
              </div>
              <div className="leader-copy" style={isReversed ? { order: 1 } : undefined}>
                <div className="eyebrow eyebrow-purple" onClick={(e) => pickFocus(e, 'text')}>
                  <span className="eyebrow-line" /> {c.eyebrow}
                </div>
                <h2 style={headingStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.headingStart} {c.headingAccent && <em>{c.headingAccent}</em>}
                </h2>
                <p className="large-copy" style={bodyStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.largeCopy}
                </p>
                <p style={bodyStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.bodyCopy}
                </p>
                <div className="leader-signoff" onClick={(e) => pickFocus(e, 'text')}>
                  <span className="sign-line" />
                  <span>
                    <strong>{c.signoffTitle}</strong>
                    <small>{c.signoffSubtitle}</small>
                  </span>
                </div>
              </div>
            </div>
          </section>
        );
      }

      case 'contact': {
        return (
          <section className="contact-section section" id={section.anchorId || 'contact'} style={sectionWrapperStyle}>
            <div className="container contact-panel">
              <div className="contact-copy">
                <div className="eyebrow" onClick={(e) => pickFocus(e, 'text')}>
                  <span className="eyebrow-line" /> {c.eyebrow}
                </div>
                <h2 style={headingStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.headingStart}
                  <br />
                  {c.headingAccent && <em>{c.headingAccent}</em>}
                </h2>
                <p style={bodyStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.bodyCopy}
                </p>
                <div className="contact-actions" onClick={(e) => pickFocus(e, 'buttons')}>
                  {(section.buttons || []).map((b, i) =>
                    b.variant === 'link' ? (
                      <a
                        key={b.id || i}
                        className="contact-secondary"
                        href={b.href || '#'}
                        style={b.textColor ? { color: b.textColor } : undefined}
                        target={b.openInNewTab ? '_blank' : undefined}
                        rel={b.openInNewTab ? 'noopener noreferrer' : undefined}
                        onClick={(e) => handleLinkClick(e, b.href, b.openInNewTab)}
                      >
                        {b.label} ↗
                      </a>
                    ) : (
                      renderButton(b, i)
                    )
                  )}
                </div>
              </div>
              <div className="contact-details" onClick={(e) => pickFocus(e, 'text')}>
                <div className="contact-detail">
                  <span className="detail-icon">⌖</span>
                  <div>
                    <small>{c.visitLabel || 'VISIT US'}</small>
                    <p>{renderMultiline(c.visitAddress)}</p>
                  </div>
                </div>
                <div className="contact-detail">
                  <span className="detail-icon">↗</span>
                  <div>
                    <small>{c.callLabel || 'CALL US'}</small>
                    <p>
                      <a href={`tel:${c.phoneOne}`}>{c.phoneOne}</a>
                      {c.phoneTwo && (
                        <>
                          <br />
                          <a href={`tel:${c.phoneTwo}`}>{c.phoneTwo}</a>
                        </>
                      )}
                    </p>
                  </div>
                </div>
                <div className="contact-detail">
                  <span className="detail-icon">◷</span>
                  <div>
                    <small>{c.hoursLabel || 'SCHOOL HOURS'}</small>
                    <p>{c.hoursText}</p>
                  </div>
                </div>
                {c.mapUrl && (
                  <a
                    className="map-link"
                    href={c.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => editorMode && e.preventDefault()}
                  >
                    {c.mapLabel || 'Find us on Google Maps'} <span>↗</span>
                  </a>
                )}
              </div>
            </div>
          </section>
        );
      }

      case 'rich_text': {
        const mainImg = section.images?.main;
        const hasImg = Boolean(mainImg?.src);
        return (
          <section className="section" id={section.anchorId} style={sectionWrapperStyle}>
            <div className="container">
              <div
                className={hasImg ? 'grid md:grid-cols-2 gap-12 items-center' : 'max-w-3xl mx-auto'}
              >
                <div style={isReversed && hasImg ? { order: 2 } : undefined}>
                  {c.eyebrow && (
                    <div className="eyebrow eyebrow-purple" style={{ color: '#76558f' }} onClick={(e) => pickFocus(e, 'text')}>
                      <span className="eyebrow-line" /> {c.eyebrow}
                    </div>
                  )}
                  <h2 style={headingStyle} onClick={(e) => pickFocus(e, 'text')}>
                    {c.headingStart} {c.headingAccent && <em>{c.headingAccent}</em>}
                  </h2>
                  <p className="large-copy" style={bodyStyle} onClick={(e) => pickFocus(e, 'text')}>
                    {renderMultiline(c.bodyCopy)}
                  </p>
                  {(section.buttons || []).length > 0 && (
                    <div className="flex flex-wrap gap-4 mt-7" onClick={(e) => pickFocus(e, 'buttons')}>
                      {(section.buttons || []).map((b, i) => renderButton(b, i))}
                    </div>
                  )}
                </div>
                {hasImg && (
                  <div
                    className="overflow-hidden border border-[#e8e1eb]"
                    style={isReversed ? { order: 1 } : undefined}
                    onClick={(e) => pickFocus(e, 'image')}
                  >
                    <img
                      src={mainImg!.src}
                      alt={mainImg!.alt || c.headingStart}
                      className="w-full h-[360px]"
                      style={toImageStyle(mainImg)}
                    />
                  </div>
                )}
              </div>
            </div>
          </section>
        );
      }

      case 'cta_banner': {
        return (
          <section className="section" id={section.anchorId} style={sectionWrapperStyle}>
            <div className="container text-center max-w-3xl mx-auto">
              {c.eyebrow && (
                <div className="eyebrow justify-center" onClick={(e) => pickFocus(e, 'text')}>
                  <span className="eyebrow-line" /> {c.eyebrow}
                </div>
              )}
              <h2 style={{ ...headingStyle, textAlign: headingStyle.textAlign || 'center' }} onClick={(e) => pickFocus(e, 'text')}>
                {c.headingStart} {c.headingAccent && <em>{c.headingAccent}</em>}
              </h2>
              <p
                style={{
                  ...bodyStyle,
                  textAlign: bodyStyle.textAlign || 'center',
                  maxWidth: '580px',
                  marginInline: 'auto',
                }}
                onClick={(e) => pickFocus(e, 'text')}
              >
                {c.bodyCopy}
              </p>
              <div className="flex flex-wrap justify-center gap-4 mt-8" onClick={(e) => pickFocus(e, 'buttons')}>
                {(section.buttons || []).map((b, i) => renderButton(b, i))}
              </div>
            </div>
          </section>
        );
      }

      case 'announcements_feed': {
        const list = editorMode ? announcements : announcements.filter((a) => a.status === 'published');
        return (
          <section className="section" id={section.anchorId || 'announcements'} style={sectionWrapperStyle}>
            <div className="container">
              <div className="section-heading">
                <div onClick={(e) => pickFocus(e, 'text')}>
                  <div className="eyebrow eyebrow-purple">
                    <span className="eyebrow-line" /> {c.eyebrow}
                  </div>
                  <h2 style={headingStyle}>
                    {c.headingStart} {c.headingAccent && <em>{c.headingAccent}</em>}
                  </h2>
                </div>
                <p style={bodyStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.sectionDescription}
                </p>
              </div>
              {list.length === 0 ? (
                <div className="p-8 bg-white border border-[#e8e1eb] text-center text-[#756e7b]">
                  No announcements published yet. Add announcements from the Editor’s Portal.
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-5">
                  {list.map((ann) => (
                    <article key={ann.id} className="bg-white border border-[#e8e1eb] p-6">
                      <div className="flex items-center justify-between gap-3 text-[11px] text-[#756e7b] mb-2">
                        <span className="font-bold uppercase tracking-wider text-[#56327a]">
                          {ann.category} {ann.pinned ? '· Pinned' : ''}
                        </span>
                        <span>{new Date(ann.createdAt).toLocaleDateString()}</span>
                      </div>
                      <h3 className="text-xl font-semibold text-[#21152f] mb-2" style={{ fontFamily: 'var(--serif)' }}>
                        {ann.title}
                      </h3>
                      <p className="text-[13px] text-[#50445a] leading-relaxed m-0">{ann.body}</p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'news_events_feed': {
        const list = editorMode ? newsEvents : newsEvents.filter((n) => n.status === 'published');
        return (
          <section className="section" id={section.anchorId || 'news'} style={sectionWrapperStyle}>
            <div className="container">
              <div className="section-heading">
                <div onClick={(e) => pickFocus(e, 'text')}>
                  <div className="eyebrow eyebrow-purple">
                    <span className="eyebrow-line" /> {c.eyebrow}
                  </div>
                  <h2 style={headingStyle}>
                    {c.headingStart} {c.headingAccent && <em>{c.headingAccent}</em>}
                  </h2>
                </div>
                <p style={bodyStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.sectionDescription}
                </p>
              </div>
              {list.length === 0 ? (
                <div className="p-8 bg-white border border-[#e8e1eb] text-center text-[#756e7b]">
                  No news or events published yet.
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-6">
                  {list.map((item) => (
                    <article key={item.id} className="bg-white border border-[#e8e1eb] overflow-hidden flex flex-col">
                      {item.imageUrl && (
                        <div className="h-56 overflow-hidden bg-[#eee7f1]">
                          <img src={item.imageUrl} alt={item.title} className="w-full h-full object-cover" />
                        </div>
                      )}
                      <div className="p-6 flex-1 flex flex-col">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-[#76558f] mb-2">
                          {item.category === 'event' ? 'Upcoming Event' : 'School News'} · {item.eventDate}
                          {item.location ? ` · ${item.location}` : ''}
                        </div>
                        <h3 className="text-2xl font-semibold text-[#21152f] mb-2" style={{ fontFamily: 'var(--serif)' }}>
                          {item.title}
                        </h3>
                        <p className="text-[13px] text-[#50445a] leading-relaxed m-0">{item.summary}</p>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        );
      }

      case 'feature_cards': {
        const cards = Array.isArray(c.cards) ? c.cards : [];
        return (
          <section className="section" id={section.anchorId} style={sectionWrapperStyle}>
            <div className="container">
              <div className="section-heading">
                <div onClick={(e) => pickFocus(e, 'text')}>
                  <div className="eyebrow eyebrow-purple">
                    <span className="eyebrow-line" /> {c.eyebrow}
                  </div>
                  <h2 style={headingStyle}>
                    {c.headingStart} {c.headingAccent && <em>{c.headingAccent}</em>}
                  </h2>
                </div>
                <p style={bodyStyle} onClick={(e) => pickFocus(e, 'text')}>
                  {c.sectionDescription}
                </p>
              </div>
              <div
                className="grid gap-5"
                style={{
                  gridTemplateColumns: `repeat(${section.layout?.columns || 3}, minmax(0, 1fr))`,
                }}
              >
                {cards.map((card: any, idx: number) => (
                  <div key={card.id || idx} className="bg-white border border-[#e8e1eb] p-6" onClick={(e) => pickFocus(e, 'text')}>
                    <div className="text-[10px] font-extrabold tracking-widest text-[#8c7b98] mb-3">{card.tag}</div>
                    <h3 className="text-2xl font-normal text-[#21152f] mb-2" style={{ fontFamily: 'var(--serif)' }}>
                      {card.title}
                    </h3>
                    <p className="text-[12px] text-[#756e7b] leading-relaxed m-0">{card.description}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      default:
        return null;
    }
  };

  if (!editorMode) {
    return <>{renderContent()}</>;
  }

  return (
    <div
      draggable={editorMode}
      onDragStart={() => onDragStart?.(index)}
      onDragOver={(e) => onDragOver?.(e, index)}
      onDrop={() => onDrop?.(index)}
      onClick={() => onSelectSection?.(section.id, 'text')}
      className={`relative group transition-all cursor-pointer ${
        isSelected ? 'ring-2 ring-violet-600 ring-inset z-10' : 'hover:ring-1 hover:ring-violet-400/70 hover:ring-inset'
      } ${!section.visible ? 'opacity-45 grayscale' : ''}`}
    >
      {/* Floating Elementor-style section control bar */}
      <div
        className={`absolute top-2 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 bg-slate-900/95 text-white px-2.5 py-1 rounded shadow-lg text-xs transition-opacity ${
          isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <span className="cursor-grab text-slate-400 pr-1 flex items-center" title="Drag to reorder">
          <GripVertical className="w-3.5 h-3.5" />
        </span>
        <span className="font-semibold text-[11px] pr-2 border-r border-slate-700 whitespace-nowrap">
          {section.name}
          {!section.visible ? ' (Hidden)' : ''}
        </span>
        <button
          type="button"
          disabled={index === 0}
          onClick={() => onMoveSection?.(index, -1)}
          className="p-1 hover:bg-slate-700 rounded disabled:opacity-30"
          title="Move section up"
        >
          <ArrowUp className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={index >= totalCount - 1}
          onClick={() => onMoveSection?.(index, 1)}
          className="p-1 hover:bg-slate-700 rounded disabled:opacity-30"
          title="Move section down"
        >
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onToggleVisibility?.(section.id)}
          className="p-1 hover:bg-slate-700 rounded"
          title={section.visible ? 'Hide section' : 'Show section'}
        >
          {section.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-amber-400" />}
        </button>
        <button
          type="button"
          onClick={() => onDuplicateSection?.(section.id)}
          className="p-1 hover:bg-slate-700 rounded"
          title="Duplicate section"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onDeleteSection?.(section.id)}
          className="p-1 hover:bg-red-600 rounded text-red-300 hover:text-white"
          title="Delete section"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {renderContent()}
    </div>
  );
};
