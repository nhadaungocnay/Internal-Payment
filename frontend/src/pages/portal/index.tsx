import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useTheme } from '../../context/ThemeContext';

export default function PortalDashboard() {
  const { language } = useTheme();
  const router = useRouter();
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Gọi API lấy danh sách My Documents (Mock API call)
    setTimeout(() => {
      setDocuments([
        { id: 'REQ-001', type: 'Request', title: 'Mua sắm Macbook', amount: 45000000, status: 'Pending', createdAt: '2026-01-10T08:00:00Z' },
        { id: 'ADV-001', type: 'Advance', title: 'Công tác Hà Nội', amount: 10000000, status: 'Approved', createdAt: '2026-01-05T09:30:00Z' },
        { id: 'PAY-001', type: 'Payment', title: 'Thanh toán tiền điện', amount: 5000000, status: 'Draft', createdAt: '2026-01-15T14:20:00Z' },
        { id: 'REQ-999', type: 'Request', title: 'Đề nghị mới tạo', amount: 12000000, status: 'Draft', createdAt: new Date().toISOString() } // Thêm dòng mock này để thấy phiếu mới
      ]);
      setLoading(false);
    }, 500);
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const getStatusBadge = (status: string) => {
    switch(status.toLowerCase()) {
      case 'draft': return <Badge status="draft" label="DRAFT" />;
      case 'pending': return <Badge status="pending" label="PENDING" />;
      case 'approved': return <Badge status="approved" label="APPROVED" />;
      case 'rejected': return <Badge status="rejected" label="REJECTED" />;
      default: return <Badge status="draft" label={status} />;
    }
  };

  return (
    <>
      <Head>
        <title>{language === 'vi' ? 'Cổng thông tin cá nhân' : 'My Portal'}</title>
      </Head>

      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-text-main">
            {language === 'vi' ? 'Chứng từ của tôi' : 'My Documents'}
          </h1>
          <div className="relative group">
            <Button variant="solid">
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
              {language === 'vi' ? 'Tạo Phiếu Mới' : 'Create New'}
            </Button>
            
            {/* Dropdown Menu */}
            <div className="absolute right-0 mt-2 w-48 bg-surface border border-border rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-10">
              <div className="py-1">
                <Link href="/portal/create/request" className="block px-4 py-2 text-sm text-text-main hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  {language === 'vi' ? 'Đề nghị (Request)' : 'Create Request'}
                </Link>
                <Link href="/portal/create/advance" className="block px-4 py-2 text-sm text-text-main hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  {language === 'vi' ? 'Tạm ứng (Advance)' : 'Create Advance'}
                </Link>
                <Link href="/portal/create/payment" className="block px-4 py-2 text-sm text-text-main hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  {language === 'vi' ? 'Thanh toán (Payment)' : 'Create Payment'}
                </Link>
              </div>
            </div>
          </div>
        </div>

        <Card>
          <CardHeader>
            <h2 className="font-semibold text-text-main">
              {language === 'vi' ? 'Danh sách phiếu gần đây' : 'Recent Transactions'}
            </h2>
          </CardHeader>
          <CardBody>
            {loading ? (
              <div className="text-center py-8 text-text-muted">Loading...</div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border text-sm text-text-muted">
                    <th className="py-3 px-4 font-medium">{language === 'vi' ? 'Mã Phiếu' : 'ID'}</th>
                    <th className="py-3 px-4 font-medium">{language === 'vi' ? 'Loại Phiếu' : 'Type'}</th>
                    <th className="py-3 px-4 font-medium">{language === 'vi' ? 'Nội dung' : 'Title'}</th>
                    <th className="py-3 px-4 font-medium">{language === 'vi' ? 'Số tiền' : 'Amount'}</th>
                    <th className="py-3 px-4 font-medium">{language === 'vi' ? 'Trạng thái' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.map((doc) => (
                    <tr 
                      key={doc.id} 
                      onClick={() => router.push(`/portal/document/${doc.id}`)}
                      className="border-b border-border hover:bg-black/5 dark:hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 text-text-main font-medium hover:text-primary transition-colors">{doc.id}</td>
                      <td className="py-3 px-4">
                        <span className="text-xs font-semibold px-2 py-1 bg-background text-text-muted rounded-md border border-border">
                          {doc.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-text-main">{doc.title}</td>
                      <td className="py-3 px-4 text-text-main font-semibold">{formatCurrency(doc.amount)}</td>
                      <td className="py-3 px-4">{getStatusBadge(doc.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
