export type UserRole = 'admin' | 'editor' | 'contributor';

export interface UserRecord {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface TextStyleProps {
  fontSize?: number;
  color?: string;
  textAlign?: 'left' | 'center' | 'right';
  fontWeight?: number;
}

export interface ImageProps {
  src: string;
  alt: string;
  width?: string;
  height?: string;
  objectFit?: 'cover' | 'contain';
  objectPosition?: string;
}

export interface ButtonProps {
  id: string;
  label: string;
  href: string;
  variant: 'gold' | 'purple' | 'outline' | 'link';
  bgColor?: string;
  textColor?: string;
  openInNewTab?: boolean;
}

export interface SectionLayoutProps {
  backgroundColor?: string;
  textColor?: string;
  paddingTop?: number;
  paddingBottom?: number;
  layoutVariant?: 'default' | 'reversed' | 'centered';
  columns?: number;
}

export type SectionType =
  | 'hero'
  | 'intro_strip'
  | 'about'
  | 'academics'
  | 'statement'
  | 'campus'
  | 'gallery'
  | 'life'
  | 'leadership'
  | 'contact'
  | 'rich_text'
  | 'cta_banner'
  | 'announcements_feed'
  | 'news_events_feed'
  | 'feature_cards';

export interface CmsSection {
  id: string;
  type: SectionType;
  name: string;
  anchorId?: string;
  visible: boolean;
  layout: SectionLayoutProps;
  content: Record<string, any>;
  styles: Record<string, TextStyleProps>;
  images: Record<string, ImageProps>;
  buttons: ButtonProps[];
}

export type PageVisibility = 'public' | 'hidden' | 'draft';

export interface CmsPage {
  id: string;
  slug: string;
  title: string;
  seoDescription: string;
  isHomepage: boolean;
  visibility: PageVisibility;
  status: 'published' | 'draft';
  hasUnpublishedChanges: boolean;
  updatedAt: string;
  publishedAt: string | null;
  draftSections: CmsSection[];
  publishedSections: CmsSection[];
}

export interface MenuItem {
  id: string;
  label: string;
  href: string;
  isCta?: boolean;
  openInNewTab?: boolean;
}

export interface MenusState {
  header: MenuItem[];
  footer: MenuItem[];
}

export interface SiteSettings {
  schoolName: string;
  schoolSubName: string;
  motto: string;
  footerTagline: string;
  footerCopyrightNote: string;
  announcementText: string;
  announcementMotto: string;
  announcementEnabled: boolean;
  logoUrl: string;
  primaryColor: string;
  accentColor: string;
  creamColor: string;
  address: string;
  phonePrimary: string;
  phoneSecondary: string;
  whatsappNumber: string;
  schoolHours: string;
  mapsUrl: string;
  email: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  category: string;
  pinned: boolean;
  status: 'published' | 'draft';
  createdAt: string;
  updatedAt: string;
}

export interface NewsEventItem {
  id: string;
  title: string;
  summary: string;
  body: string;
  category: 'news' | 'event';
  eventDate: string;
  location: string;
  imageUrl: string;
  status: 'published' | 'draft';
  createdAt: string;
  updatedAt: string;
}

export type MediaType = 'image' | 'video' | 'document';

export interface MediaAsset {
  id: string;
  filename: string;
  originalName: string;
  url: string;
  mimeType: string;
  mediaType: MediaType;
  sizeBytes: number;
  altText: string;
  uploadedBy: string;
  createdAt: string;
  isBuiltIn?: boolean;
}

export interface PageRevision {
  id: string;
  pageId: string;
  revisionType: 'draft' | 'published' | 'restore';
  note: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  sections: CmsSection[];
}

export interface AuditLogEntry {
  id: string;
  actorName: string;
  actorUsername: string;
  action: string;
  target: string;
  createdAt: string;
}

export interface PublicSitePayload {
  settings: SiteSettings;
  menus: MenusState;
  pages: Array<{
    id: string;
    slug: string;
    title: string;
    seoDescription: string;
    isHomepage: boolean;
    visibility: PageVisibility;
    sections: CmsSection[];
  }>;
  announcements: AnnouncementItem[];
  newsEvents: NewsEventItem[];
  isPreview?: boolean;
  hasUnpublishedChanges?: boolean;
}
