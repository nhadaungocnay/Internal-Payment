'use client';

import React, { useEffect, useRef, useState } from 'react';
import Alert from 'antd/es/alert';
import Typography from 'antd/es/typography';
import api from '@/lib/axios';

interface DryRunResult {
  outcome: 'PASS' | 'WARN' | 'REROUTE' | 'BLOCK';
  policy: string;
  requestedAmount: number;
  available: number;
  overAmount: number;
}

const fmt = (n: number) => Math.round(n).toLocaleString('vi-VN');

/**
 * ttnb#480: live budget dry-run feedback for create forms. Debounced,
 * read-only (POST /v1/budgets/check never holds money).
 */
export function BudgetDryRunHint({
  budgetPeriodId,
  amount,
}: {
  budgetPeriodId?: string | null;
  amount?: number | null;
}) {
  const [result, setResult] = useState<DryRunResult | null>(null);
  const [loading, setLoading] = useState(false);
  const seqRef = useRef(0);

  useEffect(() => {
    const periodId = budgetPeriodId || '';
    const amt = Number(amount) || 0;
    if (!periodId || amt <= 0) {
      setResult(null);
      setLoading(false);
      return;
    }
    const seq = ++seqRef.current;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.post('/v1/budgets/check', {
          budgetPeriodId: periodId,
          amount: amt,
        });
        if (seqRef.current !== seq) return;
        setResult(res.data);
      } catch {
        if (seqRef.current === seq) setResult(null);
      } finally {
        if (seqRef.current === seq) setLoading(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [budgetPeriodId, amount]);

  if (!budgetPeriodId || !(Number(amount) > 0)) return null;
  if (loading && !result) {
    return (
      <Typography.Text type="secondary">Đang kiểm tra ngân sách…</Typography.Text>
    );
  }
  if (!result) return null;

  const availableText = `Khả dụng ${fmt(result.available)} VNĐ`;
  if (result.outcome === 'PASS') {
    return (
      <Alert
        type="success"
        showIcon
        message={`Ngân sách khả dụng ${fmt(result.available)} VNĐ — đủ cho ${fmt(result.requestedAmount)} VNĐ (chính sách ${result.policy}).`}
      />
    );
  }
  if (result.outcome === 'WARN') {
    return (
      <Alert
        type="warning"
        showIcon
        message={`Vượt khả dụng ${fmt(result.overAmount)} VNĐ (${availableText}) nhưng chính sách ${result.policy} cho phép ghi nhận cùng cảnh báo.`}
      />
    );
  }
  if (result.outcome === 'REROUTE') {
    return (
      <Alert
        type="warning"
        showIcon
        message={`Vượt ngân sách ${fmt(result.overAmount)} VNĐ (${availableText}): sau khi gửi, hệ thống sẽ trình Quản lý ngân sách duyệt trước khi giữ tiền.`}
      />
    );
  }
  return (
    <Alert
      type="error"
      showIcon
      message={`Vượt ngân sách ${fmt(result.overAmount)} VNĐ (${availableText}): chính sách ${result.policy} sẽ chặn giữ tiền khi gửi.`}
    />
  );
}
