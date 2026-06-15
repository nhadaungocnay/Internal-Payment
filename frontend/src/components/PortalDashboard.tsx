import React, { useEffect, useState } from 'react';

type DocumentType = 'REQUEST' | 'ADVANCE' | 'PAYMENT';

interface DocumentInfo {
  id: string;
  type: DocumentType;
  title: string;
  department: string;
  amount: number;
  status: string;
  createdAt: string;
  expectedDate?: string;
  isAdvanceClearance?: boolean;
}

export const PortalDashboard: React.FC = () => {
  const [documents, setDocuments] = useState<DocumentInfo[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<DocumentType>('REQUEST');
  
  // Base fields
  const [title, setTitle] = useState('');
  const [departmentId, setDepartmentId] = useState(''); // dummy id initially
  
  // ADVANCE
  const [amount, setAmount] = useState<number | ''>('');
  const [expectedDate, setExpectedDate] = useState('');
  
  // REQUEST items
  const [requestItems, setRequestItems] = useState([{ itemName: '', quantity: 1, estimatedPrice: 0 }]);
  
  // PAYMENT items
  const [paymentItems, setPaymentItems] = useState([{ expenseName: '', actualAmount: 0 }]);
  const [isAdvanceClearance, setIsAdvanceClearance] = useState(false);
  
  const MOCK_USER_ID = '11111111-1111-1111-1111-111111111111';
  // Dummy dept id cho việc test
  const MOCK_DEPT_ID = '22222222-2222-2222-2222-222222222222';

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    try {
      const res = await fetch('http://localhost:3000/portal/my-documents', {
        headers: { 'x-user-id': MOCK_USER_ID }
      });
      if (res.ok) {
        const data = await res.json();
        const combined = [
          ...data.requests,
          ...data.advances,
          ...data.payments
        ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setDocuments(combined);
      }
    } catch (err) {
      console.error('Lỗi khi tải danh sách phiếu:', err);
    }
  };

  const handleOpenModal = (type: DocumentType) => {
    setModalType(type);
    setTitle('');
    setDepartmentId(MOCK_DEPT_ID);
    setAmount('');
    setExpectedDate('');
    setRequestItems([{ itemName: '', quantity: 1, estimatedPrice: 0 }]);
    setPaymentItems([{ expenseName: '', actualAmount: 0 }]);
    setIsAdvanceClearance(false);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let payload: any = { title, departmentId };
    
    if (modalType === 'REQUEST') {
      payload.items = requestItems;
    } else if (modalType === 'ADVANCE') {
      payload.amount = Number(amount);
      payload.expectedDate = expectedDate;
    } else if (modalType === 'PAYMENT') {
      payload.items = paymentItems;
      payload.isAdvanceClearance = isAdvanceClearance;
    }

    const urlMap = {
      'REQUEST': 'http://localhost:3000/portal/request',
      'ADVANCE': 'http://localhost:3000/portal/advance',
      'PAYMENT': 'http://localhost:3000/portal/payment'
    };
    
    try {
      const res = await fetch(urlMap[modalType], {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': MOCK_USER_ID
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setIsModalOpen(false);
        fetchDocuments();
      }
    } catch (err) {
      console.error('Lỗi tạo phiếu:', err);
    }
  };

  const formatCurrency = (val: number) => 
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);

  const getStatusBadge = (status: string) => {
    const statusMap: any = {
      'DRAFT': 'bg-slate-500/20 text-slate-400 border border-slate-500/30',
      'PENDING': 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
      'APPROVED': 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
      'REJECTED': 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
    };
    const style = statusMap[status] || statusMap['DRAFT'];
    return <span className={`px-3 py-1 rounded-full text-xs font-semibold ${style}`}>{status}</span>;
  };

  const getTypeBadge = (type: DocumentType) => {
    const typeMap: any = {
      'REQUEST': { text: 'Đề nghị', color: 'text-blue-400 bg-blue-500/10 border-blue-500/50' },
      'ADVANCE': { text: 'Tạm ứng', color: 'text-purple-400 bg-purple-500/10 border-purple-500/50' },
      'PAYMENT': { text: 'Thanh toán', color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/50' }
    };
    const conf = typeMap[type];
    return <span className={`px-2 py-1 rounded text-xs font-mono font-bold border ${conf.color}`}>{conf.text}</span>;
  };

  const renderRequestForm = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-2">
        <h4 className="text-sm font-semibold text-slate-300">Danh sách Hạng mục Mua sắm</h4>
        <button 
          type="button" 
          onClick={() => setRequestItems([...requestItems, { itemName: '', quantity: 1, estimatedPrice: 0 }])}
          className="text-xs text-blue-400 hover:text-blue-300 bg-blue-500/10 px-2 py-1 rounded"
        >
          + Thêm dòng
        </button>
      </div>
      {requestItems.map((item, idx) => (
        <div key={idx} className="flex space-x-3 items-end border border-slate-700/50 p-3 rounded-lg bg-slate-800/30">
          <div className="flex-1">
            <label className="block text-xs text-slate-400 mb-1">Tên Hàng hóa / Dịch vụ</label>
            <input type="text" required className="w-full bg-[#0f172a] border border-slate-700 text-white rounded p-2 outline-none focus:ring-1 focus:ring-blue-500"
              value={item.itemName} onChange={e => { const newItems = [...requestItems]; newItems[idx].itemName = e.target.value; setRequestItems(newItems); }} />
          </div>
          <div className="w-24">
            <label className="block text-xs text-slate-400 mb-1">Số lượng</label>
            <input type="number" required min="1" className="w-full bg-[#0f172a] border border-slate-700 text-white rounded p-2 outline-none focus:ring-1 focus:ring-blue-500"
              value={item.quantity} onChange={e => { const newItems = [...requestItems]; newItems[idx].quantity = Number(e.target.value); setRequestItems(newItems); }} />
          </div>
          <div className="w-40">
            <label className="block text-xs text-slate-400 mb-1">Đơn giá (VNĐ)</label>
            <input type="number" required min="0" className="w-full bg-[#0f172a] border border-slate-700 text-white rounded p-2 outline-none focus:ring-1 focus:ring-blue-500"
              value={item.estimatedPrice} onChange={e => { const newItems = [...requestItems]; newItems[idx].estimatedPrice = Number(e.target.value); setRequestItems(newItems); }} />
          </div>
          <button type="button" onClick={() => setRequestItems(requestItems.filter((_, i) => i !== idx))} className="mb-2 text-rose-500 hover:text-rose-400 px-2">✕</button>
        </div>
      ))}
      <div className="text-right text-sm text-blue-400 font-bold mt-2">
        Tổng ước tính: {formatCurrency(requestItems.reduce((sum, item) => sum + (item.quantity * item.estimatedPrice), 0))}
      </div>
    </div>
  );

  const renderPaymentForm = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-2">
        <h4 className="text-sm font-semibold text-slate-300">Danh sách Chi phí Thực tế</h4>
        <button 
          type="button" 
          onClick={() => setPaymentItems([...paymentItems, { expenseName: '', actualAmount: 0 }])}
          className="text-xs text-indigo-400 hover:text-indigo-300 bg-indigo-500/10 px-2 py-1 rounded"
        >
          + Thêm dòng
        </button>
      </div>
      {paymentItems.map((item, idx) => (
        <div key={idx} className="flex space-x-3 items-end border border-slate-700/50 p-3 rounded-lg bg-slate-800/30">
          <div className="flex-1">
            <label className="block text-xs text-slate-400 mb-1">Khoản mục chi phí</label>
            <input type="text" required className="w-full bg-[#0f172a] border border-slate-700 text-white rounded p-2 outline-none focus:ring-1 focus:ring-indigo-500"
              value={item.expenseName} onChange={e => { const newItems = [...paymentItems]; newItems[idx].expenseName = e.target.value; setPaymentItems(newItems); }} />
          </div>
          <div className="w-48">
            <label className="block text-xs text-slate-400 mb-1">Thực chi (VNĐ)</label>
            <input type="number" required min="0" className="w-full bg-[#0f172a] border border-slate-700 text-white rounded p-2 outline-none focus:ring-1 focus:ring-indigo-500"
              value={item.actualAmount} onChange={e => { const newItems = [...paymentItems]; newItems[idx].actualAmount = Number(e.target.value); setPaymentItems(newItems); }} />
          </div>
          <button type="button" onClick={() => setPaymentItems(paymentItems.filter((_, i) => i !== idx))} className="mb-2 text-rose-500 hover:text-rose-400 px-2">✕</button>
        </div>
      ))}
      <div className="text-right text-sm text-indigo-400 font-bold mt-2">
        Tổng thực chi: {formatCurrency(paymentItems.reduce((sum, item) => sum + item.actualAmount, 0))}
      </div>
      <div className="mt-4 flex items-center space-x-2">
        <input type="checkbox" id="advanceClearance" className="w-4 h-4 text-indigo-500 bg-slate-800 border-slate-600 rounded"
          checked={isAdvanceClearance} onChange={e => setIsAdvanceClearance(e.target.checked)} />
        <label htmlFor="advanceClearance" className="text-sm text-slate-300">Yêu cầu đối trừ tạm ứng</label>
      </div>
    </div>
  );

  const renderAdvanceForm = () => (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs text-slate-400 mb-1">Số tiền (VNĐ)</label>
          <input type="number" required min="0" className="w-full bg-[#0f172a] border border-slate-700 text-white rounded p-2 outline-none focus:ring-1 focus:ring-purple-500"
            value={amount} onChange={e => setAmount(Number(e.target.value) || '')} />
        </div>
        <div>
          <label className="block text-xs text-slate-400 mb-1">Ngày dự kiến hoàn ứng</label>
          <input type="date" required className="w-full bg-[#0f172a] border border-slate-700 text-white rounded p-2 outline-none focus:ring-1 focus:ring-purple-500"
            value={expectedDate} onChange={e => setExpectedDate(e.target.value)} />
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-full w-full bg-[#0f172a] text-slate-200 p-8 overflow-y-auto custom-scrollbar relative">
      <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/10 rounded-full blur-[128px] pointer-events-none"></div>
      
      <div className="flex justify-between items-center mb-10 z-10">
        <div>
          <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-indigo-400">Self-Service Portal</h2>
          <p className="text-slate-400 mt-2">Nơi khởi tạo và theo dõi các khoản chi tiêu cá nhân / phòng ban</p>
        </div>
        
        <div className="flex space-x-4">
          <button onClick={() => handleOpenModal('REQUEST')} className="px-4 py-2 bg-blue-600/20 hover:bg-blue-600/40 text-blue-400 border border-blue-500/50 rounded-xl transition-all shadow-lg font-semibold">
            + Đề nghị
          </button>
          <button onClick={() => handleOpenModal('ADVANCE')} className="px-4 py-2 bg-purple-600/20 hover:bg-purple-600/40 text-purple-400 border border-purple-500/50 rounded-xl transition-all shadow-lg font-semibold">
            + Tạm ứng
          </button>
          <button onClick={() => handleOpenModal('PAYMENT')} className="px-4 py-2 bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-400 border border-indigo-500/50 rounded-xl transition-all shadow-lg font-semibold">
            + Thanh toán
          </button>
        </div>
      </div>

      <div className="bg-[#1e293b]/60 backdrop-blur-md border border-slate-700/50 rounded-2xl shadow-2xl overflow-hidden z-10">
        <div className="p-6 border-b border-slate-700/50">
          <h3 className="text-xl font-bold text-white">Danh sách Phiếu của tôi</h3>
        </div>
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-800/80 text-slate-200 uppercase font-semibold text-xs">
            <tr>
              <th className="px-6 py-4">Mã số (ID)</th>
              <th className="px-6 py-4">Loại Phiếu</th>
              <th className="px-6 py-4 w-1/3">Tiêu đề</th>
              <th className="px-6 py-4">Phòng ban</th>
              <th className="px-6 py-4 text-right">Tổng Tiền</th>
              <th className="px-6 py-4 text-center">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {documents.map((doc) => (
              <tr key={doc.id} className="hover:bg-slate-800/50 transition-colors cursor-pointer">
                <td className="px-6 py-4 font-mono text-xs text-slate-400 truncate max-w-[100px]">{doc.id.substring(0,8)}...</td>
                <td className="px-6 py-4">{getTypeBadge(doc.type)}</td>
                <td className="px-6 py-4 font-medium text-white">{doc.title || '-'}</td>
                <td className="px-6 py-4 text-slate-400">{doc.department || '-'}</td>
                <td className="px-6 py-4 text-right font-mono font-semibold text-emerald-400">{formatCurrency(doc.amount)}</td>
                <td className="px-6 py-4 text-center">{getStatusBadge(doc.status)}</td>
              </tr>
            ))}
            {documents.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-slate-500 italic">Bạn chưa tạo phiếu nào.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-[#1e293b] border border-slate-700 w-full max-w-3xl rounded-2xl shadow-2xl p-8 relative animate-in fade-in zoom-in-95 duration-200 my-8">
            <button 
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              ✕
            </button>
            <h3 className="text-2xl font-bold text-white mb-6">
              Khởi tạo Phiếu {modalType === 'REQUEST' ? 'Đề nghị Mua sắm' : modalType === 'ADVANCE' ? 'Tạm ứng' : 'Thanh toán'}
            </h3>
            
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Tiêu đề Phiếu</label>
                  <input type="text" required className="w-full bg-[#0f172a] border border-slate-700 text-white rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-500"
                    value={title} onChange={e => setTitle(e.target.value)} placeholder="Nhập tiêu đề..." />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Phòng ban / Bộ phận</label>
                  <select required className="w-full bg-[#0f172a] border border-slate-700 text-white rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-500"
                    value={departmentId} onChange={e => setDepartmentId(e.target.value)}>
                    <option value="22222222-2222-2222-2222-222222222222">Phòng Marketing</option>
                    <option value="33333333-3333-3333-3333-333333333333">Phòng IT</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-700/50 pt-4">
                {modalType === 'REQUEST' && renderRequestForm()}
                {modalType === 'PAYMENT' && renderPaymentForm()}
                {modalType === 'ADVANCE' && renderAdvanceForm()}
              </div>

              <div className="pt-6 border-t border-slate-700/50 flex justify-end space-x-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-2 rounded-lg text-slate-300 hover:bg-slate-800 transition-colors font-medium">
                  Hủy
                </button>
                <button type="submit" className="px-8 py-2 bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-400 hover:to-indigo-400 text-white rounded-lg font-semibold shadow-lg transition-all">
                  Tạo Phiếu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
