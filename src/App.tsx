import React, { Suspense, useCallback, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { BibleSkeleton, HymnsSkeleton, DevotionSkeleton } from './components/SkeletonScreens';
import Layout from './components/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ToastHost } from './components/Toast';
import { UpdateNotice } from './components/UpdateNotice';
import { DialogHost } from './components/Dialog';
import { useIsDesktop } from './hooks/useMediaQuery';
import { Splash } from './components/Splash';
import { tr } from './i18n';

/** On a computer the app opens in Studio; on a phone, at Today */
function Start() {
  return useIsDesktop() ? <Studio /> : <Home />;
}

/**
 * A screen loaded when first wanted, like React.lazy, but drawn straight away once its code is here: no loading
 * placeholder flashes over a page the server already sent with its words.
 */
function readingScreen<P extends object>(load: () => Promise<{ default: React.ComponentType<P> }>) {
  let ready: React.ComponentType<P> | null = null;
  const fetchIt = () => load().then(m => { ready = m.default; return m; });
  const Lazy = React.lazy(fetchIt);
  const Screen = (props: P) => (ready ? React.createElement(ready, props) : React.createElement(Lazy as unknown as React.ComponentType<P>, props));
  Screen.preload = () => fetchIt().then(() => {});
  return Screen;
}

// Lazy loading pages
const Home = readingScreen(() => import('./pages/Home'));
const Studio = readingScreen(() => import('./pages/Studio'));
const Services = readingScreen(() => import('./pages/Services'));
const ServiceDetail = readingScreen(() => import('./pages/ServiceDetail'));
const Hymns = readingScreen(() => import('./pages/Hymns'));
const HymnDetail = readingScreen(() => import('./pages/HymnDetail'));
const Lessons = readingScreen(() => import('./pages/Lessons'));
const LessonDetail = readingScreen(() => import('./pages/LessonDetail'));
const Bible = readingScreen(() => import('./pages/Bible'));
const BibleChapter = readingScreen(() => import('./pages/BibleChapter'));
const Devotion = readingScreen(() => import('./pages/Devotion'));
const Suggestions = readingScreen(() => import('./pages/Suggestions'));
const Display = readingScreen(() => import('./pages/Display'));
const Control = readingScreen(() => import('./pages/Control'));
const Constitution = readingScreen(() => import('./pages/Constitution'));
const Notes = readingScreen(() => import('./pages/Notes'));
const SignIn = readingScreen(() => import('./pages/SignIn'));
const Onboarding = readingScreen(() => import('./pages/Onboarding'));
const Profile = readingScreen(() => import('./pages/Profile'));
const OurChurch = readingScreen(() => import('./pages/OurChurch'));
const PrayerRequests = readingScreen(() => import('./pages/PrayerRequests'));
const Articles = readingScreen(() => import('./pages/Articles'));
const ArticleDetail = readingScreen(() => import('./pages/ArticleDetail'));
const ArticleEditor = readingScreen(() => import('./pages/ArticleEditor'));
const Events = readingScreen(() => import('./pages/Events'));
const Directory = readingScreen(() => import('./pages/Directory'));
const ParishPage = readingScreen(() => import('./pages/ParishPage'));
const ParishAdmin = readingScreen(() => import('./pages/ParishAdmin'));
const Give = readingScreen(() => import('./pages/Give'));
const Live = readingScreen(() => import('./pages/Live'));
const LiveStream = readingScreen(() => import('./pages/LiveStream'));
const Quiz = readingScreen(() => import('./pages/Quiz'));
const Learn = readingScreen(() => import('./pages/Learn'));
const Christmas = readingScreen(() => import('./pages/Christmas'));
const Library = readingScreen(() => import('./pages/Library'));
const ChurchStructure = readingScreen(() => import('./pages/ChurchStructure'));
const Person = readingScreen(() => import('./pages/Person'));
const Install = readingScreen(() => import('./pages/Install'));
const ParishSpace = readingScreen(() => import('./pages/ParishSpace'));
const JoinSpace = readingScreen(() => import('./pages/JoinSpace'));
const SharedRoster = React.lazy(() => import('./pages/Shared').then(m => ({ default: m.SharedRoster })));
const SharedPost = React.lazy(() => import('./pages/Shared').then(m => ({ default: m.SharedPost })));
const Stories = readingScreen(() => import('./pages/Stories'));
const StoryDetail = readingScreen(() => import('./pages/StoryDetail'));
const MapGames = readingScreen(() => import('./pages/MapGames'));
const Moderate = readingScreen(() => import('./pages/Moderate'));
const Admin = readingScreen(() => import('./pages/Admin'));
const GoLive = readingScreen(() => import('./pages/GoLive'));
const JoinStudio = readingScreen(() => import('./pages/JoinStudio'));
const NotFound = readingScreen(() => import('./pages/NotFound'));

const LoadingFallback = () => (
  <div className="flex items-center justify-center min-h-[60vh]">
    <div className="flex flex-col items-center gap-3">
      <div className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
           style={{ borderColor: 'var(--color-accent-brand)', borderTopColor: 'transparent' }} />
      <span className="text-sm font-medium" style={{ color: 'var(--color-text-muted)' }}>{tr('Loading...')}</span>
    </div>
  </div>
);

const SPLASH_KEY = 'cw-splash-seen';
// Once per page load: the app is drawn again when the language changes
let splashShown = false;

/** The splash opens the app once per visit, not on the projector screens, nor for test browsers (unless ?splash) */
function shouldSplash(): boolean {
  if (splashShown) return false;
  try {
    if (new URLSearchParams(window.location.search).has('splash')) return true;
    // Someone arriving at a hymn or a chapter from a link or a search came for it, not for a welcome
    if (!/^\/(today)?$/.test(window.location.pathname) || navigator.webdriver) return false;
    return !sessionStorage.getItem(SPLASH_KEY);
  } catch {
    return false;
  }
}

function App() {
  const [splash, setSplash] = useState(shouldSplash);
  const endSplash = useCallback(() => {
    splashShown = true;
    try { sessionStorage.setItem(SPLASH_KEY, '1'); } catch {}
    setSplash(false);
  }, []);
  return (
    <ErrorBoundary>
      <Suspense fallback={<LoadingFallback />}>
        <Routes>
          {/* Full-screen pages - no app layout */}
          <Route path="/display" element={<Display />} />
          <Route path="/control" element={<Control />} />
          <Route path="/go-live" element={<GoLive />} />
          <Route path="/join-studio/:code" element={<JoinStudio />} />
          <Route path="/signin" element={<SignIn />} />
          <Route path="/welcome" element={<Onboarding />} />

          {/* Main layout pages */}
          <Route element={<Layout />}>
            <Route path="/" element={<Start />} />
            <Route path="/today" element={<Home />} />
            <Route path="/studio" element={<Studio />} />
            <Route path="/services" element={<Services />} />
            <Route path="/services/:serviceId" element={<ServiceDetail />} />
            <Route path="/hymns" element={<Suspense fallback={<HymnsSkeleton />}><Hymns /></Suspense>} />
            <Route path="/hymns/:number" element={<Suspense fallback={<HymnsSkeleton />}><HymnDetail /></Suspense>} />
            <Route path="/lessons" element={<Lessons />} />
            <Route path="/lessons/:date" element={<LessonDetail />} />
            <Route path="/bible" element={<Suspense fallback={<BibleSkeleton />}><Bible /></Suspense>} />
            <Route path="/bible/:book/:chapter" element={<Suspense fallback={<BibleSkeleton />}><BibleChapter /></Suspense>} />
            <Route path="/devotion" element={<Suspense fallback={<DevotionSkeleton />}><Devotion /></Suspense>} />
            <Route path="/suggestions" element={<Suggestions />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/constitution" element={<Constitution />} />
            <Route path="/our-church" element={<OurChurch />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/prayer-requests" element={<PrayerRequests />} />
            <Route path="/articles" element={<Articles />} />
            <Route path="/articles/write" element={<ArticleEditor />} />
            <Route path="/articles/:id" element={<ArticleDetail />} />
            <Route path="/events" element={<Events />} />
            <Route path="/directory" element={<Directory />} />
            <Route path="/directory/:id" element={<ParishPage />} />
            <Route path="/parish-admin" element={<ParishAdmin />} />
            <Route path="/give" element={<Give />} />
            <Route path="/live" element={<Live />} />
            <Route path="/online-church" element={<Live />} />
            <Route path="/live/:id" element={<LiveStream />} />
            <Route path="/learn" element={<Learn />} />
            <Route path="/christmas" element={<Christmas />} />
            <Route path="/library" element={<Library />} />
            <Route path="/structure" element={<ChurchStructure />} />
            <Route path="/people/:id" element={<Person />} />
            <Route path="/install" element={<Install />} />
            <Route path="/space" element={<ParishSpace />} />
            <Route path="/join/:token" element={<JoinSpace />} />
            <Route path="/roster/:token" element={<SharedRoster />} />
            <Route path="/shared/:token" element={<SharedPost />} />
            <Route path="/download" element={<Navigate to="/install" replace />} />
            <Route path="/app" element={<Navigate to="/install" replace />} />
            <Route path="/stories" element={<Stories />} />
            <Route path="/stories/:id" element={<StoryDetail />} />
            <Route path="/quiz" element={<Quiz />} />
            <Route path="/maps" element={<MapGames />} />
            <Route path="/moderate" element={<Moderate />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
      {/* Drawn over the app, which loads underneath */}
      {splash && <Splash onDone={endSplash} />}
      <OfflineIndicator />
      <ToastHost />
      <UpdateNotice />
      <DialogHost />
      {/* Vercel serves its script only on deployments */}
      {!['localhost', '127.0.0.1'].includes(window.location.hostname) && <SpeedInsights />}
    </ErrorBoundary>
  );
}

/**
 * On a page the server sent with its words (middleware.ts), fetch the screen that shows it, and its data,
 * before the app first draws: the words stay on screen until the app can show the same page.
 */
export async function readyForPage(path: string): Promise<void> {
  const [section, id, extra] = path.split('/').filter(Boolean);
  const waits: Promise<unknown>[] = [];
  const data = (load: () => Promise<unknown>) => waits.push(load());
  if (!section) waits.push(window.matchMedia('(min-width: 1024px)').matches ? Studio.preload() : Home.preload());
  else if (section === 'today') waits.push(Home.preload());
  else if (section === 'hymns') {
    if (id) waits.push(HymnDetail.preload());
    else { waits.push(Hymns.preload()); data(() => import('./hooks/useHymns').then(m => m.loadHymns())); }
  } else if (section === 'bible') {
    if (id && extra) {
      waits.push(BibleChapter.preload());
      data(() => import('./hooks/useBible').then(async ({ loadChapter, preferredBibleVersion }) => {
        const { BIBLE_BOOKS } = await import('./data/bibleBooks');
        const book = BIBLE_BOOKS.find(b => b.name.toLowerCase().replace(/\s+/g, '-') === id.toLowerCase());
        if (book) await loadChapter(book.name, Number(extra), new URLSearchParams(window.location.search).get('lang') || preferredBibleVersion());
      }));
    } else waits.push(Bible.preload());
  } else if (section === 'services') {
    waits.push(id ? ServiceDetail.preload() : Services.preload());
    data(() => import('./hooks/useServices').then(m => m.loadServices()));
  } else if (section === 'devotion') {
    waits.push(Devotion.preload());
    data(() => import('./hooks/useServices').then(m => m.loadServices()));
    data(() => import('./lib/devotion').then(m => m.loadDevotion()));
  } else if (section === 'lessons') {
    waits.push(id ? LessonDetail.preload() : Lessons.preload());
    data(() => import('./hooks/useLessons').then(m => m.loadLessons()));
  } else if (section === 'stories') {
    waits.push(id ? StoryDetail.preload() : Stories.preload());
    data(() => import('./lib/stories').then(m => m.loadStoryIndex()));
  } else if (section === 'constitution') {
    waits.push(Constitution.preload());
    data(() => import('./hooks/useConstitution').then(m => m.loadConstitution()));
  } else if (section === 'directory') {
    waits.push(id ? ParishPage.preload() : Directory.preload());
    data(() => import('./hooks/useParishes').then(m => m.preloadParishes()));
  } else if (section === 'articles' && id && id !== 'write') waits.push(ArticleDetail.preload());
  else {
    const screens: Record<string, { preload: () => Promise<void> }> = {
      learn: Learn, quiz: Quiz, maps: MapGames, events: Events, live: Live, articles: Articles, 'our-church': OurChurch,
      install: Install, library: Library, structure: ChurchStructure, christmas: Christmas,
    };
    if (screens[section]) waits.push(screens[section].preload());
  }
  await Promise.all(waits.map(w => w.catch(() => {})));
}

export default App;
