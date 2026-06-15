import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

export const BudgetDashboard: React.FC = () => {
  const [data, setData] = useState<any[]>([]);
  const [periods, setPeriods] = useState<any[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('');

  useEffect(() => {
    fetchPeriods();
  }, []);

  useEffect(() => {
    fetchDashboardData(selectedPeriod);
  }, [selectedPeriod]);

  const fetchPeriods = async () => {
    try {
      const res = await fetch('http://localhost:3000/budget/periods');
      if (res.ok) {
        setPeriods(await res.json());
      }
    } catch (err) {
      console.error('Lỗi tải danh sách Period:', err);
    }
  };

  const fetchDashboardData = async (periodId: string) => {
    try {
      const url = periodId 
        ? `http://localhost:3000/budget/dashboard?periodId=${periodId}`
        : 'http://localhost:3000/budget/dashboard';
      const res = await fetch(url);
      if (res.ok) {
        setData(await res.json());
      }
    } catch (err) {
      console.error('Lỗi tải dữ liệu Dashboard:', err);
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(value);
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-[#1e293b]/95 backdrop-blur-xl border border-slate-700 p-4 rounded-xl shadow-2xl text-slate-200">
          <p className="font-bold text-white mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex justify-between space-x-6 text-sm mb-1">
              <span style={{ color: entry.color }}>{entry.name}:</span>
              <span className="font-mono font-semibold">{formatCurrency(entry.value)}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="flex flex-col h-full w-full bg-[#0f172a] text-slate-200 p-8 overflow-y-auto custom-scrollbar relative">
      <div className="absolute top-0 right-0 w-96 h-96 bg-blue-500/10 rounded-full blur-[128px] pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-[128px] pointer-events-none"></div>

      <div className="flex justify-between items-center mb-8 z-10">
        <div>
          <h2 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400">Budget Dashboard</h2>
          <p className="text-slate-400 mt-2">Theo dõi và kiểm soát trạng thái Ngân sách theo Phòng ban</p>
        </div>
        
        <div className="flex items-center space-x-4">
          <label className="text-sm text-slate-400 font-semibold">Chọn Kỳ Ngân Sách:</label>
          <select 
            className="bg-[#1e293b] border border-slate-700 text-white rounded-lg p-3 outline-none focus:ring-2 focus:ring-blue-500 min-w-[200px] transition-all hover:bg-slate-800"
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
          >
            <option value="">-- Tất cả các kỳ --</option>
            {periods.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8 z-10">
        {[
          { title: 'Tổng Ngân Sách', value: data.reduce((sum, item) => sum + item.totalAmount, 0), color: 'text-blue-400', borderColor: 'border-blue-500/30', bg: 'bg-blue-500/10' },
          { title: 'Đã Giữ Chỗ (Reserved)', value: data.reduce((sum, item) => sum + item.reservedAmount, 0), color: 'text-amber-400', borderColor: 'border-amber-500/30', bg: 'bg-amber-500/10' },
          { title: 'Đã Chi (Used)', value: data.reduce((sum, item) => sum + item.usedAmount, 0), color: 'text-rose-400', borderColor: 'border-rose-500/30', bg: 'bg-rose-500/10' },
          { title: 'Khả Dụng (Available)', value: data.reduce((sum, item) => sum + item.availableAmount, 0), color: 'text-emerald-400', borderColor: 'border-emerald-500/30', bg: 'bg-emerald-500/10' },
        ].map((stat, idx) => (
          <div key={idx} className={`p-6 rounded-2xl border ${stat.borderColor} bg-[#1e293b]/60 backdrop-blur-md shadow-lg transform transition-all duration-300 hover:-translate-y-1`}>
            <div className="text-sm font-semibold text-slate-400 mb-2">{stat.title}</div>
            <div className={`text-2xl font-bold font-mono ${stat.color}`}>{formatCurrency(stat.value)}</div>
          </div>
        ))}
      </div>

      {/* Chart Section */}
      <div className="bg-[#1e293b]/60 backdrop-blur-md border border-slate-700/50 rounded-2xl p-6 shadow-2xl mb-8 z-10" style={{ height: '450px' }}>
        <h3 className="text-lg font-bold text-white mb-6">Biểu đồ Phân bổ Ngân sách theo Phòng ban</h3>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 20, right: 30, left: 40, bottom: 5 }}
            barSize={40}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
            <XAxis dataKey="departmentName" stroke="#94a3b8" tick={{ fill: '#94a3b8' }} axisLine={{ stroke: '#475569' }} />
            <YAxis stroke="#94a3b8" tick={{ fill: '#94a3b8' }} tickFormatter={(value) => `${value / 1000000}M`} axisLine={{ stroke: '#475569' }} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }} />
            <Legend wrapperStyle={{ paddingTop: '20px' }} />
            <Bar dataKey="usedAmount" name="Đã Chi" stackId="a" fill="#f43f5e" radius={[0, 0, 4, 4]} />
            <Bar dataKey="reservedAmount" name="Đang Giữ Chỗ" stackId="a" fill="#f59e0b" />
            <Bar dataKey="availableAmount" name="Khả Dụng" stackId="a" fill="#10b981" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      
      {/* Table Section */}
      <div className="bg-[#1e293b]/60 backdrop-blur-md border border-slate-700/50 rounded-2xl shadow-2xl overflow-hidden z-10">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-800/80 text-slate-200 uppercase font-semibold">
            <tr>
              <th className="px-6 py-4">Phòng ban</th>
              <th className="px-6 py-4">Kỳ Ngân Sách</th>
              <th className="px-6 py-4 text-right">Tổng (VND)</th>
              <th className="px-6 py-4 text-right">Giữ Chỗ (VND)</th>
              <th className="px-6 py-4 text-right">Đã Chi (VND)</th>
              <th className="px-6 py-4 text-right">Khả Dụng (VND)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {data.map((row, idx) => (
              <tr key={idx} className="hover:bg-slate-800/50 transition-colors">
                <td className="px-6 py-4 font-medium text-white">{row.departmentName}</td>
                <td className="px-6 py-4">{row.periodName}</td>
                <td className="px-6 py-4 text-right text-blue-400 font-mono">{formatCurrency(row.totalAmount)}</td>
                <td className="px-6 py-4 text-right text-amber-400 font-mono">{formatCurrency(row.reservedAmount)}</td>
                <td className="px-6 py-4 text-right text-rose-400 font-mono">{formatCurrency(row.usedAmount)}</td>
                <td className="px-6 py-4 text-right text-emerald-400 font-mono font-bold">{formatCurrency(row.availableAmount)}</td>
              </tr>
            ))}
            {data.length === 0 && (
              <tr>
                <td colSpan={6} className="px-6 py-8 text-center text-slate-500 italic">Không có dữ liệu ngân sách nào. Hãy chọn kỳ khác hoặc thêm dữ liệu.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
