import type {
  AnnouncementItem,
  CmsPage,
  CmsSection,
  MediaAsset,
  MenusState,
  NewsEventItem,
  SectionType,
  SiteSettings,
} from '../types/cms.ts';

const NOW_ISO = new Date().toISOString();

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  schoolName: 'SPRINGOUT',
  schoolSubName: 'PRIVATE SCHOOLS',
  motto: 'Godliness and Diligence Enthrones',
  footerTagline: 'Growing minds. Building character. Opening futures.',
  footerCopyrightNote: 'Made for a brighter tomorrow.',
  announcementText: 'A place to learn, grow and thrive',
  announcementMotto: 'Godliness and Diligence Enthrones',
  announcementEnabled: true,
  logoUrl: '/images/school-badge.png',
  primaryColor: '#3a2057',
  accentColor: '#e8bd70',
  creamColor: '#faf8f4',
  address: '17A, Jimoh Street, Iyana Meiran,\noff Lagos–Abeokuta Expressway',
  phonePrimary: '08056300189',
  phoneSecondary: '08065125381',
  whatsappNumber: '2348056300189',
  schoolHours: '6:30am – 6:30pm',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=17A+Jimoh+Street+Iyana+Meiran+Lagos',
  email: 'admissions@springoutschools.edu.ng',
};

export const DEFAULT_MENUS: MenusState = {
  header: [
    { id: 'nav-about', label: 'Our Story', href: '#about' },
    { id: 'nav-academics', label: 'Academics', href: '#academics' },
    { id: 'nav-life', label: 'School Life', href: '#life' },
    { id: 'nav-gallery', label: 'Gallery', href: '#gallery' },
    { id: 'nav-campus', label: 'Our Campus', href: '#facilities' },
    { id: 'nav-leadership', label: 'Leadership', href: '#leadership' },
    { id: 'nav-contact', label: 'Talk to us', href: '#contact', isCta: true },
  ],
  footer: [
    { id: 'ft-about', label: 'Our Story', href: '#about' },
    { id: 'ft-academics', label: 'Academics', href: '#academics' },
    { id: 'ft-gallery', label: 'Gallery', href: '#gallery' },
    { id: 'ft-contact', label: 'Contact', href: '#contact' },
  ],
};

