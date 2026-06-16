import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { useTheme } from '../../context/ThemeContext';

export default function ApprovalInbox() {
  const { language } = useTheme();
  const [approvals, setApprovals] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    // Mock API call to get pending approvals
    setTimeout(() => {
      setApprovals([
        { id: 'REQ-002', type: 'Request', title: 'Mua sắm thiết bị IT', amount: 150000000, requester: 'Nguyen Van A', department: 'IT', createdAt: '2026-06-14T10:00:00Z', priority: 'High', description: 'Cần mua 5 Macbook Pro M3 cho team Dev mới.' },
        { id: 'ADV-003', type: 'Advance', title: 'Tạm ứng event Marketing', amount: 50000000, requester: 'Tran Thi B', department: 'Marketing', createdAt: '2026-06-15T08:30:00Z', priority: 'Normal', description: 'Chi phí thuê địa điểm và teambuilding Q3.' }
      ]);
      setLoading(false);
    }, 500);
  }, []);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const handleAction = (action: 'approve' | 'reject') => {
    if (action === 'reject' && !rejectReason) {
      alert(language === 'vi' ? 'Vui lòng nhập lý do từ chối!' : 'Please enter rejection reason!');
      return;
    }
    
    // Xử lý gọi API Approval
    alert(`${action.toUpperCase()} successful!`);
    setApprovals(approvals.filter(a => a.id !== selectedId));
    setSelectedId(null);
    setRejectReason('');
  };

  const selectedItem = approvals.find(a => a.id === selectedId);

  return (
    <>
      <Head>
        <title>{language === 'vi' ? 'Hòm thư phê duyệt' : 'Approval Inbox'}</title>
      </Head>

      <div className="flex flex-col h-[calc(100vh-8rem)]">
        <h1 className="text-2xl font-bold text-text-main mb-6">
          {language === 'vi' ? 'Hòm thư Phê duyệt' : 'Approval Inbox'}
        </h1>

        <div className="flex gap-6 flex-1 overflow-hidden">
          {/* Left Column: List */}
          <div className="w-1/3 flex flex-col bg-surface border border-border rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-border bg-background/50">
              <h2 className="font-semibold text-text-main">
                {language === 'vi' ? 'Phiếu chờ duyệt' : 'Pending Approvals'} ({approvals.length})
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="p-4 text-center text-text-muted">Loading...</div>
              ) : approvals.length === 0 ? (
                <div className="p-8 text-center text-text-muted">
                  {language === 'vi' ? 'Không có phiếu nào cần duyệt.' : 'No pending approvals.'}
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {approvals.map(item => (
                    <div 
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={`p-4 cursor-pointer transition-colors hover:bg-black/5 dark:hover:bg-white/5 ${selectedId === item.id ? 'bg-primary/10 border-l-4 border-primary' : 'border-l-4 border-transparent'}`}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <span className="text-sm font-medium text-text-main">{item.id}</span>
                        <Badge status="pending" label={item.type} />
                      </div>
                      <h3 className="text-text-main font-semibold line-clamp-1">{item.title}</h3>
                      <p className="text-sm text-text-muted mt-1">{item.requester} • {item.department}</p>
                      <p className="text-primary font-bold mt-2">{formatCurrency(item.amount)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Details & Actions */}
          <div className="w-2/3 flex flex-col bg-surface border border-border rounded-xl shadow-sm overflow-hidden">
            {selectedItem ? (
              <>
                <div className="flex-1 overflow-y-auto p-8 space-y-6">
                  <div className="flex justify-between items-start border-b border-border pb-6">
                    <div>
                      <h2 className="text-2xl font-bold text-text-main mb-2">{selectedItem.title}</h2>
                      <div className="flex gap-3 text-sm text-text-muted">
                        <span>{selectedItem.id}</span> • 
                        <span>{selectedItem.type}</span> • 
                        <span>{new Date(selectedItem.createdAt).toLocaleDateString('vi-VN')}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-text-muted">{language === 'vi' ? 'Tổng tiền' : 'Total Amount'}</p>
                      <p className="text-3xl font-bold text-primary">{formatCurrency(selectedItem.amount)}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6 py-4">
                    <div>
                      <p className="text-sm text-text-muted mb-1">{language === 'vi' ? 'Người tạo' : 'Requester'}</p>
                      <p className="font-medium text-text-main">{selectedItem.requester}</p>
                    </div>
                    <div>
                      <p className="text-sm text-text-muted mb-1">{language === 'vi' ? 'Phòng ban' : 'Department'}</p>
                      <p className="font-medium text-text-main">{selectedItem.department}</p>
                    </div>
                    <div>
                      <p className="text-sm text-text-muted mb-1">{language === 'vi' ? 'Mức độ ưu tiên' : 'Priority'}</p>
                      <p className="font-medium text-text-main text-orange-500">{selectedItem.priority}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm text-text-muted mb-2">{language === 'vi' ? 'Nội dung chi tiết' : 'Description'}</p>
                    <div className="p-4 bg-background border border-border rounded-lg text-text-main whitespace-pre-wrap">
                      {selectedItem.description}
                    </div>
                  </div>

                  <div className="pt-4">
                    <p className="text-sm text-text-muted mb-2">{language === 'vi' ? 'Lý do từ chối (bắt buộc nếu Reject)' : 'Rejection Reason (required if Rejecting)'}</p>
                    <textarea 
                      rows={3}
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder={language === 'vi' ? 'Nhập lý do...' : 'Enter reason...'}
                      className="w-full px-4 py-2 bg-background border border-border rounded-lg text-text-main focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent transition-all"
                    />
                  </div>
                </div>

                <div className="p-4 border-t border-border bg-background/50 flex justify-end gap-4">
                  <button 
                    onClick={() => handleAction('reject')}
                    className="px-6 py-2.5 bg-red-500 text-white font-medium rounded-lg hover:bg-red-600 transition-colors shadow-sm"
                  >
                    {language === 'vi' ? 'Từ chối (Reject)' : 'Reject'}
                  </button>
                  <button 
                    onClick={() => handleAction('approve')}
                    className="px-6 py-2.5 bg-green-500 text-white font-medium rounded-lg hover:bg-green-600 transition-colors shadow-sm"
                  >
                    {language === 'vi' ? 'Phê duyệt (Approve)' : 'Approve'}
                  </button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-text-muted h-full">
                <svg className="w-16 h-16 mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                <p>{language === 'vi' ? 'Chọn một phiếu bên trái để xem chi tiết' : 'Select a document from the left to view details'}</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
