'use client';

import React from 'react';
import { Modal, Form, Select, Input } from 'antd';

interface CreateTransitionModalProps {
  open: boolean;
  onOk: () => void;
  onCancel: () => void;
  form: any;
  nodes: any[];
}

export const CreateTransitionModal: React.FC<CreateTransitionModalProps> = ({ open, onOk, onCancel, form, nodes }) => {
  return (
      <Modal
        title="Create transition"
        open={open}
        onOk={onOk}
        onCancel={onCancel}
        destroyOnHidden
      >
        <p className="text-gray-500 text-sm mb-4">A transition connects two statuses together. You can select multiple 'from' statuses to point to the same 'to' status.</p>
        <Form form={form} layout="vertical">
          <Form.Item name="fromStatuses" label="From statuses" rules={[{ required: true }]}>
            <Select 
              mode="multiple" 
              placeholder="Select statuses" 
              options={nodes.map(n => ({ label: n.data.label, value: n.id }))} 
            />
          </Form.Item>
          <Form.Item name="toStatus" label="To status" rules={[{ required: true }]}>
            <Select 
              placeholder="Select status" 
              options={nodes.map(n => ({ label: n.data.label, value: n.id }))} 
            />
          </Form.Item>
          <Form.Item name="name" label="Name (Optional)">
            <Input placeholder="e.g. Any status moving to 'Done'" />
          </Form.Item>
        </Form>
      </Modal>

  );
};