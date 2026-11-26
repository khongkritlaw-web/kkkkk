import React, {useMemo, useState} from 'react';
import {AlertCircle, CheckCircle2, MapPin} from 'lucide-react';
import {ORDERS, PROVINCES} from '../data/surveyData';
import {
  OrderAlreadyTakenError,
  submitSurveyPick,
  type LocalPickRecord,
} from '../firebase';
import type {MapTarget} from './MapPopupModal';

interface SurveyFormProps {
  usedOrders: number[];
  myLocalPicks: LocalPickRecord[];
  selectedOrder: string;
  selectedProvince: string;
  selectedPrimary: string;
  selectedBackup1: string;
  selectedBackup2: string;
  onOrderChange: (val: string) => void;
  onProvinceChange: (val: string) => void;
  onPrimaryChange: (val: string) => void;
  onBackup1Change: (val: string) => void;
  onBackup2Change: (val: string) => void;
  onOpenMap: (target: MapTarget) => void;
  onSubmittedLocally: (pick: LocalPickRecord) => void;
}

export const SurveyForm: React.FC<SurveyFormProps> = ({
  usedOrders,
  myLocalPicks,
  selectedOrder,
  selectedProvince,
  selectedPrimary,
  selectedBackup1,
  selectedBackup2,
  onOrderChange,
  onProvinceChange,
  onPrimaryChange,
  onBackup1Change,
  onBackup2Change,
  onOpenMap,
  onSubmittedLocally,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    kind: 'ok' | 'err';
    text: string;
  } | null>(null);

  const usedSet = useMemo(() => new Set(usedOrders), [usedOrders]);
  const availableOrders = useMemo(
    () => ORDERS.filter((n) => !usedSet.has(n)),
    [usedSet]
  );

  const provinceGroup = useMemo(
    () => PROVINCES.find((p) => p.name === selectedProvince) || null,
    [selectedProvince]
  );

  const orgOptions = provinceGroup?.orgs || [];

  const isFormValid = Boolean(
    selectedOrder &&
      provinceGroup &&
      selectedPrimary &&
      selectedBackup1 &&
      selectedBackup2
  );

  const handleProvinceSelect = (nextProv: string) => {
    onProvinceChange(nextProv);
    onPrimaryChange('');
    onBackup1Change('');
    onBackup2Change('');
    setFeedback(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid || submitting) return;

    const payload: LocalPickRecord = {
      order: Number(selectedOrder),
      province: selectedProvince,
      primary: selectedPrimary,
      backup1: selectedBackup1,
      backup2: selectedBackup2,
    };

    setSubmitting(true);
    setFeedback(null);

    try {
      await submitSurveyPick(payload);
      onSubmittedLocally(payload);
      setFeedback({
        kind: 'ok',
        text: `ส่งตัวเลือกสำหรับลำดับ ${selectedOrder} เรียบร้อยแล้ว`,
      });
      onOrderChange('');
      onProvinceChange('');
      onPrimaryChange('');
      onBackup1Change('');
      onBackup2Change('');
    } catch (err) {
      if (err instanceof OrderAlreadyTakenError) {
        setFeedback({kind: 'err', text: err.message});
      } else {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('quota') || msg.includes('Quota')) {
          setFeedback({
            kind: 'err',
            text: 'ระบบบันทึกเต็มชั่วคราว กรุณาแจ้งผู้จัดทำ',
          });
        } else {
          setFeedback({
            kind: 'err',
            text: 'ส่งไม่สำเร็จ กรุณาลองอีกครั้ง',
          });
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const renderOrgSelect = (
    id: string,
    label: string,
    value: string,
    onChange: (v: string) => void
  ) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {provinceGroup && value && (
          <button
            type="button"
            onClick={() => onOpenMap({org: value, province: provinceGroup.name})}
            className="min-h-[32px] px-2.5 rounded-lg bg-[#1E5643]/10 dark:bg-[#6CC4A5]/15 text-[#1E5643] dark:text-[#6CC4A5] hover:bg-[#1E5643]/20 dark:hover:bg-[#6CC4A5]/25 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>ดูแผนที่</span>
          </button>
        )}
      </div>
      <select
        id={id}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setFeedback(null);
        }}
        disabled={!provinceGroup || submitting}
        required
        className="w-full min-h-[44px] rounded-xl border border-stone-300 dark:border-stone-700 bg-[#f6f6f3] dark:bg-[#121514] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5643] dark:focus:ring-[#6CC4A5] disabled:opacity-50"
      >
        <option value="">
          {provinceGroup ? 'เลือกหน่วยงาน' : 'เลือกจังหวัดก่อน'}
        </option>
        {orgOptions.map((org) => (
          <option key={org} value={org}>
            {org}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <section
      aria-labelledby="form-heading"
      className="rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1a1e1c] p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-1">
        <h2 id="form-heading" className="text-lg font-bold">
          ส่งตัวเลือกของคุณ
        </h2>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          เหลือลำดับที่ยังไม่ส่งอีก{' '}
          <span className="font-num font-semibold text-stone-700 dark:text-stone-200">
            {availableOrders.length}
          </span>{' '}
          ลำดับ
        </p>
      </div>

      {myLocalPicks.length > 0 && (
        <div className="rounded-xl border border-[#1E5643]/25 dark:border-[#6CC4A5]/30 bg-[#1E5643]/5 dark:bg-[#6CC4A5]/10 p-3.5 text-xs space-y-1.5">
          <p className="font-semibold text-[#1E5643] dark:text-[#6CC4A5]">
            รายการที่คุณส่งจากเครื่องนี้
          </p>
          {myLocalPicks.map((p) => (
            <div
              key={p.order}
              className="text-stone-700 dark:text-stone-300 leading-relaxed"
            >
              <span className="font-num font-semibold">ลำดับ {p.order}</span> ·{' '}
              จ.{p.province} · อยากบรรจุ: {p.primary} (สำรอง: {p.backup1},{' '}
              {p.backup2})
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4" autoComplete="off">
        <div className="space-y-1.5">
          <label htmlFor="order-select" className="block text-sm font-medium">
            ลำดับของคุณ
          </label>
          <select
            id="order-select"
            value={selectedOrder}
            onChange={(e) => {
              onOrderChange(e.target.value);
              setFeedback(null);
            }}
            disabled={submitting || availableOrders.length === 0}
            required
            className="w-full min-h-[44px] rounded-xl border border-stone-300 dark:border-stone-700 bg-[#f6f6f3] dark:bg-[#121514] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5643] dark:focus:ring-[#6CC4A5] disabled:opacity-50"
          >
            <option value="">
              {availableOrders.length === 0
                ? 'ส่งครบทุก 31 ลำดับแล้ว'
                : 'เลือกลำดับ'}
            </option>
            {availableOrders.map((n) => (
              <option key={n} value={String(n)}>
                ลำดับ {n}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="province-select"
            className="block text-sm font-medium"
          >
            จังหวัด
          </label>
          <select
            id="province-select"
            value={selectedProvince}
            onChange={(e) => handleProvinceSelect(e.target.value)}
            disabled={submitting}
            required
            className="w-full min-h-[44px] rounded-xl border border-stone-300 dark:border-stone-700 bg-[#f6f6f3] dark:bg-[#121514] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1E5643] dark:focus:ring-[#6CC4A5] disabled:opacity-50"
          >
            <option value="">เลือกจังหวัด</option>
            {PROVINCES.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name} ({p.orgs.length} แห่ง)
              </option>
            ))}
          </select>
        </div>

        {provinceGroup && (
          <div className="rounded-xl border border-stone-200 dark:border-stone-800 bg-[#f6f6f3] dark:bg-[#121514] p-3 space-y-2">
            <p className="text-xs font-medium text-stone-600 dark:text-stone-400">
              กดดูแผนที่หน่วยงานใน จ.{provinceGroup.name} แบบป๊อปอัพ
            </p>
            <div className="flex flex-wrap gap-1.5">
              {provinceGroup.orgs.map((org) => (
                <button
                  key={org}
                  type="button"
                  onClick={() =>
                    onOpenMap({org, province: provinceGroup.name})
                  }
                  className="min-h-[36px] px-2.5 py-1 rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#1a1e1c] hover:border-[#1E5643] dark:hover:border-[#6CC4A5] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer text-left"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#1E5643] dark:text-[#6CC4A5] shrink-0" />
                  <span>{org}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {renderOrgSelect(
          'primary-select',
          'หน่วยงานที่อยากบรรจุ (1 แห่ง)',
          selectedPrimary,
          onPrimaryChange
        )}

        {renderOrgSelect(
          'backup1-select',
          'ที่สำรองที่ 1',
          selectedBackup1,
          onBackup1Change
        )}

        {renderOrgSelect(
          'backup2-select',
          'ที่สำรองที่ 2',
          selectedBackup2,
          onBackup2Change
        )}

        <button
          type="submit"
          disabled={!isFormValid || submitting}
          className="w-full min-h-[48px] px-4 rounded-xl bg-[#1E5643] hover:bg-[#174636] dark:bg-[#6CC4A5] dark:hover:bg-[#5ab595] text-white dark:text-[#0d1f18] font-semibold text-sm transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        >
          {submitting ? 'กำลังบันทึกข้อมูล...' : 'ส่งตัวเลือก'}
        </button>

        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className={`flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-sm font-medium ${
              feedback.kind === 'ok'
                ? 'bg-[#1E5643]/10 dark:bg-[#6CC4A5]/15 text-[#1E5643] dark:text-[#6CC4A5]'
                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 border border-amber-200 dark:border-amber-800/60'
            }`}
          >
            {feedback.kind === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </form>

      <div className="pt-2 border-t border-stone-100 dark:border-stone-800 space-y-1.5 text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
        <p>
          กรอกได้เฉพาะลำดับ 28-33 และ 35-59 เท่านั้น ลำดับที่ส่งแล้วจะเลือกซ้ำไม่ได้
          หน่วยงานเดียวกันเลือกซ้ำได้
        </p>
        <p>
          ข้อมูลทุกอย่างเป็นความลับ ไม่มีการแสดงลำดับที่ของผู้ที่เลือก
          สามารถดูข้อมูลสรุปผลภาพรวมข้างล่างได้
        </p>
      </div>
    </section>
  );
};
