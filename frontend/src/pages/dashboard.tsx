import React from 'react';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { useTheme } from '../context/ThemeContext';

export default function BudgetDashboard() {
  const { language } = useTheme();

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-text-main">
        {language === 'vi' ? 'Tổng quan Ngân sách' : 'Budget Overview Dashboard'}
      </h1>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-t-4 border-t-primary">
          <CardBody>
            <p className="text-text-muted text-sm">{language === 'vi' ? 'Tổng Ngân sách Công ty (Q1/2026)' : 'Total Enterprise Budget (Q1/2026)'}</p>
            <p className="text-3xl font-bold text-text-main mt-2">5,000,000,000 đ</p>
          </CardBody>
        </Card>
        <Card className="border-t-4 border-t-yellow-500">
          <CardBody>
            <p className="text-text-muted text-sm">{language === 'vi' ? 'Ngân sách Đang Giữ (Reserved)' : 'Reserved Funds'}</p>
            <p className="text-3xl font-bold text-text-main mt-2">1,200,000,000 đ</p>
          </CardBody>
        </Card>
        <Card className="border-t-4 border-t-green-500">
          <CardBody>
            <p className="text-text-muted text-sm">{language === 'vi' ? 'Ngân sách Đã Chi (Committed)' : 'Committed Funds'}</p>
            <p className="text-3xl font-bold text-text-main mt-2">2,800,000,000 đ</p>
          </CardBody>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-bold text-text-main">{language === 'vi' ? 'Phân bổ theo Phòng Ban' : 'Department Breakdown'}</h2>
        </CardHeader>
        <CardBody>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-text-muted">
                <th className="py-2">{language === 'vi' ? 'Phòng Ban' : 'Department'}</th>
                <th className="py-2">{language === 'vi' ? 'Tổng Ngân sách' : 'Total Budget'}</th>
                <th className="py-2">{language === 'vi' ? 'Giữ Chỗ' : 'Reserved'}</th>
                <th className="py-2 text-green-600 dark:text-green-400">{language === 'vi' ? 'Khả Dụng' : 'Available'}</th>
              </tr>
            </thead>
            <tbody className="text-text-main">
              <tr className="border-b border-border">
                <td className="py-3 font-medium">IT & Tech</td>
                <td>1,000,000,000 đ</td>
                <td>300,000,000 đ</td>
                <td className="text-green-600 dark:text-green-400 font-bold">500,000,000 đ</td>
              </tr>
              <tr className="border-b border-border">
                <td className="py-3 font-medium">Marketing</td>
                <td>2,000,000,000 đ</td>
                <td>800,000,000 đ</td>
                <td className="text-red-500 dark:text-red-400 font-bold">WARNING: 100,000,000 đ</td>
              </tr>
            </tbody>
          </table>
        </CardBody>
      </Card>
    </div>
  );
}
