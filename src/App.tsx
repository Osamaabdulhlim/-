import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  Compass,
  HeartHandshake,
  List,
  Search,
} from 'lucide-react';
import { AdhkarView } from './components/AdhkarView';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { AyahShareModal } from './components/AyahShareModal';
import { KhatmahView } from './components/KhatmahView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { QuranReader } from './components/QuranReader';
import { ReadingControlsSheet } from './components/ReadingControlsSheet';
import { SmartSearchModal } from './components/SmartSearchModal';
import { SurahIndexView } from './components/SurahIndexView';
import { TafsirSheet } from './components/TafsirSheet';
import { ToolsView } from './components/ToolsView';
import {
  downloadFullQuran,
  fetchSurahList,
  fetchSurahUthmani,
  getAyahAudioUrl,
} from './lib/alquranApi';
import {
  idbClearAllOfflineData,
  idbGetCachedSurahNumbers,
  loadBookmarks,
  loadKhatmah,
  loadLastRead,
  loadSettings,
  saveBookmarks,
  saveKhatmah,
  saveLastRead,
  saveSettings,
} from './lib/storage';
import type {
  AppTab,
  AyahData,
  BookmarkItem,
  KhatmahPlan,
  LastReadPosition,
  ReadingSettings,
  SurahDetail,
  SurahSummary,
} from './types/quran';

