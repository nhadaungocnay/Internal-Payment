import React from 'react';
import { Modal, Table, Empty } from 'antd';

interface DataComparisonModalProps {
  open: boolean;
  onClose: () => void;
  oldData?: any[];
  newData?: any[];
}

export default function DataComparisonModal({ open, onClose, oldData = [], newData = [] }: DataComparisonModalProps) {
  const columns = [
    { title: 'SEQ', dataIndex: 'seq', key: 'seq', width: 60 },
    { title: 'ProductName', dataIndex: 'product', key: 'product' },
    { title: 'ExpenseName', dataIndex: 'expense', key: 'expense' },
    { title: 'Description', dataIndex: 'desc', key: 'desc' },
    { title: 'UnitName', dataIndex: 'unit', key: 'unit' },
    { title: 'Price', dataIndex: 'price', key: 'price' },
    { title: 'Quantity', dataIndex: 'qty', key: 'qty' },
    { title: 'Amount', dataIndex: 'amount', key: 'amount' },
  ];

  return (
    <Modal
      title="Chi tiết Chi tiết hàng hoá thay đổi"
      open={open}
      onCancel={onClose}
      footer={null}
      width={1000}
      centered
    >
      <div className="space-y-6 pt-4">
        <div>
          <div className="font-bold text-gray-800 mb-2">Dữ liệu cũ:</div>
          {oldData.length === 0 ? (
             <div className="border border-gray-200 rounded p-8">
               <Empty description="No data" image={Empty.PRESENTED_IMAGE_SIMPLE} />
             </div>
          ) : (
             <Table 
               columns={columns} 
               dataSource={oldData} 
               pagination={false} 
               size="middle" 
               bordered
             />
          )}
        </div>
        
        <div>
          <div className="font-bold text-gray-800 mb-2">Dữ liệu mới:</div>
          <Table 
            columns={columns} 
            dataSource={newData.length ? newData : [
              { key: '1', seq: '1', product: 'Laptop Dell XPS 13', expense: 'Chi phí Laptop nhân viên', desc: '1123', unit: 'Cái / Chiếc', price: '10,010,010', qty: '2', amount: '20,020,020' }
            ]} 
            pagination={false} 
            size="middle" 
            bordered
          />
        </div>
      </div>
    </Modal>
  );
}
