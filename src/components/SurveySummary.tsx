import React, {useMemo, useState} from 'react';
import {MapPin} from 'lucide-react';
import {PROVINCES, TOTAL_SLOTS} from '../data/surveyData';
import type {SurveyOverviewData} from '../firebase';
import type {MapTarget} from './MapPopupModal';

interface SurveySummaryProps {
  overview: SurveyOverviewData | null;
  loading: boolean;
  loadError: string | null;
  onOpenMap: (target: MapTarget) => void;
}

export const SurveySummary: React.FC<SurveySummaryProps> = ({
  overview,
  loading,
  loadError,
  onOpenMap,
}) => {
  const [provinceFilter, setProvinceFilter] = useState<string>('ทั้งหมด');

  const submittedCount = overview?.usedOrders?.length || 0;
  const pct = Math.round((submittedCount / TOTAL_SLOTS) * 100);
  const missing = Math.max(0, TOTAL_SLOTS - submittedCount);

  const visibleProvinces = useMemo(() => {
    if (provinceFilter === 'ทั้งหมด') return PROVINCES;
    return PROVINCES.filter((p) => p.name === provinceFilter);
  }, [provinceFilter]);

  const primaryCounts = overview?.primaryCounts || {};
  const backupCounts = overview?.backupCounts || {};

  return (
    <section
      aria-labelledby="summary-heading"
      className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1a1e1c] p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="summary-heading" className="text-lg font-bold">
          สรุปภาพรวม
        </h2>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          กดปุ่ม <span className="font-semibold text-[#1E5643] dark:text-[#6CC4A5]">ดูแผนที่</span> เพื่อเปิดป๊อปอัพแผนที่ของแต่ละหน่วยงาน
        </p>
      </div>

      {/* Progress block */}
      <div className="space-y-2.5">
        <div className="flex items-baseline gap-2">
          <span className="font-num text-3xl font-bold tracking-tight">
            {submittedCount}
          </span>
          <span className="text-sm text-stone-500 dark:text-stone-400">
            จาก <span className="font-num">{TOTAL_SLOTS}</span> ลำดับที่ส่งแล้ว
          </span>
        </div>

        <div
          className="h-3.5 w-full rounded-full bg-[#f6f6f3] dark:bg-[#121514] border border-stone-200 dark:border-stone-800 overflow-hidden"
          role="img"
          aria-label={`สัดส่วนผู้ที่ส่งแล้ว ${pct}%`}
        >
          <div
            className="h-full rounded-full bg-[#1E5643] dark:bg-[#6CC4A5] transition-all duration-300"
            style={{width: `${pct}%`}}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold font-num">ส่งแล้ว {pct}%</span>
          <span aria-hidden="true" className="text-stone-400">
            ·
          </span>
          <span className="text-stone-500 dark:text-stone-400 font-num">
            ยังขาดอีก {missing} คน ({100 - pct}%)
          </span>
        </div>

        {loading && (
          <p className="text-xs text-stone-500 dark:text-stone-400">
            กำลังโหลดข้อมูลล่าสุด...
          </p>
        )}
        {loadError && (
          <p className="text-xs text-amber-800 dark:text-amber-300">
            {loadError}
          </p>
        )}
      </div>

      {/* Province Filter Buttons */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[#1E5643] dark:text-[#6CC4A5]">
            จำนวนที่ถูกเลือก แยกตามหน่วยงาน
          </h3>
        </div>
        <div
          className="flex flex-wrap gap-1.5"
          role="tablist"
          aria-label="กรองตามจังหวัด"
        >
          {['ทั้งหมด', ...PROVINCES.map((p) => p.name)].map((tab) => {
            const active = provinceFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setProvinceFilter(tab)}
                className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#1E5643] dark:bg-[#6CC4A5] text-white dark:text-[#0d1f18]'
                    : 'bg-[#f6f6f3] dark:bg-[#121514] text-stone-600 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800'
                }`}
              >
                {tab === 'ทั้งหมด' ? 'ทุกจังหวัด (31)' : tab}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tally Table */}
      <div className="overflow-x-auto -mx-2 px-2">
        <table
          className="w-full border-collapse text-sm"
          aria-label="จำนวนการเลือกแต่ละหน่วยงาน"
        >
          <thead>
            <tr className="border-b border-stone-200 dark:border-stone-800 text-xs text-stone-500 dark:text-stone-400">
              <th className="py-2 pr-2 text-left font-medium">หน่วยงาน</th>
              <th className="py-2 px-2 text-right font-medium whitespace-nowrap">
                ที่อยากบรรจุ
              </th>
              <th className="py-2 pl-2 text-right font-medium whitespace-nowrap">
                สำรอง
              </th>
            </tr>
          </thead>
          <tbody>
            {visibleProvinces.map((prov) => (
              <React.Fragment key={prov.name}>
                <tr>
                  <td
                    colSpan={3}
                    className="pt-4 pb-1.5 text-sm font-bold text-[#1E5643] dark:text-[#6CC4A5] border-b border-stone-200 dark:border-stone-800"
                  >
                    จังหวัด{prov.name}
                  </td>
                </tr>
                {prov.orgs.map((org) => {
                  const pCount = primaryCounts[org] || 0;
                  const bCount = backupCounts[org] || 0;
                  return (
                    <tr
                      key={org}
                      className="border-b border-stone-100 dark:border-stone-800/70 hover:bg-stone-50 dark:hover:bg-stone-800/30 transition-colors"
                    >
                      <td className="py-2 pr-2 align-middle">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onOpenMap({org, province: prov.name})
                            }
                            className="text-left font-medium text-stone-800 dark:text-stone-200 hover:text-[#1E5643] dark:hover:text-[#6CC4A5] transition-colors cursor-pointer py-1"
                          >
                            {org}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onOpenMap({org, province: prov.name})
                            }
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#1E5643] hover:bg-[#174636] dark:bg-[#6CC4A5] dark:hover:bg-[#5ab595] text-white dark:text-[#0d1f18] text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                          >
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span>ดูแผนที่</span>
                          </button>
                        </div>
                      </td>
                      <td className="py-2 px-2 text-right align-middle font-num font-semibold whitespace-nowrap">
                        {pCount}
                      </td>
                      <td className="py-2 pl-2 text-right align-middle font-num font-semibold whitespace-nowrap">
                        {bCount}
                      </td>
                    </tr>
                  );
                })}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
