'use client';

import React from 'react';
import Select from 'antd/es/select';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import Form from 'antd/es/form';

import { DocumentOption } from '../../types';

interface Props {
  requests: DocumentOption[];
  loading?: boolean;
}

/**
 * ONE_OFF_PURCHASE — Multi-select: gom NHIỀU Request vào 1 phiếu thanh toán.
 * Stores selected request ids in a `Requests` form field (array of {RequestID}),
 * matching the backend CreatePaymentDto `Requests[]`.
 */
export function OneOffPurchaseFields({ requests, loading }: Props) {
  return (
    <Row gutter={24}>
      <Col span={24}>
        <Form.Item
          name="Requests"
          label="Các Tờ trình cần thanh toán (Multi-select)"
          rules={[{ required: true, message: 'Chọn ít nhất một Request' }]}
          tooltip="Gom nhiều Request vào 1 phiếu thanh toán. Nguồn tiền từng Request sẽ được chốt ở bước hạch toán."
        >
          <Select
            mode="multiple"
            showSearch
            loading={loading}
            placeholder="Chọn một hoặc nhiều tờ trình"
            optionFilterProp="label"
            options={(requests || []).map((r) => ({
              value: r.id,
              label: `${r.TransactionNode?.TransactionSEQ || ''} - ${r.Title || ''}`,
            }))}
          />
        </Form.Item>
      </Col>
    </Row>
  );
}