export const DEFAULT_ANNOUNCEMENTS: AnnouncementItem[] = [
  {
    id: 'ann-admissions',
    title: 'Admissions Open for New Academic Session',
    body: 'Enrolment is open for Early Years and Primary classes. Visit our campus on Jimoh Street, Iyana Meiran or call our admissions lines to schedule a tour.',
    category: 'Admissions',
    pinned: true,
    status: 'published',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'ann-resumption',
    title: 'School Hours & Morning Drop-Off Reminder',
    body: 'School gates open at 6:30am daily and close at 6:30pm. Parents are encouraged to drop off pupils promptly before morning assembly begins.',
    category: 'General',
    pinned: false,
    status: 'published',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
];

export const DEFAULT_NEWS_EVENTS: NewsEventItem[] = [
  {
    id: 'news-digital-lab',
    title: 'Hands-On Digital Learning in Our Computer Room',
    summary: 'Pupils build early digital literacy and keyboarding confidence through guided practical lessons in the Springout computer room.',
    body: 'Our computer room introduces learners to practical computing skills, safe technology habits, and creative problem-solving from an early stage.',
    category: 'news',
    eventDate: new Date().toISOString().slice(0, 10),
    location: 'Springout Computer Room',
    imageUrl: '/images/computer-room.png',
    status: 'published',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
  {
    id: 'event-open-day',
    title: 'Campus Tour & Parents’ Open Day',
    summary: 'Meet our educators, tour our classrooms and playground, and learn how Springout nurtures godliness, diligence, and curiosity.',
    body: 'Prospective parents and guardians are warmly invited to tour our classrooms, computer room, and outdoor play area, and speak directly with school leadership.',
    category: 'event',
    eventDate: new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10),
    location: '17A, Jimoh Street, Iyana Meiran',
    imageUrl: '/images/school-building.png',
    status: 'published',
    createdAt: NOW_ISO,
    updatedAt: NOW_ISO,
  },
];

export const BUILTIN_MEDIA_ASSETS: MediaAsset[] = [
  {
    id: 'med-builtin-badge',
    filename: 'school-badge.png',
    originalName: 'School Badge',
    url: '/images/school-badge.png',
    mimeType: 'image/png',
    mediaType: 'image',
    sizeBytes: 0,
    altText: 'Springout Private Schools badge',
    uploadedBy: 'System',
    isBuiltIn: true,
    createdAt: NOW_ISO,
  },
  {
    id: 'med-builtin-building',
    filename: 'school-building.png',
    originalName: 'School Building',
    url: '/images/school-building.png',
    mimeType: 'image/png',
    mediaType: 'image',
    sizeBytes: 0,
    altText: 'The Springout school building',
    uploadedBy: 'System',
    isBuiltIn: true,
    createdAt: NOW_ISO,
  },
  {
    id: 'med-builtin-proprietress',
    filename: 'proprietress.png',
    originalName: 'Proprietress Portrait',
    url: '/images/proprietress.png',
    mimeType: 'image/png',
    mediaType: 'image',
    sizeBytes: 0,
    altText: 'Springout proprietress',
    uploadedBy: 'System',
    isBuiltIn: true,
    createdAt: NOW_ISO,
  },
  {
    id: 'med-builtin-computer',
    filename: 'computer-room.png',
    originalName: 'Computer Room',
    url: '/images/computer-room.png',
    mimeType: 'image/png',
    mediaType: 'image',
    sizeBytes: 0,
    altText: 'School computer room',
    uploadedBy: 'System',
    isBuiltIn: true,
    createdAt: NOW_ISO,
  },
  {
    id: 'med-builtin-classroom-01',
    filename: 'classroom-01.png',
    originalName: 'Classroom 01',
    url: '/images/classroom-01.png',
    mimeType: 'image/png',
    mediaType: 'image',
    sizeBytes: 0,
    altText: 'Pupils learning in a classroom',
    uploadedBy: 'System',
    isBuiltIn: true,
    createdAt: NOW_ISO,
  },
  {
    id: 'med-builtin-classroom-02',
    filename: 'classroom-02.png',
    originalName: 'Classroom 02',
    url: '/images/classroom-02.png',
    mimeType: 'image/png',
    mediaType: 'image',
    sizeBytes: 0,
    altText: 'Classroom learning space',
    uploadedBy: 'System',
    isBuiltIn: true,
    createdAt: NOW_ISO,
  },
  {
    id: 'med-builtin-playground',
    filename: 'playground.png',
    originalName: 'School Playground',
    url: '/images/playground.png',
    mimeType: 'image/png',
    mediaType: 'image',
    sizeBytes: 0,
    altText: 'School playground and outdoor activity space',
    uploadedBy: 'System',
    isBuiltIn: true,
    createdAt: NOW_ISO,
  },
  {
    id: 'med-builtin-students-01',
    filename: 'students-01.png',
    originalName: 'Students Learning Together',
    url: '/images/students-01.png',
    mimeType: 'image/png',
    mediaType: 'image',
    sizeBytes: 0,
    altText: 'Springout pupils learning together',
    uploadedBy: 'System',
    isBuiltIn: true,
    createdAt: NOW_ISO,
  },
  {
    id: 'med-builtin-students-02',
    filename: 'students-02.png',
    originalName: 'Young Learners',
    url: '/images/students-02.png',
    mimeType: 'image/png',
    mediaType: 'image',
    sizeBytes: 0,
    altText: 'Young learners at Springout',
    uploadedBy: 'System',
    isBuiltIn: true,
    createdAt: NOW_ISO,
  },
];

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createSectionTemplate(type: SectionType): CmsSection {
  const id = makeId(`sec-${type}`);

  switch (type) {
    case 'hero':
      return {
        id,
        type: 'hero',
        name: 'Hero Banner',
        anchorId: 'home',
        visible: true,
        layout: { paddingTop: 64, paddingBottom: 48, layoutVariant: 'default' },
        content: {
          eyebrow: 'WELCOME TO SPRINGOUT',
          headingStart: 'Where bright\nfutures',
          headingAccent: 'begin.',
          lede: 'A nurturing school community where curiosity is encouraged, character is shaped, and every learner is given room to flourish.',
          mottoTitle: 'Godliness and Diligence Enthrones',
          mottoSubtitle: 'Our guiding motto',
          photoLabelTitle: 'A place to belong',
          photoLabelSubtitle: 'A foundation for lifelong learning',
          floatingNoteTitle: 'Growing with purpose',
          floatingNoteSubtitle: 'Learning for life',
          visualIndex: '01',
          visualIndexLabel: 'SPRINGOUT',
          bottomLeft: 'LEARNING WITH PURPOSE',
          bottomCenter: 'SCROLL TO EXPLORE',
          bottomRight: 'EST. 2012',
        },
        styles: {},
        images: {
          main: {
            src: '/images/school-building.png',
            alt: 'The Springout school building',
            objectFit: 'cover',
            objectPosition: 'center center',
          },
        },
        buttons: [
          {
            id: makeId('btn'),
            label: 'Discover our school',
            href: '#about',
            variant: 'gold',
          },
          {
            id: makeId('btn'),
            label: 'Explore learning',
            href: '#academics',
            variant: 'link',
          },
        ],
      };

    case 'intro_strip':
      return {
        id,
        type: 'intro_strip',
        name: 'Intro Strip',
        anchorId: 'intro-strip',
        visible: true,
        layout: {},
        content: {
          symbol: '✳',
          leadText: 'More than a school.',
          accentText: 'A place to discover what’s possible.',
        },
        styles: {},
        images: {},
        buttons: [
          {
            id: makeId('btn'),
            label: 'Learn about Springout',
            href: '#about',
            variant: 'link',
          },
        ],
      };

    case 'about':
      return {
        id,
        type: 'about',
        name: 'Our Story (About)',
        anchorId: 'about',
        visible: true,
        layout: { layoutVariant: 'default' },
        content: {
          eyebrow: 'THE SPRINGOUT DIFFERENCE',
          headingStart: 'Helping every child find their',
          headingAccent: 'spark.',
          largeCopy:
            'We believe education should do more than fill notebooks. It should build confidence, inspire questions and help children become thoughtful, capable people.',
          bodyCopy:
            'Founded on 12 September 2012, Springout Private Schools is committed to supporting learners through education, discipline and strong moral character.',
          sinceLabel: 'EST.',
          sinceYear: '2012',
          sinceCaption: 'LEARNING\nTOGETHER',
          values: [
            {
              id: 'val-1',
              number: '01',
              title: 'Purposeful learning',
              description: 'Building knowledge, understanding and curiosity.',
            },
            {
              id: 'val-2',
              number: '02',
              title: 'Character first',
              description: 'Encouraging respect, responsibility and diligence.',
            },
            {
              id: 'val-3',
              number: '03',
              title: 'Room to grow',
              description: 'Helping children develop confidence and potential.',
            },
          ],
        },
        styles: {},
        images: {
          main: {
            src: '/images/students-01.png',
            alt: 'Springout pupils learning together',
            objectFit: 'cover',
            objectPosition: 'center center',
          },
          secondary: {
            src: '/images/classroom-02.png',
            alt: 'A Springout classroom',
            objectFit: 'cover',
            objectPosition: 'center center',
          },
        },
        buttons: [
          {
            id: makeId('btn'),
            label: 'Get to know us',
            href: '#academics',
            variant: 'purple',
          },
        ],
      };

    case 'academics':
      return {
        id,
        type: 'academics',
        name: 'Academics Programmes',
        anchorId: 'academics',
        visible: true,
        layout: { columns: 3 },
        content: {
          eyebrow: 'LEARNING AT SPRINGOUT',
          headingStart: 'A strong start.',
          headingAccent: 'A bright tomorrow.',
          sectionDescription:
            'Every stage of learning is an opportunity to ask questions, build skills and discover new interests.',
          cards: [
            {
              id: 'acad-1',
              tag: '01 / EARLY YEARS',
              title: 'Early Years',
              description: 'A warm introduction to learning through exploration, play and positive routines.',
              imageSrc: '/images/students-02.png',
              imageAlt: 'Young learners at Springout',
              linkLabel: 'Ask about our programmes',
              linkHref: '#contact',
            },
            {
              id: 'acad-2',
              tag: '02 / PRIMARY',
              title: 'Primary Education',
              description: 'Developing core knowledge, independent thinking and a lasting love of learning.',
              imageSrc: '/images/classroom-01.png',
              imageAlt: 'Pupils learning in a classroom',
              linkLabel: 'Ask about our programmes',
              linkHref: '#contact',
            },
            {
              id: 'acad-3',
              tag: '03 / BEYOND THE CLASSROOM',
              title: 'Skills & Character',
              description: 'Making room for teamwork, creativity, responsibility and personal development.',
              imageSrc: '/images/playground.png',
              imageAlt: 'Outdoor play and activity space',
              linkLabel: 'Explore school life',
              linkHref: '#life',
            },
          ],
        },
        styles: {},
        images: {},
        buttons: [],
      };

    case 'statement':
      return {
        id,
        type: 'statement',
        name: 'Quote Statement Band',
        anchorId: 'statement',
        visible: true,
        layout: {},
        content: {
          symbol: '✳',
          quoteStart: 'We don’t just teach lessons.',
          quoteAccent: 'We help shape possibilities.',
          caption: 'A SPRINGOUT EDUCATION',
        },
        styles: {},
        images: {},
        buttons: [],
      };

    case 'campus':
      return {
        id,
        type: 'campus',
        name: 'Our Campus Bento Grid',
        anchorId: 'facilities',
        visible: true,
        layout: {},
        content: {
          eyebrow: 'SPACES TO DISCOVER',
          headingStart: 'Made for learning.',
          headingAccent: 'Built for belonging.',
          sectionDescription:
            'Take a look at some of the spaces that support learning, creativity and everyday school life.',
          items: [
            {
              id: 'camp-1',
              tag: '01 / OUR HOME',
              title: 'School campus',
              imageSrc: '/images/school-building.png',
              imageAlt: 'Springout school building',
              href: '#contact',
              featured: true,
            },
            {
              id: 'camp-2',
              tag: '02 / DIGITAL LEARNING',
              title: 'Computer room',
              imageSrc: '/images/computer-room.png',
              imageAlt: 'School computer room',
              href: '#contact',
            },
            {
              id: 'camp-3',
              tag: '03 / EVERYDAY LEARNING',
              title: 'Our classrooms',
              imageSrc: '/images/classroom-02.png',
              imageAlt: 'Classroom learning space',
              href: '#contact',
            },
            {
              id: 'camp-4',
              tag: '04 / PLAY & GROW',
              title: 'Playground',
              imageSrc: '/images/playground.png',
              imageAlt: 'School playground',
              href: '#contact',
            },
          ],
        },
        styles: {},
        images: {},
        buttons: [],
      };

    case 'gallery':
      return {
        id,
        type: 'gallery',
        name: 'Photo & Video Gallery',
        anchorId: 'gallery',
        visible: true,
        layout: { columns: 3 },
        content: {
          eyebrow: 'MOMENTS AT SPRINGOUT',
          headingStart: 'Our school.',
          headingAccent: 'In pictures & video.',
          sectionDescription: 'Explore learning, celebrations and everyday moments from our school community.',
          showPortalBanner: true,
          portalHeadline: 'School staff?',
          portalDescription: 'Sign in to the Editor’s Portal to manage gallery media and website content.',
          items: [
            {
              id: 'gal-1',
              src: '/images/students-01.png',
              alt: 'Students learning together',
              caption: 'Learning together',
              mediaType: 'image',
            },
            {
              id: 'gal-2',
              src: '/images/classroom-01.png',
              alt: 'Classroom activities',
              caption: 'In the classroom',
              mediaType: 'image',
            },
            {
              id: 'gal-3',
              src: '/images/playground.png',
              alt: 'Outdoor school activities',
              caption: 'Play and grow',
              mediaType: 'image',
            },
          ],
        },
        styles: {},
        images: {},
        buttons: [
          {
            id: makeId('btn'),
            label: 'Editor’s Portal',
            href: '/admin',
            variant: 'purple',
          },
        ],
      };

    case 'life':
      return {
        id,
        type: 'life',
        name: 'School Life Split',
        anchorId: 'life',
        visible: true,
        layout: { layoutVariant: 'default' },
        content: {
          eyebrow: 'LIFE AT SPRINGOUT',
          headingStart: 'Big moments.',
          headingAccent: 'Everyday magic.',
          paragraphOne:
            'School life is made up of new friendships, proud achievements, shared discoveries and the small moments that help children grow.',
          paragraphTwo:
            'We look forward to sharing more of our pupils’ activities and celebrations with families here.',
          photoOneCaption: 'Curiosity in action',
          photoTwoCaption: 'Growing together',
          stickerLineOne: 'LEARN',
          stickerLineTwo: 'GROW',
          stickerLineThree: 'THRIVE',
        },
        styles: {},
        images: {
          main: {
            src: '/images/students-02.png',
            alt: 'Students at Springout',
            objectFit: 'cover',
            objectPosition: 'center center',
          },
          secondary: {
            src: '/images/students-01.png',
            alt: 'Students learning together',
            objectFit: 'cover',
            objectPosition: 'center center',
          },
        },
        buttons: [
          {
            id: makeId('btn'),
            label: 'Explore our gallery',
            href: '#gallery',
            variant: 'gold',
          },
        ],
      };

    case 'leadership':
      return {
        id,
        type: 'leadership',
        name: 'Leadership & Care',
        anchorId: 'leadership',
        visible: true,
        layout: { layoutVariant: 'default' },
        content: {
          eyebrow: 'LEADERSHIP & CARE',
          headingStart: 'Every great journey starts with',
          headingAccent: 'care.',
          largeCopy:
            'A supportive school begins with people who care about each child’s growth, wellbeing and future.',
          bodyCopy:
            'At Springout, our commitment is to create a learning environment where children are encouraged to work diligently, treat others with respect and keep discovering what they can achieve.',
          portraitCaption: 'LEADERSHIP AT SPRINGOUT',
          signoffTitle: 'Springout Private Schools',
          signoffSubtitle: 'Godliness and Diligence Enthrones',
        },
        styles: {},
        images: {
          main: {
            src: '/images/proprietress.png',
            alt: 'Springout proprietress',
            objectFit: 'cover',
            objectPosition: 'center 25%',
          },
        },
        buttons: [],
      };

    case 'contact':
      return {
        id,
        type: 'contact',
        name: 'Contact & Hours Panel',
        anchorId: 'contact',
        visible: true,
        layout: {},
        content: {
          eyebrow: 'YOUR NEXT STEP STARTS HERE',
          headingStart: 'Let’s talk about',
          headingAccent: 'your child’s future.',
          bodyCopy:
            'Want to learn more about Springout Private Schools? Reach out to us and we’ll be happy to help with your enquiry.',
          visitLabel: 'VISIT US',
          visitAddress: '17A, Jimoh Street, Iyana Meiran,\noff Lagos–Abeokuta Expressway',
          callLabel: 'CALL US',
          phoneOne: '08056300189',
          phoneTwo: '08065125381',
          hoursLabel: 'SCHOOL HOURS',
          hoursText: '6:30am – 6:30pm',
          mapUrl: 'https://www.google.com/maps/search/?api=1&query=17A+Jimoh+Street+Iyana+Meiran+Lagos',
          mapLabel: 'Find us on Google Maps',
        },
        styles: {},
        images: {},
        buttons: [
          {
            id: makeId('btn'),
            label: 'Call the school',
            href: 'tel:08056300189',
            variant: 'gold',
          },
          {
            id: makeId('btn'),
            label: 'Message us on WhatsApp',
            href: 'https://wa.me/2348056300189',
            variant: 'link',
            openInNewTab: true,
          },
        ],
      };

    case 'rich_text':
      return {
        id,
        type: 'rich_text',
        name: 'Text & Media Block',
        anchorId: id,
        visible: true,
        layout: { backgroundColor: '#faf8f4', paddingTop: 72, paddingBottom: 72, layoutVariant: 'default' },
        content: {
          eyebrow: 'SPRINGOUT UPDATE',
          headingStart: 'Tell your school’s',
          headingAccent: 'story.',
          bodyCopy:
            'Use this flexible content block to share policies, academic highlights, parent guides, or termly messages with your community.',
        },
        styles: {},
        images: {
          main: {
            src: '/images/classroom-01.png',
            alt: 'Springout classroom',
            objectFit: 'cover',
            objectPosition: 'center center',
          },
        },
        buttons: [
          {
            id: makeId('btn'),
            label: 'Contact Admissions',
            href: '#contact',
            variant: 'purple',
          },
        ],
      };

    case 'cta_banner':
      return {
        id,
        type: 'cta_banner',
        name: 'Call-to-Action Banner',
        anchorId: id,
        visible: true,
        layout: { backgroundColor: '#3a2057', textColor: '#ffffff', paddingTop: 64, paddingBottom: 64 },
        content: {
          eyebrow: 'ADMISSIONS',
          headingStart: 'Ready to visit',
          headingAccent: 'Springout?',
          bodyCopy: 'Speak with our admissions team to arrange a school tour or ask about enrolment for the upcoming term.',
        },
        styles: {
          heading: { color: '#ffffff', textAlign: 'center' },
          body: { color: '#e6dce9', textAlign: 'center' },
        },
        images: {},
        buttons: [
          {
            id: makeId('btn'),
            label: 'Talk to us',
            href: '#contact',
            variant: 'gold',
          },
        ],
      };

    case 'announcements_feed':
      return {
        id,
        type: 'announcements_feed',
        name: 'Announcements Feed',
        anchorId: 'announcements',
        visible: true,
        layout: { backgroundColor: '#faf8f4', paddingTop: 72, paddingBottom: 72 },
        content: {
          eyebrow: 'SCHOOL NOTICES',
          headingStart: 'Latest',
          headingAccent: 'announcements.',
          sectionDescription: 'Important updates, term dates, and notices from Springout Private Schools.',
        },
        styles: {},
        images: {},
        buttons: [],
      };

    case 'news_events_feed':
      return {
        id,
        type: 'news_events_feed',
        name: 'News & Events Feed',
        anchorId: 'news',
        visible: true,
        layout: { backgroundColor: '#f1edf3', paddingTop: 72, paddingBottom: 72 },
        content: {
          eyebrow: 'NEWS & EVENTS',
          headingStart: 'Stories &',
          headingAccent: 'upcoming events.',
          sectionDescription: 'Stay up to date with celebrations, campus events, and pupil achievements.',
        },
        styles: {},
        images: {},
        buttons: [],
      };

    case 'feature_cards':
      return {
        id,
        type: 'feature_cards',
        name: 'Feature Pillars Grid',
        anchorId: id,
        visible: true,
        layout: { backgroundColor: '#faf8f4', paddingTop: 72, paddingBottom: 72, columns: 3 },
        content: {
          eyebrow: 'OUR PILLARS',
          headingStart: 'Built on',
          headingAccent: 'strong foundations.',
          sectionDescription: 'Key commitments that guide our educators and learners every day.',
          cards: [
            {
              id: 'fc-1',
              tag: '01 / EXCELLENCE',
              title: 'Strong Academics',
              description: 'Structured, attentive teaching that helps every learner build lasting confidence.',
            },
            {
              id: 'fc-2',
              tag: '02 / VALUES',
              title: 'Moral Character',
              description: 'Rooted in respect, honesty, responsibility, and godliness.',
            },
            {
              id: 'fc-3',
              tag: '03 / COMMUNITY',
              title: 'Safe Environment',
              description: 'A welcoming campus where families and staff partner for every child’s growth.',
            },
          ],
        },
        styles: {},
        images: {},
        buttons: [],
      };
  }
}

const HOME_SECTIONS: CmsSection[] = [
  createSectionTemplate('hero'),
  createSectionTemplate('intro_strip'),
  createSectionTemplate('about'),
  createSectionTemplate('academics'),
  createSectionTemplate('statement'),
  createSectionTemplate('campus'),
  createSectionTemplate('gallery'),
  createSectionTemplate('life'),
  createSectionTemplate('leadership'),
  createSectionTemplate('contact'),
];

export const DEFAULT_PAGES: CmsPage[] = [
  {
    id: 'page-home',
    slug: 'home',
    title: 'Home',
    seoDescription:
      'Discover Springout Private Schools — a nurturing learning community built on godliness, diligence and a love of learning.',
    isHomepage: true,
    visibility: 'public',
    status: 'published',
    hasUnpublishedChanges: false,
    updatedAt: NOW_ISO,
    publishedAt: NOW_ISO,
    draftSections: HOME_SECTIONS,
    publishedSections: HOME_SECTIONS,
  },
];
