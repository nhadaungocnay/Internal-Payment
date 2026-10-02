import Link from 'next/link';

export default function RootNotFound() {
  return (
    <html lang="vi">
      <body className="bg-slate-50 text-slate-800 font-sans min-h-screen flex items-center justify-center p-6">
        <div className="bg-white p-8 md:p-12 rounded-2xl border border-slate-200 shadow-sm max-w-md w-full text-center">
          <div className="text-6xl font-extrabold text-blue-600 mb-4">404</div>
          <h1 className="text-xl font-bold text-slate-900 mb-2">Trang không tồn tại</h1>
          <p className="text-slate-500 text-sm mb-6">
            Đường dẫn bạn truy cập không tồn tại trong hệ thống.
          </p>
          <Link
            href="/vi"
            className="inline-flex items-center justify-center px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg text-sm transition-colors"
          >
            Về Trang chủ IPS
          </Link>
        </div>
      </body>
    </html>
  );
}
