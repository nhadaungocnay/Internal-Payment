import React from 'react';
import { Modal, Table, Button, Space, Typography, Tag } from 'antd';

const { Text } = Typography;

interface ReviewRow {
  payload: any;
  isValid: boolean;
  errors: string[];
  originalData?: any;
}

interface ImportReviewModalProps {
  open: boolean;
  model: string;
  data: ReviewRow[];
  onCancel: () => void;
  onConfirm: (validRows: any[]) => void;
  loading?: boolean;
}

export const ImportReviewModal: React.FC<ImportReviewModalProps> = ({
  open,
  model,
  data,
  onCancel,
  onConfirm,
  loading = false,
}) => {
  // Ưu tiên hiển thị các dòng lỗi (isValid = false) lên đầu trang
  const sortedData = [...data].sort((a, b) => {
    if (a.isValid === b.isValid) return 0;
    return a.isValid ? 1 : -1;
  });

  const validRows = sortedData.filter((r) => r.isValid);
  const invalidRows = sortedData.filter((r) => !r.isValid);

  // Auto-generate columns based on the payload of the first item (or just show JSON for simplicity, but a Table is better)
  const columns: any[] = [];
  if (sortedData.length > 0) {
    const samplePayload = sortedData[0].originalData || sortedData[0].payload;
    const keys = Object.keys(samplePayload);
    keys.forEach((key) => {
      columns.push({
        title: key,
        dataIndex: ['originalData', key], // Fallback to originalData to show what was parsed
        render: (text: any, record: any) => {
           // if originalData missing, use payload
           const val = record.originalData ? record.originalData[key] : record.payload[key];
           return typeof val === 'boolean' ? (val ? 'TRUE' : 'FALSE') : val;
        }
      });
    });
    
    columns.push({
      title: 'Status',
      key: 'status',
      render: (_: any, record: ReviewRow) => {
        if (record.isValid) return <Tag color="success">Valid</Tag>;
        return (
          <div style={{ color: 'red' }}>
            <Tag color="error">Invalid</Tag>
            <ul style={{ paddingLeft: 20, margin: 0 }}>
              {record.errors.map((e, i) => (
                <li key={i}><Text type="danger">{e}</Text></li>
              ))}
            </ul>
          </div>
        );
      },
    });
  }

  return (
    <Modal
      title={`Review Import: ${model}`}
      open={open}
      onCancel={onCancel}
      width={1000}
      footer={[
        <Button key="cancel" onClick={onCancel}>
          Hủy
        </Button>,
        <Button
          key="submit"
          type="primary"
          loading={loading}
          onClick={() => onConfirm(validRows)}
          disabled={validRows.length === 0}
        >
          {`Import ${validRows.length} dòng hợp lệ`}
        </Button>,
      ]}
    >
      <div style={{ marginBottom: 16 }}>
        <Space>
          <Text strong>Tổng cộng: {data.length}</Text>
          <Text type="success">Hợp lệ: {validRows.length}</Text>
          <Text type="danger">Lỗi: {invalidRows.length}</Text>
        </Space>
      </div>
      <Table
        dataSource={sortedData}
        columns={columns}
        rowKey={(_, index) => index?.toString() || Math.random().toString()}
        pagination={{ defaultPageSize: 10, showSizeChanger: true }}
        scroll={{ x: 'max-content', y: 450 }}
        rowClassName={(record) => (!record.isValid ? 'bg-red-50' : '')}
      />
    </Modal>
  );
};
