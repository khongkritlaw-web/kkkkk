import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  AdvancedMarker,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiIsLoaded,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Layers,
  Loader2,
  MapPin,
  X,
} from 'lucide-react';
import {
  buildGoogleMapsSearchUrl,
  parseOrgInfo,
  PROVINCES,
} from '../data/surveyData';

export interface MapTarget {
  org: string;
  province: string;
}

export interface LatLngBoundsLiteral {
  north: number;
  south: number;
  east: number;
  west: number;
}

export interface ResolvedPlaceData {
  displayName?: string;
  formattedAddress?: string;
  location?: {lat: number; lng: number};
  viewport?: LatLngBoundsLiteral;
  googleMapsURI?: string;
}

interface MapPopupModalProps {
  target: MapTarget | null;
  hasMapsApiKey: boolean;
  placeCache: Record<string, ResolvedPlaceData>;
  onCachePlace: (key: string, data: ResolvedPlaceData) => void;
  onSelectTarget: (next: MapTarget) => void;
  onApplyToPrimary: (target: MapTarget) => void;
  onClose: () => void;
}

const DEFAULT_SOUTH_THAILAND_CENTER = {lat: 7.0086, lng: 100.4747};

function isQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as {status?: number | string})?.status;
  return (
    status === 429 ||
    status === 'RESOURCE_EXHAUSTED' ||
    status === 'OVER_QUERY_LIMIT' ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('429')
  );
}

const InteractiveMapStage: React.FC<{
  target: MapTarget;
  resolved: ResolvedPlaceData | null;
  isSearching: boolean;
  searchError: string | null;
  mapTypeId: 'roadmap' | 'hybrid';
}> = ({target, resolved, isSearching, searchError, mapTypeId}) => {
  const map = useMap();
  const isLoaded = useApiIsLoaded();
  const status = useApiLoadingStatus();
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);

  const info = useMemo(
    () => parseOrgInfo(target.org, target.province),
    [target.org, target.province]
  );

  useEffect(() => {
    setInfoOpen(true);
  }, [target.org, target.province]);

  useEffect(() => {
    if (!map || !resolved?.location) return;
    if (resolved.viewport) {
      map.fitBounds(resolved.viewport);
      const listener = map.addListener('idle', () => {
        listener.remove();
        const z = map.getZoom();
        if (z !== undefined && z > 16) {
          map.setZoom(15);
        }
      });
      return () => listener.remove();
    }
    map.panTo(resolved.location);
    map.setZoom(15);
  }, [map, resolved]);

  const authFailed =
    status === APILoadingStatus.AUTH_FAILURE ||
    status === APILoadingStatus.FAILED;

  if (authFailed) {
    return (
      <div className="h-[300px] sm:h-[340px] w-full flex flex-col items-center justify-center gap-2 bg-stone-100 dark:bg-stone-900 text-center px-6">
        <MapPin className="w-8 h-8 text-stone-400" />
        <p className="text-sm font-medium text-stone-700 dark:text-stone-300">
          ไม่สามารถโหลดแผนที่แบบโต้ตอบได้ในขณะนี้
        </p>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          กรุณากดปุ่ม &ldquo;เปิดใน Google Maps&rdquo; ด้านล่างเพื่อดูตำแหน่งและนำทาง
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-[300px] sm:h-[340px] w-full bg-stone-100 dark:bg-stone-900">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={DEFAULT_SOUTH_THAILAND_CENTER}
        defaultZoom={8}
        mapTypeId={mapTypeId}
        gestureHandling="greedy"
        streetViewControl={false}
        mapTypeControl={false}
        fullscreenControl={false}
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        style={{width: '100%', height: '100%'}}
      >
        {resolved?.location && (
          <>
            <AdvancedMarker
              ref={markerRef}
              position={resolved.location}
              title={info.fullName}
              onClick={() => setInfoOpen(true)}
            >
              <Pin
                background="#1E5643"
                borderColor="#123a2c"
                glyphColor="#ffffff"
              />
            </AdvancedMarker>
            {infoOpen && marker && (
              <InfoWindow
                anchor={marker}
                maxWidth={240}
                onCloseClick={() => setInfoOpen(false)}
              >
                <div className="text-stone-900 pr-1">
                  <p className="font-semibold text-xs leading-snug">
                    {resolved.displayName || info.fullName}
                  </p>
                  {resolved.formattedAddress && (
                    <p className="text-[11px] text-stone-600 mt-1 leading-snug">
                      {resolved.formattedAddress}
                    </p>
                  )}
                </div>
              </InfoWindow>
            )}
          </>
        )}
      </GoogleMap>

      {(!isLoaded || isSearching) && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-white/60 dark:bg-black/50 backdrop-blur-[1px]">
          <div className="flex items-center gap-2 rounded-xl bg-white dark:bg-stone-900 border border-stone-200 dark:border-stone-700 px-3.5 py-2 shadow-sm text-xs font-medium text-stone-700 dark:text-stone-200">
            <Loader2 className="w-4 h-4 animate-spin text-[#1E5643] dark:text-[#6CC4A5]" />
            <span>กำลังปักหมุดตำแหน่งหน่วยงาน...</span>
          </div>
        </div>
      )}

      {!isSearching && searchError && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 rounded-xl bg-white/95 dark:bg-stone-900/95 border border-stone-200 dark:border-stone-700 px-3 py-2 text-xs text-stone-700 dark:text-stone-300 shadow-sm">
          {searchError}
        </div>
      )}
    </div>
  );
};

