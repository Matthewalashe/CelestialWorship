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
const Services = React.lazy(() => import('./pages/Services'));
const ServiceDetail = readingScreen(() => import('./pages/ServiceDetail'));
const Hymns = React.lazy(() => import('./pages/Hymns'));
const HymnDetail = readingScreen(() => import('./pages/HymnDetail'));
const Lessons = React.lazy(() => import('./pages/Lessons'));
const LessonDetail = React.lazy(() => import('./pages/LessonDetail'));
const Bible = React.lazy(() => import('./pages/Bible'));
const BibleChapter = readingScreen(() => import('./pages/BibleChapter'));
const Devotion = React.lazy(() => import('./pages/Devotion'));
const Suggestions = React.lazy(() => import('./pages/Suggestions'));
const Display = React.lazy(() => import('./pages/Display'));
const Control = React.lazy(() => import('./pages/Control'));
const Constitution = React.lazy(() => import('./pages/Constitution'));
const Notes = React.lazy(() => import('./pages/Notes'));
const SignIn = React.lazy(() => import('./pages/SignIn'));
const Onboarding = React.lazy(() => import('./pages/Onboarding'));
const Profile = React.lazy(() => import('./pages/Profile'));
const OurChurch = React.lazy(() => import('./pages/OurChurch'));
const PrayerRequests = React.lazy(() => import('./pages/PrayerRequests'));
const Articles = React.lazy(() => import('./pages/Articles'));
const ArticleDetail = readingScreen(() => import('./pages/ArticleDetail'));
const ArticleEditor = React.lazy(() => import('./pages/ArticleEditor'));
const Events = React.lazy(() => import('./pages/Events'));
const Directory = React.lazy(() => import('./pages/Directory'));
const ParishPage = readingScreen(() => import('./pages/ParishPage'));
const ParishAdmin = React.lazy(() => import('./pages/ParishAdmin'));
const Give = React.lazy(() => import('./pages/Give'));
const Live = React.lazy(() => import('./pages/Live'));
const LiveStream = React.lazy(() => import('./pages/LiveStream'));
const Quiz = React.lazy(() => import('./pages/Quiz'));
const Learn = React.lazy(() => import('./pages/Learn'));
const Christmas = React.lazy(() => import('./pages/Christmas'));
const Library = React.lazy(() => import('./pages/Library'));
const ChurchStructure = React.lazy(() => import('./pages/ChurchStructure'));
const Person = React.lazy(() => import('./pages/Person'));
const Install = React.lazy(() => import('./pages/Install'));
const ParishSpace = React.lazy(() => import('./pages/ParishSpace'));
const JoinSpace = React.lazy(() => import('./pages/JoinSpace'));
const SharedRoster = React.lazy(() => import('./pages/Shared').then(m => ({ default: m.SharedRoster })));
const SharedPost = React.lazy(() => import('./pages/Shared').then(m => ({ default: m.SharedPost })));
const Stories = React.lazy(() => import('./pages/Stories'));
const StoryDetail = readingScreen(() => import('./pages/StoryDetail'));
const MapGames = React.lazy(() => import('./pages/MapGames'));
const Moderate = React.lazy(() => import('./pages/Moderate'));
const Admin = React.lazy(() => import('./pages/Admin'));
const GoLive = React.lazy(() => import('./pages/GoLive'));
const JoinStudio = React.lazy(() => import('./pages/JoinStudio'));
const NotFound = React.lazy(() => import('./pages/NotFound'));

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
  if (!section || section === 'today') waits.push(window.matchMedia('(min-width: 1024px)').matches && !section ? Studio.preload() : Home.preload());
  else if (section === 'hymns' && id) waits.push(HymnDetail.preload());
  else if (section === 'bible' && id && extra) {
    waits.push(BibleChapter.preload());
    waits.push(import('./hooks/useBible').then(async ({ loadChapter, preferredBibleVersion }) => {
      const { BIBLE_BOOKS } = await import('./data/bibleBooks');
      const book = BIBLE_BOOKS.find(b => b.name.toLowerCase().replace(/\s+/g, '-') === id.toLowerCase());
      if (book) await loadChapter(book.name, Number(extra), new URLSearchParams(window.location.search).get('lang') || preferredBibleVersion());
    }));
  } else if (section === 'services' && id) waits.push(ServiceDetail.preload());
  else if (section === 'stories' && id) waits.push(StoryDetail.preload());
  else if (section === 'directory' && id) waits.push(ParishPage.preload());
  else if (section === 'articles' && id && id !== 'write') waits.push(ArticleDetail.preload());
  await Promise.all(waits.map(w => w.catch(() => {})));
}

export default App;
