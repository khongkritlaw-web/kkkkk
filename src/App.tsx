import React, {useCallback, useEffect, useState} from 'react';
import {APIProvider} from '@vis.gl/react-google-maps';
import {doc, onSnapshot} from 'firebase/firestore';
import {Moon, Sun} from 'lucide-react';
import {ErrorBoundary} from './components/ErrorBoundary';
import {
  MapPopupModal,
  type MapTarget,
  type ResolvedPlaceData,
} from './components/MapPopupModal';
import {SurveyForm} from './components/SurveyForm';
import {SurveySummary} from './components/SurveySummary';
import {
  db,
  handleFirestoreError,
  OperationType,
  type LocalPickRecord,
  type SurveyOverviewData,
} from './firebase';

const MAPS_API_KEY =
  import.meta.env.VITE_GOOGLE_MAPS_API_KEY ||
  (typeof __GOOGLE_MAPS_API_KEY__ !== 'undefined' ? __GOOGLE_MAPS_API_KEY__ : '');

const LOCAL_PICKS_KEY = 'survey_local_picks_v1';

function SurveyWorkspace() {
  const [overview, setOverview] = useState<SurveyOverviewData | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<string | null>(null);

  const [myLocalPicks, setMyLocalPicks] = useState<LocalPickRecord[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_PICKS_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [selectedOrder, setSelectedOrder] = useState('');
  const [selectedProvince, setSelectedProvince] = useState('');
  const [selectedPrimary, setSelectedPrimary] = useState('');
  const [selectedBackup1, setSelectedBackup1] = useState('');
  const [selectedBackup2, setSelectedBackup2] = useState('');

  const [mapTarget, setMapTarget] = useState<MapTarget | null>(null);
  const [placeCache, setPlaceCache] = useState<Record<string, ResolvedPlaceData>>({});
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const [dark, setDark] = useState(() => {
    if (typeof window === 'undefined') return false;
    const saved = localStorage.getItem('survey_theme');
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (dark) {
      root.classList.add('dark');
      localStorage.setItem('survey_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('survey_theme', 'light');
    }
  }, [dark]);

  useEffect(() => {
    const handler = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  useEffect(() => {
    setOverviewLoading(true);
    setOverviewError(null);

    const overviewRef = doc(db, 'summary', 'overview');
    const unsub = onSnapshot(
      overviewRef,
      (snap) => {
        setOverviewLoading(false);
        setOverviewError(null);
        if (snap.exists()) {
          setOverview(snap.data() as SurveyOverviewData);
        } else {
          setOverview({
            usedOrders: [],
            primaryCounts: {},
            backupCounts: {},
            totalSubmitted: 0,
          });
        }
      },
      (err) => {
        setOverviewLoading(false);
        setOverviewError('ไม่สามารถโหลดข้อมูลภาพรวมได้ในขณะนี้');
        handleFirestoreError(err, OperationType.GET, 'summary/overview');
      }
    );

    return () => unsub();
  }, []);

  const handleSubmittedLocally = useCallback((pick: LocalPickRecord) => {
    setMyLocalPicks((prev) => {
      const next = [...prev.filter((p) => p.order !== pick.order), pick].sort(
        (a, b) => a.order - b.order
      );
      try {
        localStorage.setItem(LOCAL_PICKS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const handleCachePlace = useCallback(
    (key: string, data: ResolvedPlaceData) => {
      setPlaceCache((prev) => ({...prev, [key]: data}));
    },
    []
  );

  const handleApplyToPrimary = useCallback((target: MapTarget) => {
    setSelectedProvince(target.province);
    setSelectedPrimary(target.org);
    const formEl = document.getElementById('form-heading');
    formEl?.scrollIntoView({behavior: 'smooth', block: 'start'});
  }, []);

  return (
    <div className="min-h-screen bg-[#f6f6f3] dark:bg-[#121514] text-[#191c1a] dark:text-[#eceee9]">
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-stone-200 dark:border-stone-800 bg-white/90 dark:bg-[#1a1e1c]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            className="text-base sm:text-lg font-bold tracking-tight whitespace-nowrap shrink-0"
          >
            แบบสำรวจลงบรรจุ
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600 dark:text-stone-300">
            <a
              href="#form-heading"
              className="hover:text-[#1E5643] dark:hover:text-[#6CC4A5] transition-colors whitespace-nowrap shrink-0"
            >
              ส่งตัวเลือก
            </a>
            <a
              href="#summary-heading"
              className="hover:text-[#1E5643] dark:hover:text-[#6CC4A5] transition-colors whitespace-nowrap shrink-0"
            >
              สรุปภาพรวม
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              aria-label={dark ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
              className="min-h-[40px] min-w-[40px] rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 flex items-center justify-center transition-colors cursor-pointer"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      <main
        id="top"
        className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6"
      >
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
            แบบสำรวจลงบรรจุ
          </h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
            เลือกลำดับของคุณ จังหวัด และหน่วยงาน 1 แห่งที่อยากบรรจุ พร้อมที่สำรอง 2 แห่ง
            สามารถกดดูตำแหน่งแผนที่ของแต่ละหน่วยงานแบบป๊อปอัพได้ทันที
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5">
            <SurveyForm
              usedOrders={overview?.usedOrders || []}
              myLocalPicks={myLocalPicks}
              selectedOrder={selectedOrder}
              selectedProvince={selectedProvince}
              selectedPrimary={selectedPrimary}
              selectedBackup1={selectedBackup1}
              selectedBackup2={selectedBackup2}
              onOrderChange={setSelectedOrder}
              onProvinceChange={setSelectedProvince}
              onPrimaryChange={setSelectedPrimary}
              onBackup1Change={setSelectedBackup1}
              onBackup2Change={setSelectedBackup2}
              onOpenMap={setMapTarget}
              onSubmittedLocally={handleSubmittedLocally}
            />
          </div>

          <div className="lg:col-span-7">
            <SurveySummary
              overview={overview}
              loading={overviewLoading}
              loadError={overviewError}
              onOpenMap={setMapTarget}
            />
          </div>
        </div>
      </main>

      <MapPopupModal
        target={mapTarget}
        hasMapsApiKey={Boolean(MAPS_API_KEY)}
        placeCache={placeCache}
        onCachePlace={handleCachePlace}
        onSelectTarget={setMapTarget}
        onApplyToPrimary={handleApplyToPrimary}
        onClose={() => setMapTarget(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      {MAPS_API_KEY ? (
        <APIProvider
          apiKey={MAPS_API_KEY}
          language="th"
          region="TH"
          libraries={['places', 'marker']}
        >
          <SurveyWorkspace />
        </APIProvider>
      ) : (
        <SurveyWorkspace />
      )}
    </ErrorBoundary>
  );
}