const MapPopupWithPlaces: React.FC<{
  target: MapTarget;
  placeCache: Record<string, ResolvedPlaceData>;
  onCachePlace: (key: string, data: ResolvedPlaceData) => void;
  mapTypeId: 'roadmap' | 'hybrid';
}> = ({target, placeCache, onCachePlace, mapTypeId}) => {
  const placesLib = useMapsLibrary('places');
  const cacheKey = `${target.province}::${target.org}`;
  const cached = placeCache[cacheKey] || null;
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    if (cached || !placesLib) return;
    let cancelled = false;

    const runLookup = async () => {
      setIsSearching(true);
      setSearchError(null);
      const info = parseOrgInfo(target.org, target.province);
      const queries = [
        `${info.fullName} ${info.amphoe} จังหวัด${target.province} ประเทศไทย`,
        `${target.org} จังหวัด${target.province} ประเทศไทย`,
        `${info.amphoe} จังหวัด${target.province} ประเทศไทย`,
      ];

      try {
        for (const q of queries) {
          const {places} = await placesLib.Place.searchByText({
            textQuery: q,
            fields: [
              'id',
              'displayName',
              'formattedAddress',
              'location',
              'viewport',
              'googleMapsURI',
            ],
            language: 'th',
            region: 'TH',
            maxResultCount: 1,
          });
          if (cancelled) return;
          const hit = places?.[0];
          if (hit?.location) {
            const loc = hit.location.toJSON();
            const vp = hit.viewport ? hit.viewport.toJSON() : undefined;
            onCachePlace(cacheKey, {
              displayName: hit.displayName || undefined,
              formattedAddress: hit.formattedAddress || undefined,
              location: loc,
              viewport: vp,
              googleMapsURI: hit.googleMapsURI || undefined,
            });
            setIsSearching(false);
            return;
          }
        }
        if (!cancelled) {
          setSearchError(
            'ไม่พบพิกัดที่แน่ชัดในแผนที่ กรุณากดปุ่ม "เปิดใน Google Maps" เพื่อค้นหาโดยตรง'
          );
        }
      } catch (err) {
        if (cancelled) return;
        if (isQuotaError(err)) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        setSearchError(
          'ไม่สามารถดึงพิกัดได้ชั่วคราว กรุณากด "เปิดใน Google Maps" ด้านล่าง'
        );
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    };

    runLookup();
    return () => {
      cancelled = true;
    };
  }, [cacheKey, cached, placesLib, target.org, target.province, onCachePlace]);

  return (
    <InteractiveMapStage
      target={target}
      resolved={cached}
      isSearching={isSearching}
      searchError={searchError}
      mapTypeId={mapTypeId}
    />
  );
};

