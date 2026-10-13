'use client';

import React from 'react';
import { Modal, Tabs, Form, Select, Input } from 'antd';

interface CreateStatusModalProps {
  open: boolean;
  onOk: () => void;
  onCancel: () => void;
  activeMode: 'existing' | 'new';
  setActiveMode: (mode: 'existing' | 'new') => void;
  form: any;
  statusList: any[];
  categories: any[];
  nodes: any[];
}

export const CreateStatusModal: React.FC<CreateStatusModalProps> = ({
  open,
  onOk,
  onCancel,
  activeMode,
  setActiveMode,
  form,
  statusList,
  categories,
  nodes,
}) => {
  return (
      <Modal
        title="Add Status to Workflow"
        open={open}
        onOk={onOk}
        onCancel={onCancel}
        destroyOnHidden
      >
        <Tabs 
          activeKey={activeMode} 
          onChange={(key: any) => setActiveMode(key)}
          items={[
            {
              key: 'existing',
              label: 'Add Existing Status',
              children: (
                <Form form={form} layout="vertical">
                  <Form.Item name="existingStatusId" label="Select Status" rules={[{ required: activeMode === 'existing' }]}>
                    <Select 
                      showSearch
                      optionFilterProp="label"
                      placeholder="Search and select a status" 
                      options={statusList.map(s => ({ label: s.StatusName, value: s.id }))} 
                    />
                  </Form.Item>
                </Form>
              )
            },
            {
              key: 'new',
              label: 'Create New Status',
              children: (
                <Form form={form} layout="vertical">
                  <Form.Item name="StatusCode" label="Mã Trạng thái" rules={[{ required: activeMode === 'new' }]}>
                    <Input placeholder="e.g. REJECTED" />
                  </Form.Item>
                  <Form.Item name="StatusName" label="Status Name" rules={[{ required: activeMode === 'new' }]}>
                    <Input placeholder="e.g. Từ chối" />
                  </Form.Item>
                  <Form.Item name="CategoryID" label="Category (Nhóm màu)">
                    <Select
                      placeholder="Chọn nhóm màu"
                      options={categories.map((c: any) => ({
                        label: c.CategoryName,
                        value: c.id
                      }))}
                      allowClear
                    />
                  </Form.Item>
                </Form>
              )
            }
          ]}
        />
      </Modal>

  );
};