interface WakeLockSentinelLike {
  release: () => Promise<void>;
  addEventListener: (type: string, listener: () => void) => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof BookOpen }> = [
  { id: 'reader', label: 'المصحف', icon: BookOpen },
  { id: 'index', label: 'الفهرس', icon: List },
  { id: 'khatmah', label: 'الختمة', icon: CalendarCheck },
  { id: 'adhkar', label: 'الأذكار', icon: HeartHandshake },
  { id: 'tools', label: 'الأدوات', icon: Compass },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('reader');
  const [settings, setSettings] = useState<ReadingSettings>(() => loadSettings());
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() => loadBookmarks());
  const [lastRead, setLastRead] = useState<LastReadPosition | null>(() => loadLastRead());
  const [khatmah, setKhatmah] = useState<KhatmahPlan>(() => loadKhatmah());

  // Quran data state
  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [surahsLoading, setSurahsLoading] = useState(true);
  const [currentSurahNumber, setCurrentSurahNumber] = useState<number>(
    () => lastRead?.surahNumber ?? 1,
  );
  const [currentSurah, setCurrentSurah] = useState<SurahDetail | null>(null);
  const [surahLoading, setSurahLoading] = useState(true);
  const [surahError, setSurahError] = useState<string | null>(null);
  const [pendingScrollAyah, setPendingScrollAyah] = useState<number | null>(
    () => lastRead?.numberInSurah ?? null,
  );
  const [highlightedAyah, setHighlightedAyah] = useState<number | null>(null);

  // Offline IndexedDB cache state
  const [cachedSurahNumbers, setCachedSurahNumbers] = useState<Set<number>>(new Set());
  const [downloadingFull, setDownloadingFull] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadMessage, setDownloadMessage] = useState('');

  // Sheets & modals
  const [controlsOpen, setControlsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [tafsirAyah, setTafsirAyah] = useState<AyahData | null>(null);
  const [shareAyah, setShareAyah] = useState<AyahData | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Auto-scroll (requestAnimationFrame)
  const [autoScrolling, setAutoScrolling] = useState(false);
  const scrollRemainderRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  // Screen Wake Lock
  const wakeLockSupported =
    typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<WakeLockSentinelLike | null>(null);

  // HTML5 Audio playback state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioVisible, setAudioVisible] = useState(false);
  const [audioAyah, setAudioAyah] = useState<{
    surahNumber: number;
    surahName: string;
    ayah: AyahData;
  } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [audioTime, setAudioTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  // Keep refs for event listeners
  const currentSurahRef = useRef<SurahDetail | null>(null);
  const audioAyahRef = useRef(audioAyah);
  const settingsRef = useRef(settings);
  useEffect(() => {
    currentSurahRef.current = currentSurah;
  }, [currentSurah]);
  useEffect(() => {
    audioAyahRef.current = audioAyah;
  }, [audioAyah]);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 2600);
  }, []);

  // Apply theme to <html> and persist settings
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      const color =
        settings.theme === 'amoled'
          ? '#000000'
          : settings.theme === 'night'
            ? '#11161c'
            : settings.theme === 'sepia'
              ? '#f2e7d3'
              : '#125238';
      metaTheme.setAttribute('content', color);
    }
    saveSettings(settings);
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<ReadingSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  // Initial load of cached keys + surah list
  const refreshCachedSet = useCallback(async () => {
    const nums = await idbGetCachedSurahNumbers();
    setCachedSurahNumbers(new Set(nums));
  }, []);

  useEffect(() => {
    refreshCachedSet();
    fetchSurahList()
      .then((list) => setSurahs(list))
      .catch(() => {
        // Offline before initial sync — handled quietly
      })
      .finally(() => setSurahsLoading(false));
  }, [refreshCachedSet]);

  // Load current Surah
  const loadSurah = useCallback(
    async (num: number) => {
      setSurahLoading(true);
      setSurahError(null);
      try {
        const data = await fetchSurahUthmani(num);
        setCurrentSurah(data);
        refreshCachedSet();
      } catch (err) {
        setSurahError(
          err instanceof Error ? err.message : 'تعذر تحميل السورة، تحقق من الإنترنت.',
        );
      } finally {
        setSurahLoading(false);
      }
    },
    [refreshCachedSet],
  );

  useEffect(() => {
    loadSurah(currentSurahNumber);
  }, [currentSurahNumber, loadSurah]);

  // Scroll to target ayah after Surah finishes loading
  useEffect(() => {
    if (!currentSurah || surahLoading || pendingScrollAyah === null) return;
    const target = pendingScrollAyah;
    setHighlightedAyah(target);
    const timer = window.setTimeout(() => {
      const el = document.getElementById(`ayah-${currentSurah.number}-${target}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setPendingScrollAyah(null);
    }, 120);
    const clearHighlight = window.setTimeout(() => setHighlightedAyah(null), 3200);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(clearHighlight);
    };
  }, [currentSurah, surahLoading, pendingScrollAyah]);

  // Smooth requestAnimationFrame auto-scroll
  useEffect(() => {
    if (!autoScrolling || activeTab !== 'reader') {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      return;
    }

    let lastTs = performance.now();
    const step = (ts: number) => {
      const dt = Math.min(64, ts - lastTs);
      lastTs = ts;
      const pxPerSec = 14 + settingsRef.current.autoScrollSpeed * 11;
      scrollRemainderRef.current += (pxPerSec * dt) / 1000;
      const whole = Math.floor(scrollRemainderRef.current);
      if (whole >= 1) {
        window.scrollBy(0, whole);
        scrollRemainderRef.current -= whole;
      }
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) {
        setAutoScrolling(false);
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [autoScrolling, activeTab]);

  // Screen Wake Lock
  const releaseWakeLock = useCallback(async () => {
    if (wakeLockRef.current) {
      try {
        await wakeLockRef.current.release();
      } catch {
        // ignore
      }
      wakeLockRef.current = null;
    }
    setWakeLockActive(false);
  }, []);

  const requestWakeLock = useCallback(async () => {
    if (!wakeLockSupported) return;
    try {
      const nav = navigator as Navigator & {
        wakeLock: { request: (type: 'screen') => Promise<WakeLockSentinelLike> };
      };
      const sentinel = await nav.wakeLock.request('screen');
      wakeLockRef.current = sentinel;
      setWakeLockActive(true);
      sentinel.addEventListener('release', () => {
        setWakeLockActive(false);
        wakeLockRef.current = null;
      });
    } catch {
      setWakeLockActive(false);
    }
  }, [wakeLockSupported]);

  const toggleWakeLock = useCallback(async () => {
    if (wakeLockActive) {
      updateSettings({ wakeLockEnabled: false });
      await releaseWakeLock();
    } else {
      updateSettings({ wakeLockEnabled: true });
      await requestWakeLock();
    }
  }, [wakeLockActive, releaseWakeLock, requestWakeLock, updateSettings]);

  useEffect(() => {
    if (!settings.wakeLockEnabled) return;
    const onVisibility = () => {
      if (document.visibilityState === 'visible') requestWakeLock();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      releaseWakeLock();
    };
  }, [settings.wakeLockEnabled, requestWakeLock, releaseWakeLock]);

  // Initialize HTML5 Audio once
  const playSpecificAyah = useCallback(
    (surahNum: number, surahName: string, ayah: AyahData, reciterOverride?: string) => {
      const audio = audioRef.current;
      if (!audio) return;
      const reciter = reciterOverride ?? settingsRef.current.reciterId;
      const url = getAyahAudioUrl(ayah.number, reciter);

      setAudioVisible(true);
      setAudioAyah({ surahNumber: surahNum, surahName, ayah });
      setAudioError(null);
      setIsBuffering(true);
      setAudioTime(0);

      audio.src = url;
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          setIsPlaying(false);
          setIsBuffering(false);
          setAudioError('تعذر تشغيل التلاوة — تحقق من الاتصال بالإنترنت.');
        });

      const el = document.getElementById(`ayah-${surahNum}-${ayah.numberInSurah}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    },
    [],
  );

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audioRef.current = audio;

    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => setIsBuffering(true);
    const onCanPlay = () => setIsBuffering(false);
    const onTimeUpdate = () => setAudioTime(audio.currentTime || 0);
    const onLoadedMeta = () => setAudioDuration(audio.duration || 0);
    const onError = () => {
      setIsBuffering(false);
      setIsPlaying(false);
      setAudioError('تعذر تحميل ملف الصوت.');
    };
    const onEnded = () => {
      const active = audioAyahRef.current;
      const surah = currentSurahRef.current;
      if (!active || !surah || active.surahNumber !== surah.number) {
        setIsPlaying(false);
        return;
      }
      const nextAyah = surah.ayahs.find(
        (a) => a.numberInSurah === active.ayah.numberInSurah + 1,
      );
      if (nextAyah) {
        playSpecificAyah(surah.number, surah.name, nextAyah);
      } else {
        setIsPlaying(false);
      }
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMeta);
    audio.addEventListener('error', onError);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.pause();
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMeta);
      audio.removeEventListener('error', onError);
      audio.removeEventListener('ended', onEnded);
    };
  }, [playSpecificAyah]);

  const handlePlayAyah = useCallback(
    (ayah: AyahData) => {
      if (!currentSurah) return;
      const audio = audioRef.current;
      if (audioAyah?.ayah.number === ayah.number && audio) {
        if (isPlaying) audio.pause();
        else {
          audio.play().catch(() => {
            setAudioError('تعذر استئناف التلاوة.');
          });
        }
        return;
      }
      playSpecificAyah(currentSurah.number, currentSurah.name, ayah);
    },
    [currentSurah, audioAyah, isPlaying, playSpecificAyah],
  );

  const handleTogglePlayBar = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) audio.pause();
    else audio.play().catch(() => setAudioError('تعذر تشغيل التلاوة.'));
  };

  const handleStepAudioAyah = (delta: number) => {
    if (!audioAyah || !currentSurah || audioAyah.surahNumber !== currentSurah.number) {
      return;
    }
    const target = currentSurah.ayahs.find(
      (a) => a.numberInSurah === audioAyah.ayah.numberInSurah + delta,
    );
    if (target) playSpecificAyah(currentSurah.number, currentSurah.name, target);
  };

  const handleChangeReciter = (reciterId: string) => {
    updateSettings({ reciterId });
    if (audioAyah && isPlaying) {
      playSpecificAyah(
        audioAyah.surahNumber,
        audioAyah.surahName,
        audioAyah.ayah,
        reciterId,
      );
    }
  };

  const handleSeekAudio = (ratio: number) => {
    const audio = audioRef.current;
    if (!audio || !audioDuration) return;
    audio.currentTime = ratio * audioDuration;
  };

  const handleCloseAudio = () => {
    audioRef.current?.pause();
    setIsPlaying(false);
    setAudioVisible(false);
  };

  // Navigate to a specific Surah & optional Ayah
  const handleSelectSurah = (surahNumber: number, ayahNumber?: number) => {
    setAutoScrolling(false);
    setActiveTab('reader');
    if (surahNumber === currentSurahNumber && currentSurah) {
      if (ayahNumber) {
        setHighlightedAyah(ayahNumber);
        const el = document.getElementById(`ayah-${surahNumber}-${ayahNumber}`);
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        window.setTimeout(() => setHighlightedAyah(null), 3200);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }
    setPendingScrollAyah(ayahNumber ?? 1);
    setCurrentSurahNumber(surahNumber);
    window.scrollTo({ top: 0 });
  };

  const handleSelectAyahRead = useCallback(
    (ayah: AyahData) => {
      if (!currentSurah) return;
      const next: LastReadPosition = {
        surahNumber: currentSurah.number,
        surahName: currentSurah.name,
        numberInSurah: ayah.numberInSurah,
        page: ayah.page,
        juz: ayah.juz,
        updatedAt: Date.now(),
      };
      setLastRead(next);
      saveLastRead(next);
    },
    [currentSurah],
  );

  // Bookmarks
  const handleToggleBookmark = (ayah: AyahData) => {
    if (!currentSurah) return;
    const id = `${currentSurah.number}:${ayah.numberInSurah}`;
    const exists = bookmarks.some((b) => b.id === id);
    const next = exists
      ? bookmarks.filter((b) => b.id !== id)
      : [
          {
            id,
            surahNumber: currentSurah.number,
            surahName: currentSurah.name,
            numberInSurah: ayah.numberInSurah,
            globalNumber: ayah.number,
            textSnippet: ayah.text,
            createdAt: Date.now(),
          },
          ...bookmarks,
        ];
    setBookmarks(next);
    saveBookmarks(next);
    showToast(exists ? 'تمت إزالة العلامة المرجعية' : 'تم حفظ العلامة المرجعية');
  };

  const handleDeleteBookmark = (id: string) => {
    const next = bookmarks.filter((b) => b.id !== id);
    setBookmarks(next);
    saveBookmarks(next);
  };

  // Khatmah update
  const handleUpdateKhatmah = (next: KhatmahPlan) => {
    setKhatmah(next);
    saveKhatmah(next);
  };

  // Offline downloading
  const handleCacheSingleSurah = async (surahNumber: number) => {
    try {
      await fetchSurahUthmani(surahNumber);
      await refreshCachedSet();
      showToast('تم حفظ السورة للقراءة دون اتصال');
    } catch {
      showToast('تعذر تحميل السورة، تحقق من الاتصال');
    }
  };

  const handleDownloadFullQuran = async () => {
    if (downloadingFull) return;
    setDownloadingFull(true);
    setDownloadProgress(5);
    setDownloadMessage('جاري بدء التحميل...');
    try {
      const downloaded = await downloadFullQuran((pct, msg) => {
        setDownloadProgress(pct);
        setDownloadMessage(msg);
      });
      await refreshCachedSet();
      if (surahs.length === 0) {
        setSurahs(
          downloaded.map((s) => ({
            number: s.number,
            name: s.name,
            englishName: s.englishName,
            englishNameTranslation: s.englishNameTranslation,
            revelationType: s.revelationType,
            numberOfAyahs: s.numberOfAyahs,
          })),
        );
      }
      showToast('تم حفظ المصحف الكامل للعمل دون اتصال');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'تعذر تحميل المصحف الكامل');
    } finally {
      setDownloadingFull(false);
    }
  };

  const handleClearOfflineCache = async () => {
    await idbClearAllOfflineData();
    setCachedSurahNumbers(new Set());
    showToast('تم مسح البيانات المحفوظة محلياً');
  };

  // Software dimming opacity (0 when brightness = 100%, up to 0.65 at 35%)
  const dimOpacity = Math.max(0, Math.min(0.65, (100 - settings.brightness) / 100));

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col">
      {/* Desktop & Mobile Top Navigation Bar (Strict 3-zone contract) */}
      <header className="sticky top-0 z-30 h-[52px] lg:h-[60px] bg-[var(--bg-overlay)] backdrop-blur-md border-b border-[var(--border)] pt-safe">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('reader')}
            className="text-lg sm:text-xl font-bold text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer hover:text-[var(--accent)] transition-colors"
          >
            نور المصحف
          </button>

          {/* Zone 2: 5 clean single-line navigation links (Desktop) */}
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden lg:flex items-center gap-7 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 border-b-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'border-[var(--accent)] text-[var(--accent)] font-semibold'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (Smart Search) */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="البحث في القرآن الكريم"
            className="min-h-[40px] px-3.5 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-xs sm:text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap shrink-0 hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
          >
            <Search className="w-4 h-4 shrink-0" />
            <span>بحث</span>
          </button>
        </div>
      </header>

      <OfflineIndicator />

      {/* Main Content Workspace */}
      <main className="flex-1 w-full">
        {activeTab === 'reader' && (
          <QuranReader
            surah={currentSurah}
            loading={surahLoading}
            error={surahError}
            onRetry={() => loadSurah(currentSurahNumber)}
            settings={settings}
            onUpdateSettings={updateSettings}
            onOpenControls={() => setControlsOpen(true)}
            playingAyahGlobal={audioAyah?.ayah.number ?? null}
            isPlaying={isPlaying}
            onPlayAyah={handlePlayAyah}
            onOpenTafsir={(ayah) => setTafsirAyah(ayah)}
            onShareAyah={(ayah) => setShareAyah(ayah)}
            bookmarks={bookmarks}
            onToggleBookmark={handleToggleBookmark}
            onNavigateSurah={(num) => handleSelectSurah(num, 1)}
            onSelectAyahRead={handleSelectAyahRead}
            highlightedAyahNumber={highlightedAyah}
            autoScrolling={autoScrolling}
            onToggleAutoScroll={() => setAutoScrolling((v) => !v)}
          />
        )}

        {activeTab === 'index' && (
          <SurahIndexView
            surahs={surahs}
            loading={surahsLoading}
            cachedSurahNumbers={cachedSurahNumbers}
            lastRead={lastRead}
            bookmarks={bookmarks}
            onSelectSurah={handleSelectSurah}
            onDeleteBookmark={handleDeleteBookmark}
            onCacheSingleSurah={handleCacheSingleSurah}
            onDownloadFullQuran={handleDownloadFullQuran}
            downloadingFull={downloadingFull}
            downloadProgress={downloadProgress}
            downloadMessage={downloadMessage}
          />
        )}

        {activeTab === 'khatmah' && (
          <KhatmahView plan={khatmah} onUpdatePlan={handleUpdateKhatmah} />
        )}

        {activeTab === 'adhkar' && <AdhkarView />}

        {activeTab === 'tools' && (
          <ToolsView
            cachedCount={cachedSurahNumbers.size}
            downloading={downloadingFull}
            downloadProgress={downloadProgress}
            downloadMessage={downloadMessage}
            onDownloadFullQuran={handleDownloadFullQuran}
            onClearOfflineCache={handleClearOfflineCache}
          />
        )}
      </main>

      {/* Synced Audio Player Bar */}
      <AudioPlayerBar
        visible={audioVisible && audioAyah !== null}
        surahName={audioAyah?.surahName ?? ''}
        ayahNumberInSurah={audioAyah?.ayah.numberInSurah ?? 1}
        isPlaying={isPlaying}
        isBuffering={isBuffering}
        currentTime={audioTime}
        duration={audioDuration}
        reciterId={settings.reciterId}
        error={audioError}
        onTogglePlay={handleTogglePlayBar}
        onPrevAyah={() => handleStepAudioAyah(-1)}
        onNextAyah={() => handleStepAudioAyah(1)}
        onChangeReciter={handleChangeReciter}
        onSeek={handleSeekAudio}
        onClose={handleCloseAudio}
      />

      {/* Mobile Fixed Bottom Thumb Navigation Bar (60px height, <=15% total sticky cap) */}
      <nav
        aria-label="شريط التنقل السفلي"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-[60px] bg-[var(--bg-overlay)] backdrop-blur-md border-t border-[var(--border)] pb-safe"
      >
        <div className="grid grid-cols-5 h-full items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-full min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.3 : 1.8} />
                <span className="text-[10px] font-medium whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Sheets */}
      <ReadingControlsSheet
        open={controlsOpen}
        onClose={() => setControlsOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        autoScrolling={autoScrolling}
        onToggleAutoScroll={() => setAutoScrolling((v) => !v)}
        wakeLockSupported={wakeLockSupported}
        wakeLockActive={wakeLockActive}
        onToggleWakeLock={toggleWakeLock}
        currentSurahNumber={currentSurahNumber}
        currentSurahName={currentSurah?.name ?? ''}
        cachedCount={cachedSurahNumbers.size}
        isCurrentSurahCached={cachedSurahNumbers.has(currentSurahNumber)}
        downloading={downloadingFull}
        downloadProgress={downloadProgress}
        downloadMessage={downloadMessage}
        onDownloadFullQuran={handleDownloadFullQuran}
        onClearOfflineCache={handleClearOfflineCache}
      />

      <TafsirSheet
        open={tafsirAyah !== null}
        onClose={() => setTafsirAyah(null)}
        surah={currentSurah}
        ayah={tafsirAyah}
        edition={settings.tafsirEdition}
        onChangeEdition={(edition) => updateSettings({ tafsirEdition: edition })}
        onSelectAyah={(ayah) => setTafsirAyah(ayah)}
      />

      <SmartSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        cachedSurahCount={cachedSurahNumbers.size}
        onSelectResult={(s, a) => handleSelectSurah(s, a)}
        onRequestFullDownload={handleDownloadFullQuran}
      />

      <AyahShareModal
        open={shareAyah !== null}
        onClose={() => setShareAyah(null)}
        surah={currentSurah}
        ayah={shareAyah}
      />

      {/* Non-intrusive Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-[76px] lg:bottom-6 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-[var(--text-primary)] text-[var(--bg-canvas)] px-4 py-2.5 text-xs font-medium shadow-lg whitespace-nowrap animate-fade-in"
        >
          {toast}
        </div>
      )}

      {/* Software Dimming Overlay */}
      {dimOpacity > 0 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[100] bg-black pointer-events-none transition-opacity duration-150"
          style={{ opacity: dimOpacity }}
        />
      )}
    </div>
  );
}
