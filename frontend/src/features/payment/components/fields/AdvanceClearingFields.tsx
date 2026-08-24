'use client';

import React from 'react';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';
import Select from 'antd/es/select';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import Form from 'antd/es/form';

import { DocumentOption } from '../../types';

interface Props {
  advances: DocumentOption[];
  loading?: boolean;
}

/**
 * ADVANCE_CLEARING — Multi-select Tạm ứng để hoàn ứng/cấn trừ.
 * Stores selected advance ids in an `Advances` form field (array of {AdvanceID}),
 * matching the backend CreatePaymentDto `Advances[]`.
 */
export function AdvanceClearingFields({ advances, loading }: Props) {
  const { formatCurrency } = useSystemFormatter();
  return (
    <Row gutter={24}>
      <Col span={24}>
        <Form.Item
          name="Advances"
          label="Các phiếu Tạm ứng cần hoàn ứng (Multi-select)"
          rules={[{ required: true, message: 'Chọn ít nhất một phiếu tạm ứng' }]}
          tooltip="Chọn một hoặc nhiều phiếu tạm ứng chưa hoàn ứng."
        >
          <Select
            mode="multiple"
            showSearch
            loading={loading}
            placeholder="Chọn một hoặc nhiều phiếu tạm ứng"
            optionFilterProp="label"
            options={(advances || []).map((a) => ({
              value: a.id,
              label: `${a.TransactionNode?.TransactionSEQ || ''} - ${a.Title || ''} (dư ${formatCurrency(Number(
                a.RemainingClearingAmount || 0,
              ))} đ)`,
            }))}
          />
        </Form.Item>
      </Col>
    </Row>
  );
}