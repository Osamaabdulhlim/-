import { useEffect, useState } from 'react';
import {
  Compass,
  Download,
  Loader2,
  MapPin,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { QIBLA_CITIES } from '../data/quranMeta';
import { toArabicDigits } from '../lib/arabic';
import {
  calculateDistanceToKaabaKm,
  calculateQiblaBearing,
  getCardinalDirectionArabic,
} from '../lib/qibla';
import { PWAInstallButton } from './PWAInstallButton';

interface ToolsViewProps {
  cachedCount: number;
  downloading: boolean;
  downloadProgress: number;
  downloadMessage: string;
  onDownloadFullQuran: () => void;
  onClearOfflineCache: () => void;
}

export function ToolsView({
  cachedCount,
  downloading,
  downloadProgress,
  downloadMessage,
  onDownloadFullQuran,
  onClearOfflineCache,
}: ToolsViewProps) {
  const [coords, setCoords] = useState<{ lat: number; lng: number; label: string }>({
    lat: QIBLA_CITIES[0].lat,
    lng: QIBLA_CITIES[0].lng,
    label: QIBLA_CITIES[0].name,
  });
  const [locLoading, setLocLoading] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const [deviceHeading, setDeviceHeading] = useState<number | null>(null);
  const [manualHeading, setManualHeading] = useState(0);
  const [sensorActive, setSensorActive] = useState(false);
  const [sensorMessage, setSensorMessage] = useState<string | null>(null);

  const qiblaBearing = calculateQiblaBearing(coords.lat, coords.lng);
  const distanceKm = calculateDistanceToKaabaKm(coords.lat, coords.lng);
  const activeHeading = deviceHeading !== null ? deviceHeading : manualHeading;
  const arrowRotation = (qiblaBearing - activeHeading + 360) % 360;

  useEffect(() => {
    if (!sensorActive) return;

    const handleOrientation = (event: DeviceOrientationEvent) => {
      const webkitHeading = (
        event as DeviceOrientationEvent & { webkitCompassHeading?: number }
      ).webkitCompassHeading;
      if (typeof webkitHeading === 'number' && !Number.isNaN(webkitHeading)) {
        setDeviceHeading(webkitHeading);
      } else if (typeof event.alpha === 'number' && !Number.isNaN(event.alpha)) {
        setDeviceHeading((360 - event.alpha) % 360);
      }
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    return () => window.removeEventListener('deviceorientation', handleOrientation, true);
  }, [sensorActive]);

  const requestLocation = () => {
    if (!('geolocation' in navigator)) {
      setLocError('المتصفح لا يدعم تحديد الموقع، اختر مدينتك من القائمة.');
      return;
    }
    setLocLoading(true);
    setLocError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          label: 'موقعك الحالي',
        });
        setLocLoading(false);
      },
      () => {
        setLocError('تعذر الوصول للموقع الجغرافي، يمكنك اختيار مدينتك يدوياً أدناه.');
        setLocLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const enableCompassSensor = async () => {
    setSensorMessage(null);
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setSensorMessage('مستشعر البوصلة غير متوفر في هذا الجهاز، استخدم شريط الزاوية اليدوي.');
      return;
    }

    const DOE = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };

    if (typeof DOE.requestPermission === 'function') {
      try {
        const res = await DOE.requestPermission();
        if (res === 'granted') {
          setSensorActive(true);
          setSensorMessage('تم تفعيل البوصلة. ضع الهاتف بشكل أفقي.');
        } else {
          setSensorMessage('لم يتم منح إذن البوصلة، يمكنك استخدام التوجيه اليدوي.');
        }
      } catch {
        setSensorMessage('تعذر تفعيل المستشعر، استخدم شريط الزاوية اليدوي.');
      }
    } else {
      setSensorActive(true);
      setSensorMessage('تم تفعيل مستشعر الاتجاه. إن لم يتحرك المؤشر استخدم الضبط اليدوي.');
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-32 lg:pb-16 space-y-6">
      <header>
        <h1 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
          الأدوات والقبلة
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          اتجاه القبلة الدقيق وإدارة التخزين المحلي وتثبيت التطبيق.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Qibla Compass Card */}
        <section
          className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border)] p-6 space-y-6"
          style={{ boxShadow: 'var(--shadow-soft)' }}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[var(--text-primary)] inline-flex items-center gap-2">
                <Compass className="w-5 h-5 text-[var(--accent)]" />
                بوصلة القبلة
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 tabular-nums">
                {coords.label} · {toArabicDigits(Math.round(qiblaBearing))}° (
                {getCardinalDirectionArabic(qiblaBearing)}) · {toArabicDigits(distanceKm)}{' '}
                كم عن الكعبة
              </p>
            </div>
          </div>

          {/* Compass Dial */}
          <div className="flex justify-center py-2">
            <div className="relative w-64 h-64">
              <svg viewBox="0 0 260 260" className="w-full h-full">
                {/* Outer Ring */}
                <circle
                  cx="130"
                  cy="130"
                  r="118"
                  fill="var(--bg-canvas)"
                  stroke="var(--border-strong)"
                  strokeWidth="2"
                />
                <circle
                  cx="130"
                  cy="130"
                  r="102"
                  fill="none"
                  stroke="var(--border)"
                  strokeWidth="1"
                  strokeDasharray="3 5"
                />

                {/* Degree ticks rotated opposite device heading */}
                <g transform={`rotate(${-activeHeading} 130 130)`}>
                  <text
                    x="130"
                    y="32"
                    textAnchor="middle"
                    fill="var(--accent)"
                    fontSize="14"
                    fontWeight="700"
                  >
                    ش
                  </text>
                  <text
                    x="228"
                    y="135"
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="13"
                  >
                    ق
                  </text>
                  <text
                    x="130"
                    y="236"
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="13"
                  >
                    ج
                  </text>
                  <text
                    x="32"
                    y="135"
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="13"
                  >
                    غ
                  </text>
                </g>

                {/* Qibla Pointer Arrow */}
                <g
                  transform={`rotate(${arrowRotation} 130 130)`}
                  className="transition-transform duration-200 ease-out"
                >
                  <path
                    d="M130 28 L142 126 L130 112 L118 126 Z"
                    fill="var(--accent)"
                  />
                  <path d="M130 232 L138 140 L130 148 L122 140 Z" fill="var(--border-strong)" />
                  {/* Small Kaaba emblem on pointer tip */}
                  <rect
                    x="123"
                    y="16"
                    width="14"
                    height="14"
                    rx="2"
                    fill="#1b211e"
                    stroke="var(--gold)"
                    strokeWidth="2"
                  />
                </g>

                <circle cx="130" cy="130" r="8" fill="var(--gold)" />
              </svg>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={requestLocation}
              disabled={locLoading}
              className="flex-1 min-h-[44px] px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
            >
              {locLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <MapPin className="w-4 h-4" />
              )}
              <span>تحديد موقعي</span>
            </button>
            <button
              type="button"
              onClick={enableCompassSensor}
              className="min-h-[44px] px-4 rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] whitespace-nowrap"
            >
              {sensorActive ? 'البوصلة نشطة' : 'تفعيل المستشعر'}
            </button>
          </div>

          {locError && (
            <p className="text-xs text-[var(--gold)]">{locError}</p>
          )}
          {sensorMessage && (
            <p className="text-xs text-[var(--text-secondary)]">{sensorMessage}</p>
          )}

          {/* City & Manual Angle Fallback */}
          <div className="space-y-4 pt-4 border-t border-[var(--border)]">
            <label className="block">
              <span className="text-xs font-medium text-[var(--text-secondary)] block mb-1.5">
                أو اختر المدينة يدوياً
              </span>
              <select
                value={coords.label}
                onChange={(e) => {
                  const found = QIBLA_CITIES.find((c) => c.name === e.target.value);
                  if (found) setCoords({ lat: found.lat, lng: found.lng, label: found.name });
                }}
                className="w-full min-h-[44px] rounded-xl border border-[var(--border)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)]"
              >
                {coords.label === 'موقعك الحالي' && (
                  <option value="موقعك الحالي">موقعك الحالي (GPS)</option>
                )}
                {QIBLA_CITIES.map((city) => (
                  <option key={city.name} value={city.name}>
                    {city.name}
                  </option>
                ))}
              </select>
            </label>

            <div>
              <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] mb-1.5">
                <span>زاوية اتجاه الهاتف (بديل يدوي)</span>
                <span className="tabular-nums">
                  {toArabicDigits(Math.round(activeHeading))}°
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={359}
                value={Math.round(activeHeading)}
                onChange={(e) => {
                  setDeviceHeading(null);
                  setSensorActive(false);
                  setManualHeading(Number(e.target.value));
                }}
                className="w-full theme-range cursor-pointer"
              />
            </div>
          </div>
        </section>

        {/* Right column: Offline storage + PWA Install */}
        <div className="space-y-6">
          <section
            className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border)] p-6 space-y-4"
            style={{ boxShadow: 'var(--shadow-soft)' }}
          >
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              التخزين دون اتصال (IndexedDB)
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              احفظ المصحف الكامل (١١٤ سورة بالرسم العثماني) مع فهرس البحث العربي الذكي داخل جهازك للقراءة والبحث الفوري دون الحاجة إلى إنترنت.
            </p>

            <div className="rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border)] p-4 flex items-center justify-between">
              <span className="text-sm text-[var(--text-secondary)]">السور المحفوظة</span>
              <span className="text-lg font-bold text-[var(--accent)] tabular-nums">
                {toArabicDigits(cachedCount)} / {toArabicDigits(114)}
              </span>
            </div>

            {downloading ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[var(--text-primary)]">
                  <span>{downloadMessage}</span>
                  <span className="tabular-nums font-semibold">
                    {toArabicDigits(downloadProgress)}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[var(--bg-surface-muted)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--accent)] transition-all duration-300"
                    style={{ width: `${downloadProgress}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={onDownloadFullQuran}
                  className="flex-1 min-h-[44px] px-4 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {cachedCount === 114 ? 'إعادة تحديث المصحف' : 'تحميل المصحف الكامل'}
                  </span>
                </button>
                {cachedCount > 0 && (
                  <button
                    type="button"
                    onClick={onClearOfflineCache}
                    className="min-h-[44px] px-4 rounded-xl border border-[var(--border)] text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>مسح</span>
                  </button>
                )}
              </div>
            )}
          </section>

          <section
            className="rounded-3xl bg-[var(--bg-surface)] border border-[var(--border)] p-6 space-y-4"
            style={{ boxShadow: 'var(--shadow-soft)' }}
          >
            <h2 className="text-lg font-semibold text-[var(--text-primary)] inline-flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-[var(--gold)]" />
              تثبيت كتطبيق على جهازك
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              يعمل نور المصحف كتطبيق ويب تقدمي (PWA) بدون خادم أو حسابات. أضفه إلى شاشتك الرئيسية لتجربة قراءة كاملة وسريعة دون اتصال.
            </p>
            <div>
              <PWAInstallButton />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
