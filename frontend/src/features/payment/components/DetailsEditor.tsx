'use client';

import React from 'react';
import Form from 'antd/es/form';
import Input from 'antd/es/input';
import Select from 'antd/es/select';
import Button from 'antd/es/button';
import Row from 'antd/es/row';
import Col from 'antd/es/col';
import InputNumber from 'antd/es/input-number';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';

interface ExpenseOption {
  id: string;
  ExpenseName?: string;
  Name?: string;
}

interface Props {
  expenses: ExpenseOption[];
  expenseLoading?: boolean;
}

/**
 * Chi tiết thanh toán (Payment Details — grid) per requirement §3.
 * Columns: Danh mục chi phí (ExpenseName), Diễn giải, Mã CP (auto), Số tiền.
 * Emits `Details: [{Description, EmployeeAmount}]`.
 * // [DEBT]: ExpenseID captured but not persisted — backend PaymentDetail has no
 * // ExpenseID column yet. Add column + Mã CP / Kế toán ghi columns when the
 * // accountant-posting step is built (TASK-PAY-UI).
 */
export function DetailsEditor({ expenses, expenseLoading }: Props) {
  const numberFormat = (value: number | string | undefined) =>
    `${value ?? ''}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

  const numberParse = (value: string | undefined) =>
    (value || '').replace(/\$\s?|(,*)/g, '');

  return (
    <Form.List name="Details">
      {(fields, { add, remove }) => (
        <>
          <Row gutter={8} className="font-semibold text-gray-600 mb-2 px-2 hidden md:flex">
            <Col span={7}>Danh mục chi phí</Col>
            <Col span={7}>Diễn giải</Col>
            <Col span={8}>Số tiền (VNĐ)</Col>
            <Col span={2}></Col>
          </Row>

          {fields.map(({ key, name, ...restField }) => (
            <Row gutter={8} key={key} className="mb-2 items-start">
              <Col xs={24} md={7} className="mb-2 md:mb-0">
                <Form.Item {...restField} name={[name, 'ExpenseID']} className="mb-0">
                  <Select
                    showSearch
                    loading={expenseLoading}
                    placeholder="Danh mục chi phí"
                    optionFilterProp="label"
                    options={(expenses || []).map((e) => ({
                      value: e.id,
                      label: e.ExpenseName || e.Name || '—',
                    }))}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={7} className="mb-2 md:mb-0">
                <Form.Item {...restField} name={[name, 'Description']} className="mb-0">
                  <Input placeholder="Diễn giải chi tiết" />
                </Form.Item>
              </Col>
              <Col xs={24} md={8} className="mb-2 md:mb-0">
                <Form.Item
                  {...restField}
                  name={[name, 'EmployeeAmount']}
                  className="mb-0"
                  rules={[{ required: true, message: 'Nhập số tiền' }]}
                >
                  <InputNumber
                    className="w-full"
                    style={{ width: '100%' }}
                    formatter={numberFormat}
                    parser={numberParse}
                    placeholder="Số tiền"
                    min={0}
                  />
                </Form.Item>
              </Col>
              <Col xs={24} md={2} className="flex justify-end items-center">
                <Button type="text" danger icon={<DeleteOutlined />} onClick={() => remove(name)} />
              </Col>
            </Row>
          ))}

          <Button type="dashed" onClick={() => add({})} icon={<PlusOutlined />} block className="mt-2">
            Thêm dòng chi tiết
          </Button>
        </>
      )}
    </Form.List>
  );
}