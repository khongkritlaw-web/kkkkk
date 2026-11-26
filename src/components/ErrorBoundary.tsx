import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  State
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false, message: ''};
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิด',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#f6f6f3] dark:bg-[#121514] text-[#191c1a] dark:text-[#eceee9]">
          <div className="max-w-md w-full rounded-2xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#1a1e1c] p-6 space-y-4">
            <h2 className="text-lg font-bold">ไม่สามารถแสดงหน้านี้ได้ชั่วคราว</h2>
            <p className="text-sm text-stone-600 dark:text-stone-400">
              ระบบพบข้อผิดพลาดในการเชื่อมต่อหรือสิทธิ์การใช้งาน กรุณารีเฟรชหน้าใหม่อีกครั้ง
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] rounded-xl bg-[#1E5643] dark:bg-[#6CC4A5] text-white dark:text-[#0d1f18] font-semibold text-sm cursor-pointer"
            >
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
