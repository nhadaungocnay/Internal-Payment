import React, { useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Card, CardHeader, CardBody } from '../../../components/ui/Card';
import { Button } from '../../../components/ui/Button';
import { useTheme } from '../../../context/ThemeContext';

export default function CreateAdvance() {
  const { language } = useTheme();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState({
    title: '',
    amount: '',
    department: '',
    budgetId: '',
    clearanceDate: '',
    reason: ''
  });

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
        <title>{language === 'vi' ? 'Tạo Tạm ứng (Advance)' : 'Create Advance'}</title>
      </Head>

      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => router.back()}>
            <svg className="w-5 h-5 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18"/></svg>
            {language === 'vi' ? 'Quay lại' : 'Back'}
          </Button>
          <h1 className="text-2xl font-bold text-text-main">
            {language === 'vi' ? 'Tạo Phiếu Tạm Ứng Mới' : 'Create New Advance'}
          </h1>
        </div>

        <Card>
          <CardHeader>
            <h2 className="font-semibold text-text-main">
              {language === 'vi' ? 'Thông tin Tạm ứng' : 'Advance Information'}
            </h2>
          </CardHeader>
          <CardBody>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-text-main">
                    {language === 'vi' ? 'Mục đích tạm ứng' : 'Advance Purpose'}
                  </label>
                  <input 
                    type="text" 
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    placeholder={language === 'vi' ? 'VD: Tiền khách sạn, Vé máy bay...' : 'E.g: Hotel, Flight...'}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg text-text-main focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-text-main">
                    {language === 'vi' ? 'Số tiền tạm ứng (VND)' : 'Advance Amount (VND)'}
                  </label>
                  <input 
                    type="number" 
                    required
                    value={formData.amount}
                    onChange={(e) => setFormData({...formData, amount: e.target.value})}
                    placeholder="0"
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg text-text-main focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  />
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

                <div className="space-y-2 md:col-span-2">
                  <label className="block text-sm font-medium text-text-main">
                    {language === 'vi' ? 'Ngày dự kiến hoàn ứng' : 'Expected Clearance Date'}
                  </label>
                  <input 
                    type="date" 
                    required
                    value={formData.clearanceDate}
                    onChange={(e) => setFormData({...formData, clearanceDate: e.target.value})}
                    className="w-full px-4 py-2 bg-background border border-border rounded-lg text-text-main focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm font-medium text-text-main">
                  {language === 'vi' ? 'Chi tiết các khoản' : 'Detailed Breakdown'}
                </label>
                <textarea 
                  required
                  rows={4}
                  value={formData.reason}
                  onChange={(e) => setFormData({...formData, reason: e.target.value})}
                  placeholder={language === 'vi' ? 'Liệt kê các khoản chi dự kiến...' : 'List expected expenses...'}
                  className="w-full px-4 py-2 bg-background border border-border rounded-lg text-text-main focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                />
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-border mt-6">
                <Button variant="outline" type="button" onClick={() => router.back()}>
                  {language === 'vi' ? 'Hủy bỏ' : 'Cancel'}
                </Button>
                <Button variant="solid" type="submit" disabled={loading}>
                  {loading ? (language === 'vi' ? 'Đang xử lý...' : 'Processing...') : (language === 'vi' ? 'Tạo Tạm Ứng' : 'Create Advance')}
                </Button>
              </div>
            </form>
          </CardBody>
        </Card>
      </div>
    </>
  );
}
