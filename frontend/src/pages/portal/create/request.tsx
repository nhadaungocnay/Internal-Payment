import React, { useState, useMemo } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Card, CardHeader, CardBody } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { useTheme } from '../../../context/ThemeContext';

export default function CreateRequest() {
  const { language } = useTheme();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    title: '',
    department: '',
    budgetId: '',
    reason: ''
  });

  // Quản lý Bảng kê chi tiết
  const [lineItems, setLineItems] = useState([
    { id: Date.now(), description: '', quantity: 1, unitPrice: 0 }
  ]);

  // Tự động tính tổng tiền
  const totalAmount = useMemo(() => {
    return lineItems.reduce((sum, item) => sum + (Number(item.quantity) * Number(item.unitPrice)), 0);
  }, [lineItems]);

  const addLineItem = () => {
    setLineItems([...lineItems, { id: Date.now(), description: '', quantity: 1, unitPrice: 0 }]);
  };

  const removeLineItem = (idToRemove: number) => {
    if (lineItems.length > 1) {
      setLineItems(lineItems.filter(item => item.id !== idToRemove));
    }
  };

  const updateLineItem = (id: number, field: string, value: string | number) => {
    setLineItems(lineItems.map(item => 
      item.id === id ? { ...item, [field]: value } : item
    ));
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    // Giả lập lưu
    setTimeout(() => {
      setLoading(false);
      router.push('/portal');
    }, 800);
  };

  return (
    <>
      <Head>
        <title>{language === 'vi' ? 'Tạo Đề nghị (Request)' : 'Create Request'}</title>
      </Head>

      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => router.back()}>
            <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18"/></svg>
            {language === 'vi' ? 'Quay lại' : 'Back'}
          </Button>
          <h1 className="text-2xl font-bold text-text-main">
            {language === 'vi' ? 'Tạo Đề nghị Mới' : 'Create New Request'}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Thông tin chung */}
          <Card>
            <CardHeader>
              <h2 className="font-semibold text-text-main">
                {language === 'vi' ? '1. Thông tin chung' : '1. General Information'}
              </h2>
            </CardHeader>
            <CardBody className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-text-main">
                    {language === 'vi' ? 'Tiêu đề phiếu' : 'Request Title'}
                  </label>
                  <input 
                    type="text" 
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    placeholder={language === 'vi' ? 'Nhập tiêu đề...' : 'Enter title...'}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg text-text-main focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-text-main">
                    {language === 'vi' ? 'Tổng tiền (Tự động tính)' : 'Total Amount (Auto-calculated)'}
                  </label>
                  <div className="w-full px-4 py-2 bg-background border border-border rounded-lg text-text-main font-bold text-primary flex items-center h-[42px]">
                    {formatCurrency(totalAmount)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-text-main">
                    {language === 'vi' ? 'Phòng Ban chịu phí' : 'Cost Center / Department'}
                  </label>
                  <select 
                    required
                    value={formData.department}
                    onChange={(e) => setFormData({...formData, department: e.target.value})}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg text-text-main focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  >
                    <option value="">{language === 'vi' ? '-- Chọn phòng ban --' : '-- Select department --'}</option>
                    <option value="IT">IT & Technology</option>
                    <option value="MKT">Marketing</option>
                    <option value="HR">Human Resources</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="block text-sm font-medium text-text-main">
                    {language === 'vi' ? 'Trừ vào Ngân sách' : 'Deduct from Budget'}
                  </label>
                  <select 
                    required
                    value={formData.budgetId}
                    onChange={(e) => setFormData({...formData, budgetId: e.target.value})}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg text-text-main focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  >
                    <option value="">{language === 'vi' ? '-- Chọn kỳ ngân sách --' : '-- Select budget period --'}</option>
                    <option value="BUDGET-Q1">Ngân sách Q1/2026</option>
                    <option value="BUDGET-Q2">Ngân sách Q2/2026</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-text-main">
                  {language === 'vi' ? 'Lý do / Giải trình' : 'Reason / Justification'}
                </label>
                <textarea 
                  required
                  rows={3}
                  value={formData.reason}
                  onChange={(e) => setFormData({...formData, reason: e.target.value})}
                  placeholder={language === 'vi' ? 'Nhập lý do chi tiết...' : 'Enter detailed reason...'}
                  className="w-full px-4 py-2 bg-background border border-border rounded-lg text-text-main focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                />
              </div>
            </CardBody>
          </Card>

          {/* Bảng kê chi tiết */}
          <Card>
            <CardHeader className="flex justify-between items-center">
              <h2 className="font-semibold text-text-main">
                {language === 'vi' ? '2. Bảng kê chi tiết (Request Details)' : '2. Line Items'}
              </h2>
              <Button type="button" variant="outline" onClick={addLineItem} className="text-sm py-1.5 px-3">
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4"/></svg>
                {language === 'vi' ? 'Thêm dòng' : 'Add Item'}
              </Button>
            </CardHeader>
            <CardBody>
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-left border-collapse text-sm min-w-[600px]">
                  <thead className="bg-background/50">
                    <tr className="border-b border-border text-text-muted">
                      <th className="py-3 px-4 font-medium w-12 text-center">#</th>
                      <th className="py-3 px-4 font-medium">{language === 'vi' ? 'Nội dung chi tiết' : 'Description'}</th>
                      <th className="py-3 px-4 font-medium w-32">{language === 'vi' ? 'Số lượng' : 'Quantity'}</th>
                      <th className="py-3 px-4 font-medium w-48">{language === 'vi' ? 'Đơn giá (VND)' : 'Unit Price'}</th>
                      <th className="py-3 px-4 font-medium w-48 text-right">{language === 'vi' ? 'Thành tiền' : 'Amount'}</th>
                      <th className="py-3 px-4 font-medium w-16"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {lineItems.map((item, index) => (
                      <tr key={item.id} className="border-b border-border last:border-0 hover:bg-black/5 dark:hover:bg-white/5">
                        <td className="py-2 px-4 text-text-muted text-center">{index + 1}</td>
                        <td className="py-2 px-4">
                          <input 
                            type="text" 
                            required
                            value={item.description}
                            onChange={(e) => updateLineItem(item.id, 'description', e.target.value)}
                            placeholder={language === 'vi' ? 'Tên món hàng / dịch vụ' : 'Item description'}
                            className="w-full px-3 py-1.5 bg-background border border-border rounded text-text-main focus:outline-none focus:ring-1 focus:ring-primary focus:border-transparent"
                          />
                        </td>
                        <td className="py-2 px-4">
                          <input 
                            type="number" 
                            required
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateLineItem(item.id, 'quantity', e.target.value)}
                            className="w-full px-3 py-1.5 bg-background border border-border rounded text-text-main focus:outline-none focus:ring-1 focus:ring-primary focus:border-transparent text-right"
                          />
                        </td>
                        <td className="py-2 px-4">
                          <input 
                            type="number" 
                            required
                            min="0"
                            value={item.unitPrice}
                            onChange={(e) => updateLineItem(item.id, 'unitPrice', e.target.value)}
                            className="w-full px-3 py-1.5 bg-background border border-border rounded text-text-main focus:outline-none focus:ring-1 focus:ring-primary focus:border-transparent text-right"
                          />
                        </td>
                        <td className="py-2 px-4 text-text-main text-right font-medium">
                          {formatCurrency(Number(item.quantity) * Number(item.unitPrice))}
                        </td>
                        <td className="py-2 px-4 text-center">
                          <button 
                            type="button" 
                            onClick={() => removeLineItem(item.id)}
                            disabled={lineItems.length === 1}
                            className={`p-1.5 rounded transition-colors ${lineItems.length === 1 ? 'text-text-muted cursor-not-allowed opacity-50' : 'text-red-500 hover:bg-red-500/10'}`}
                          >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-background/50">
                    <tr>
                      <td colSpan={4} className="py-4 px-4 text-right font-semibold text-text-main">
                        {language === 'vi' ? 'Tổng cộng:' : 'Total:'}
                      </td>
                      <td className="py-4 px-4 text-right font-bold text-primary text-lg">
                        {formatCurrency(totalAmount)}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </CardBody>
          </Card>

          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outline" type="button" onClick={() => router.back()}>
              {language === 'vi' ? 'Hủy bỏ' : 'Cancel'}
            </Button>
            <Button variant="solid" type="submit" disabled={loading}>
              {loading ? (language === 'vi' ? 'Đang xử lý...' : 'Processing...') : (language === 'vi' ? 'Trình Phiếu (Submit)' : 'Submit Request')}
            </Button>
          </div>
        </form>
      </div>
    </>
  );
}