export const MapPopupModal: React.FC<MapPopupModalProps> = ({
  target,
  hasMapsApiKey,
  placeCache,
  onCachePlace,
  onSelectTarget,
  onApplyToPrimary,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'hybrid'>('roadmap');

  useEffect(() => {
    setCopied(false);
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [target, onClose]);

  const provinceOrgs = useMemo(() => {
    if (!target) return [];
    return PROVINCES.find((p) => p.name === target.province)?.orgs || [];
  }, [target]);

  const currentIdx = target ? provinceOrgs.indexOf(target.org) : -1;

  const handlePrev = useCallback(() => {
    if (!target || provinceOrgs.length <= 1 || currentIdx < 0) return;
    const prevIdx = (currentIdx - 1 + provinceOrgs.length) % provinceOrgs.length;
    onSelectTarget({org: provinceOrgs[prevIdx], province: target.province});
  }, [target, provinceOrgs, currentIdx, onSelectTarget]);

  const handleNext = useCallback(() => {
    if (!target || provinceOrgs.length <= 1 || currentIdx < 0) return;
    const nextIdx = (currentIdx + 1) % provinceOrgs.length;
    onSelectTarget({org: provinceOrgs[nextIdx], province: target.province});
  }, [target, provinceOrgs, currentIdx, onSelectTarget]);

  if (!target) return null;

  const info = parseOrgInfo(target.org, target.province);
  const cacheKey = `${target.province}::${target.org}`;
  const cachedPlace = placeCache[cacheKey];
  const externalMapUrl =
    cachedPlace?.googleMapsURI ||
    buildGoogleMapsSearchUrl(target.org, target.province);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(info.fullName);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-popup-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-xl bg-white dark:bg-[#1a1e1c] text-[#191c1a] dark:text-[#eceee9] rounded-t-3xl sm:rounded-2xl shadow-2xl border border-stone-200 dark:border-stone-800 overflow-hidden max-h-[92vh] flex flex-col">
        {/* Top Accent Header */}
        <div className="bg-[#1E5643] dark:bg-[#173f32] text-white px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-emerald-100/90 font-medium">
              {info.prefix} · จ.{target.province}
            </p>
            <h2
              id="map-popup-title"
              className="text-base sm:text-lg font-bold leading-snug truncate"
            >
              {info.fullName}
            </h2>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            {hasMapsApiKey && (
              <button
                type="button"
                onClick={() =>
                  setMapTypeId((prev) =>
                    prev === 'roadmap' ? 'hybrid' : 'roadmap'
                  )
                }
                className="min-h-[44px] px-3 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                title="สลับมุมมองแผนที่"
              >
                <Layers className="w-4 h-4" />
                <span>{mapTypeId === 'roadmap' ? 'ดาวเทียม' : 'แผนที่'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดหน้าต่างแผนที่"
              className="min-h-[44px] min-w-[44px] rounded-xl hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Map Canvas */}
        <div className="relative border-b border-stone-200 dark:border-stone-800">
          {hasMapsApiKey ? (
            <MapPopupWithPlaces
              target={target}
              placeCache={placeCache}
              onCachePlace={onCachePlace}
              mapTypeId={mapTypeId}
            />
          ) : (
            <div className="h-[240px] w-full flex flex-col items-center justify-center gap-2 bg-stone-100 dark:bg-stone-900 px-6 text-center">
              <MapPin className="w-8 h-8 text-[#1E5643] dark:text-[#6CC4A5]" />
              <p className="text-sm font-medium">
                {info.fullName}
              </p>
              <p className="text-xs text-stone-500 dark:text-stone-400">
                กดปุ่ม &ldquo;เปิดใน Google Maps&rdquo; ด้านล่างเพื่อดูตำแหน่งและเส้นทางบนแผนที่
              </p>
            </div>
          )}
        </div>

        {/* Details & Actions */}
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
          <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-sm">
            <dt className="text-stone-500 dark:text-stone-400">จังหวัด</dt>
            <dd className="font-medium">{target.province}</dd>
            <dt className="text-stone-500 dark:text-stone-400">อำเภอ</dt>
            <dd className="font-medium">{info.amphoe}</dd>
            <dt className="text-stone-500 dark:text-stone-400">ประเภท</dt>
            <dd className="font-medium">{info.kind}</dd>
            {cachedPlace?.formattedAddress && (
              <>
                <dt className="text-stone-500 dark:text-stone-400">ที่ตั้ง</dt>
                <dd className="text-stone-700 dark:text-stone-300 text-xs leading-relaxed">
                  {cachedPlace.formattedAddress}
                </dd>
              </>
            )}
          </dl>

          {/* Province org switcher */}
          {provinceOrgs.length > 1 && (
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-stone-100 dark:border-stone-800">
              <button
                type="button"
                onClick={handlePrev}
                className="min-h-[44px] px-3 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>หน่วยงานก่อนหน้า</span>
              </button>
              <span className="text-xs text-stone-500 dark:text-stone-400 font-num">
                {currentIdx + 1} / {provinceOrgs.length} ใน จ.{target.province}
              </span>
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[44px] px-3 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>หน่วยงานถัดไป</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Bottom Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            <a
              href={externalMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 rounded-xl bg-[#1E5643] hover:bg-[#174636] dark:bg-[#6CC4A5] dark:hover:bg-[#5ab595] text-white dark:text-[#0d1f18] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              <span>เปิดใน Google Maps</span>
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="min-h-[44px] px-4 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800/70 hover:bg-stone-100 dark:hover:bg-stone-800 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#1E5643] dark:text-[#6CC4A5]" />
                  <span>คัดลอกแล้ว</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>คัดลอกชื่อ</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                onApplyToPrimary(target);
                onClose();
              }}
              className="min-h-[44px] px-4 rounded-xl border border-[#1E5643]/30 dark:border-[#6CC4A5]/40 text-[#1E5643] dark:text-[#6CC4A5] hover:bg-[#1E5643]/5 dark:hover:bg-[#6CC4A5]/10 font-semibold text-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <MapPin className="w-4 h-4 shrink-0" />
              <span>เลือกในแบบฟอร์ม</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
