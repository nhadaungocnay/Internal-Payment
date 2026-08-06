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
 * CONTRACT_INSTALLMENT — 1 hợp đồng = 1 Request gốc. Single-select.
 */
export function ContractInstallmentFields({ requests, loading }: Props) {
  return (
    <Row gutter={24}>
      <Col span={24}>
        <Form.Item
          name="RequestID"
          label="Tờ trình gốc hợp đồng"
          rules={[{ required: true, message: 'Chọn Request gốc của hợp đồng' }]}
          tooltip="Hệ thống tự tạo Hồ sơ Master cho hợp đồng nếu chưa tồn tại."
        >
          <Select
            showSearch
            loading={loading}
            placeholder="Chọn tờ trình hợp đồng"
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