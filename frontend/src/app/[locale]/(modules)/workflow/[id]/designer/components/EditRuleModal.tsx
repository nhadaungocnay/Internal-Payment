'use client';

import React from 'react';
import { Modal, Form, Select, Input } from 'antd';

interface EditRuleModalProps {
  open: boolean;
  onOk: () => void;
  onCancel: () => void;
  editingRule: any;
  form: any;
  notificationEvents: any[];
}

export const EditRuleModal: React.FC<EditRuleModalProps> = ({ open, onOk, onCancel, editingRule, form, notificationEvents }) => {
  return (
      <Modal
        title="Edit rule properties"
        open={open}
        onOk={onOk}
        onCancel={onCancel}
        destroyOnHidden
      >
        <div className="mb-4 text-sm text-gray-600">
          Chỉnh sửa cấu hình cho <b>{editingRule?.script?.ScriptName}</b>:
        </div>
        
        {editingRule?.script?.ScriptCode === 'ASSIGN_TO_FIELD' ? (
          <Form form={form} layout="vertical">
            <Form.Item name="sourceEntity" label="Đối tượng chứa chức danh (VD: Request, Advance, Payment, Budget)" rules={[{ required: true }]}>
              <Select options={[
                { value: 'Request', label: 'Request' },
                { value: 'Advance', label: 'Advance' },
                { value: 'Payment', label: 'Payment' },
                { value: 'Budget', label: 'Budget' }
              ]} />
            </Form.Item>
            <Form.Item name="fieldName" label="Tên trường chứa ID người xử lý (VD: BuyerID, AccountantID)" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
          </Form>
        ) : editingRule?.script?.ScriptCode === 'APPROVAL_TRANSITION' ? (
          <Form form={form} layout="vertical">
            <Form.Item name="ApprovalTreeTypeCode" label="Mã cây phê duyệt" rules={[{ required: true }]}>
              <Select options={[
                { value: 'DEPARTMENT', label: 'DEPARTMENT (Theo phòng ban)' },
                { value: 'ACCOUNTING_COST', label: 'ACCOUNTING_COST (Kế toán chi phí)' },
                { value: 'ACCOUNTING_PAYMENT', label: 'ACCOUNTING_PAYMENT (Kế toán thanh toán)' }
              ]} />
            </Form.Item>
          </Form>
        ) : editingRule?.script?.ScriptCode === 'NOTIFICATION_EVENT' || editingRule?.script?.ScriptCode === 'FIRE_EVENT' ? (
          <Form form={form} layout="vertical">
            <Form.Item 
              name="EventCode" 
              label="Sự kiện Thông báo (Notification Event)" 
              rules={[{ required: true, message: 'Vui lòng chọn sự kiện cần kích hoạt' }]}
              extra="Sự kiện này sẽ phát tín hiệu ra hệ thống để khớp với Bộ quy tắc thông báo (Notification Scheme)."
            >
              <Select 
                showSearch 
                placeholder="Chọn sự kiện thông báo"
                optionFilterProp="label"
                options={notificationEvents.map((ev: any) => ({
                  value: ev.EventCode,
                  label: `${ev.EventName} (${ev.EventCode}) - [${ev.EventType || 'CUSTOM'}]`,
                }))}
              />
            </Form.Item>
          </Form>
        ) : (
          <Form form={form} layout="vertical">
            <Form.Item name="rawJson" label="Cấu hình JSON (Raw)">
              <Input.TextArea rows={10} className="font-mono text-sm bg-gray-50" />
            </Form.Item>
          </Form>
        )}
      </Modal>
  );
};