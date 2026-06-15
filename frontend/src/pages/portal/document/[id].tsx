import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Card, CardHeader, CardBody } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { useTheme } from '../../../context/ThemeContext';

export default function DocumentDetail() {
  const { language } = useTheme();
  const router = useRouter();
  const { id } = router.query;
  const [loading, setLoading] = useState(true);
  const [doc, setDoc] = useState<any>(null);

  useEffect(() => {
    if (!id) return;
    
    // Giả lập gọi API lấy chi tiết phiếu dựa theo ID
    setTimeout(() => {
      setDoc({
        id: id,
        type: String(id).startsWith('REQ') ? 'Request' : String(id).startsWith('ADV') ? 'Advance' : 'Payment',
        title: 'Nội dung chi tiết của ' + id,
        amount: 45000000,
        status: 'Pending',
        department: 'IT',
        budgetId: 'BUDGET-Q1',
        createdAt: '2026-06-15T08:00:00Z',
        reason: 'Cần mua thêm tài nguyên để triển khai Phase 7. Mọi thông tin đã được đính kèm trong báo giá.',
        lineItems: [
          { id: 1, description: 'Macbook Pro M3 Max', quantity: 1, unitPrice: 85000000, amount: 85000000 },
          { id: 2, description: 'Màn hình Dell UltraSharp 27', quantity: 2, unitPrice: 12500000, amount: 25000000 },
          { id: 3, description: 'Bàn phím cơ Keychron', quantity: 1, unitPrice: 2500000, amount: 2500000 }
        ]
      });
      setLoading(false);
    }, 500);
  }, [id]);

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

  if (loading || !doc) {
    return <div className="p-8 text-center text-text-muted">Loading details...</div>;
  }

  return (
    <>
      <Head>
        <title>{language === 'vi' ? 'Chi tiết phiếu' : 'Document Detail'} - {id}</title>
      </Head>

      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => router.back()}>
            <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18"/></svg>
            {language === 'vi' ? 'Quay lại' : 'Back'}
          </Button>
          <h1 className="text-2xl font-bold text-text-main">
            {language === 'vi' ? 'Chi Tiết Phiếu: ' : 'Document Details: '} {id}
          </h1>
        </div>

        <Card>
          <CardHeader className="flex justify-between items-center border-b border-border pb-4">
            <div>
              <h2 className="text-xl font-semibold text-text-main">{doc.title}</h2>
              <div className="flex gap-3 text-sm text-text-muted mt-2">
                <span>{doc.type}</span> • 
                <span>{new Date(doc.createdAt).toLocaleString('vi-VN')}</span>
              </div>
            </div>
            <div className="text-right">
              {getStatusBadge(doc.status)}
            </div>
          </CardHeader>
          <CardBody className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div>
                <p className="text-sm text-text-muted mb-1">{language === 'vi' ? 'Số tiền' : 'Amount'}</p>
                <p className="text-xl font-bold text-primary">{formatCurrency(doc.amount)}</p>
              </div>
              <div>
                <p className="text-sm text-text-muted mb-1">{language === 'vi' ? 'Phòng Ban' : 'Department'}</p>
                <p className="font-medium text-text-main">{doc.department}</p>
              </div>
              <div>
                <p className="text-sm text-text-muted mb-1">{language === 'vi' ? 'Ngân Sách' : 'Budget Period'}</p>
                <p className="font-medium text-text-main">{doc.budgetId}</p>
              </div>
              <div>
                <p className="text-sm text-text-muted mb-1">{language === 'vi' ? 'Người tạo' : 'Requester'}</p>
                <p className="font-medium text-text-main">Nguyễn Văn Nhân Viên</p>
              </div>
            </div>

            <div className="pt-4 border-t border-border">
              <p className="text-sm text-text-muted mb-2">{language === 'vi' ? 'Lý do / Diễn giải' : 'Description / Reason'}</p>
              <div className="p-4 bg-background border border-border rounded-lg text-text-main whitespace-pre-wrap">
                {doc.reason}
              </div>
            </div>

            <div className="pt-4 border-t border-border">
              <p className="text-sm font-semibold text-text-main mb-4">{language === 'vi' ? 'Bảng kê chi tiết các khoản' : 'Detailed Line Items'}</p>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-left border-collapse text-sm">
                  <thead className="bg-background/50">
                    <tr className="border-b border-border text-text-muted">
                      <th className="py-2 px-4 font-medium">#</th>
                      <th className="py-2 px-4 font-medium">{language === 'vi' ? 'Nội dung chi tiết' : 'Description'}</th>
                      <th className="py-2 px-4 font-medium text-right">{language === 'vi' ? 'Số lượng' : 'Quantity'}</th>
                      <th className="py-2 px-4 font-medium text-right">{language === 'vi' ? 'Đơn giá' : 'Unit Price'}</th>
                      <th className="py-2 px-4 font-medium text-right">{language === 'vi' ? 'Thành tiền' : 'Amount'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {doc.lineItems && doc.lineItems.map((item: any, index: number) => (
                      <tr key={item.id} className="border-b border-border last:border-0 hover:bg-black/5 dark:hover:bg-white/5">
                        <td className="py-2 px-4 text-text-muted">{index + 1}</td>
                        <td className="py-2 px-4 text-text-main">{item.description}</td>
                        <td className="py-2 px-4 text-text-main text-right">{item.quantity}</td>
                        <td className="py-2 px-4 text-text-main text-right">{formatCurrency(item.unitPrice)}</td>
                        <td className="py-2 px-4 text-text-main text-right font-medium">{formatCurrency(item.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-background/50">
                    <tr>
                      <td colSpan={4} className="py-3 px-4 text-right font-semibold text-text-main">{language === 'vi' ? 'Tổng cộng:' : 'Total:'}</td>
                      <td className="py-3 px-4 text-right font-bold text-primary">{formatCurrency(doc.lineItems ? doc.lineItems.reduce((acc: number, item: any) => acc + item.amount, 0) : doc.amount)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            {doc.status === 'Draft' && (
              <div className="pt-4 flex justify-end gap-3 border-t border-border mt-6">
                <Button variant="solid" onClick={() => alert('Submitted!')}>
                  {language === 'vi' ? 'Trình Phiếu (Submit)' : 'Submit Document'}
                </Button>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Audit Trail Timeline */}
        <Card>
          <CardHeader>
            <h2 className="font-semibold text-text-main">
              {language === 'vi' ? 'Lịch sử phê duyệt' : 'Approval History'}
            </h2>
          </CardHeader>
          <CardBody>
            <div className="space-y-4 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-border before:to-transparent">
              <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                <div className="flex items-center justify-center w-10 h-10 rounded-full border border-white bg-primary text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7"/></svg>
                </div>
                <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded bg-background border border-border shadow-sm">
                  <div className="flex items-center justify-between mb-1">
                    <div className="font-bold text-text-main">{language === 'vi' ? 'Tạo Phiếu' : 'Created'}</div>
                    <div className="text-xs text-text-muted">15/06/2026 08:00</div>
                  </div>
                  <div className="text-text-muted text-sm">Nguyễn Văn Nhân Viên</div>
                </div>
              </div>
              <div className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group">
                <div className="flex items-center justify-center w-10 h-10 rounded-full border border-white bg-yellow-500 text-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                </div>
                <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded bg-background border border-border shadow-sm">
                  <div className="flex items-center justify-between mb-1">
                    <div className="font-bold text-text-main">{language === 'vi' ? 'Chờ Duyệt' : 'Pending Approval'}</div>
                    <div className="text-xs text-text-muted">15/06/2026 08:05</div>
                  </div>
                  <div className="text-text-muted text-sm">{language === 'vi' ? 'Đang đợi Quản lý trực tiếp phê duyệt' : 'Waiting for Line Manager'}</div>
                </div>
              </div>
            </div>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
