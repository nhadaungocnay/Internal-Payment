'use client';

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm max-w-md w-full text-center">
        <h1 className="text-xl font-bold text-slate-900 mb-2">Đã xảy ra lỗi</h1>
        <p className="text-slate-500 text-sm mb-6">
          Hệ thống gặp sự cố ngoài ý muốn. Vui lòng thử lại.
        </p>
        <button
          onClick={() => reset()}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm"
        >
          Thử lại
        </button>
      </div>
    </div>
  );
}
