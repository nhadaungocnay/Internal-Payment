'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Drawer, Timeline, Typography, Tag, Spin, Empty, Tabs, Button, Popover, Table, Modal } from 'antd';
import { SortAscendingOutlined, SortDescendingOutlined } from '@ant-design/icons';
import api from '@/lib/axios';

const { Text } = Typography;
const { TabPane } = Tabs;

interface ChangeLogDrawerProps {
  transactionId: string;
  isOpen: boolean;
  onClose: () => void;
  currentStatusName?: string;
  fieldLabels?: Record<string, string>;
}

export const ChangeLogDrawer: React.FC<ChangeLogDrawerProps> = ({ transactionId, isOpen, onClose, currentStatusName, fieldLabels }) => {
  const [loading, setLoading] = useState(false);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [workflowHistory, setWorkflowHistory] = useState<any[]>([]);

  const formatDateTime = useCallback((dateStr: string) => {
    const date = new Date(dateStr);
    // Format: HH:mm:ss DD/MM/YYYY — matched to the original dayjs format
    return date.toLocaleDateString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour12: false,
    });
  }, []);
  const [sortDesc, setSortDesc] = useState(true); // default newest first
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [currentDetails, setCurrentDetails] = useState<{oldData: any[], newData: any[], title: string}|null>(null);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [auditRes, wfRes] = await Promise.all([
          api.get(`/v1/transactions/${transactionId}/audit-logs`),
          api.get(`/v1/transactions/${transactionId}/history`)
        ]);
        
        if (auditRes.data.success) {
          setAuditLogs(auditRes.data.data);
        }
        
        if (wfRes.data) {
          setWorkflowHistory(wfRes.data);
        }
      } catch (err) {
        console.error('Failed to fetch logs', err);
      } finally {
        setLoading(false);
      }
    };

    if (isOpen && transactionId) {
      fetchData();
    }
  }, [isOpen, transactionId]);


  const renderChanges = (changesInput: any) => {
    let changes = changesInput;
    if (typeof changesInput === 'string') {
      try {
        changes = JSON.parse(changesInput);
      } catch (e) {
        return <div className="text-red-500 mt-2">Dữ liệu log không hợp lệ</div>;
      }
    }
    
    if (!Array.isArray(changes) || changes.length === 0) return null;
    return (
      <div className="mt-2 text-sm bg-gray-50 p-3 rounded border">
        {changes.map((c, i) => {
          // If the field is an array diff like "Chi tiết", we show a popover
          if (c.field?.includes('Chi tiết (Số lượng)')) {
            const content = (
              <div className="w-80 max-h-96 overflow-y-auto">
                <Text strong className="block mb-1">Dữ liệu cũ:</Text>
                <div className="mb-2 bg-gray-100 p-2 rounded">{c.oldValue || 'Trống'}</div>
                <Text strong className="block mb-1">Dữ liệu mới:</Text>
                <div className="bg-green-50 p-2 rounded">{c.newValue || 'Trống'}</div>
              </div>
            );
            return (
              <div key={i} className="mb-2 last:mb-0">
                <Popover content={content} title={c.field} trigger="click" placement="left">
                  <Button type="link" size="small" className="p-0 h-auto">
                    [🔗 Xem chi tiết (Số lượng)]
                  </Button>
                </Popover>
              </div>
            );
          }
          const displayField = fieldLabels?.[c.field] || c.field;
          const isCurrency = ['tiền', 'Amount', 'Price'].some(kw => displayField.toLowerCase().includes(kw.toLowerCase()));
          
          // Detect array diff
          const isJsonArray = (str: any) => {
            if (!str || typeof str !== 'string') return false;
            try { const p = JSON.parse(str); return Array.isArray(p); } catch { return false; }
          };
          const isArrayDiff = isJsonArray(c.oldValue) || isJsonArray(c.newValue);

          if (isArrayDiff) {
            return (
              <div key={i} className="mb-2 last:mb-0">
                <Button 
                  type="link" 
                  size="small" 
                  className="p-0 h-auto"
                  onClick={() => {
                    let oldData = [];
                    let newData = [];
                    try {
                      oldData = JSON.parse(c.oldValue || '[]');
                      newData = JSON.parse(c.newValue || '[]');
                    } catch(e) {}
                    setCurrentDetails({ oldData, newData, title: displayField });
                    setDetailsModalVisible(true);
                  }}
                >
                  <span>[🔗 Xem chi tiết {String(displayField)} thay đổi]</span>
                </Button>
              </div>
            );
          }

          const displayOld = c.oldValue !== null && c.oldValue !== undefined ? (isCurrency && !isNaN(Number(c.oldValue)) ? Number(c.oldValue).toLocaleString() : String(c.oldValue)) : 'Trống';
          const displayNew = c.newValue !== null && c.newValue !== undefined ? (isCurrency && !isNaN(Number(c.newValue)) ? Number(c.newValue).toLocaleString() : String(c.newValue)) : 'Trống';

          return (
            <div key={i} className="mb-2 last:mb-0">
              <Text strong className="mr-2">{displayField}:</Text>
              <Text delete type="secondary" className="mr-2">
                {displayOld}
              </Text>
              <span className="mx-1">→</span>
              <Text type="success">
                {displayNew}
              </Text>
            </div>
          );
        })}
      </div>
    );
  };

  const sortedAuditLogs = sortDesc ? [...auditLogs] : [...auditLogs].reverse();
  
  const groupedHistory: { status: string, items: any[] }[] = [];
  let currentGroup: { status: string, items: any[] } | null = null;

  workflowHistory.forEach(h => {
    const status = h.FromStatus?.StatusName || h.FromStatusName || h.ToStatus?.StatusName || h.ToStatusName || 'Bắt đầu';
    if (!currentGroup || currentGroup.status !== status) {
      currentGroup = { status, items: [] };
      groupedHistory.push(currentGroup);
    }
    
    const prev = currentGroup.items[currentGroup.items.length - 1];
    let isRedundant = false;
    if (prev && prev.ActionBy === h.ActionBy && Math.abs(new Date(h.ActionDate).getTime() - new Date(prev.ActionDate).getTime()) < 5000) {
      if ((h.ActionName === 'Từ chối' && prev.ActionName === 'TREE_VOTE_REJECT') ||
          (h.ActionName === 'Duyệt thông qua' && prev.ActionName === 'TREE_VOTE_APPROVE')) {
        isRedundant = true;
      }
    }
    
    if (!isRedundant) {
      currentGroup.items.push(h);
    }
  });

  let sortedWfHistoryGroups = [...groupedHistory];
  if (sortDesc) {
    sortedWfHistoryGroups = sortedWfHistoryGroups.reverse();
    sortedWfHistoryGroups.forEach(g => g.items.reverse());
  }

  const tab1Content = (
    <div className="pt-4">
      {sortDesc && (
        <div className="mb-6 bg-blue-50 border border-blue-200 p-3 rounded flex items-center justify-between">
          <Text strong className="text-blue-600">Trạng thái hiện tại:</Text>
          <Tag color="blue">{currentStatusName || 'N/A'}</Tag>
        </div>
      )}
      
      {sortedWfHistoryGroups.length === 0 ? (
        <Empty description="Chưa có tiến trình nào" />
      ) : (
        <Timeline
          items={sortedWfHistoryGroups.flatMap((group, gIdx) => {
            const items: any[] = [];
            items.push({
              key: `group-${gIdx}`,
              color: 'blue',
              dot: <div className="w-2 h-2 rounded-full border-2 border-blue-500 bg-white" />,
              children: (
                <div className="font-bold text-gray-800 mb-2 bg-gray-100 p-2 rounded inline-block">
                  Giai đoạn: {group.status}
                </div>
              )
            });

            group.items.forEach((h, i) => {
              items.push({
                key: `history-${gIdx}-${i}`,
                color: h.ActionName === 'Từ chối' || h.ActionName === 'TREE_VOTE_REJECT' ? 'red' : 'green',
                children: (
                  <div>
                    <div className="flex justify-between items-start mb-1">
                      <Text strong className={h.ActionName === 'Từ chối' || h.ActionName === 'TREE_VOTE_REJECT' ? 'text-red-600' : 'text-green-600'}>
                        {h.ActionName === 'TREE_VOTE_APPROVE' ? 'Đồng ý' : h.ActionName === 'TREE_VOTE_REJECT' ? 'Từ chối' : h.ActionName === 'Chuyển trạng thái' ? 'Khởi tạo giao dịch' : h.ActionName}
                      </Text>
                      <Text type="secondary" className="text-xs">
                        {formatDateTime(h.ActionDate)}
                      </Text>
                    </div>
                    <div>Bởi: <Text strong>{h.ActionByName || h.ActionBy}</Text></div>
                  </div>
                )
              });
            });
            return items;
          })}
        />
      )}
      
      {!sortDesc && (
        <div className="mt-6 bg-blue-50 border border-blue-200 p-3 rounded flex items-center justify-between">
          <Text strong className="text-blue-600">Trạng thái hiện tại:</Text>
          <Tag color="blue">{currentStatusName || 'N/A'}</Tag>
        </div>
      )}
    </div>
  );

  const tab2Content = (
    <div className="pt-4">
      {sortedAuditLogs.length === 0 ? (
        <Empty description="Chưa có lịch sử chỉnh sửa nào" />
      ) : (
        <Timeline
          items={sortedAuditLogs.map((log, i) => ({
            key: `audit-${i}`,
            color: 'purple',
            children: (
              <div>
                <div className="flex justify-between items-start mb-1">
                  <Text strong>{log.ActionByName || 'Hệ thống'}</Text>
                  <Text type="secondary" className="text-xs">
                    {formatDateTime(log.CreatedAt)}
                  </Text>
                </div>
                <Tag color="purple">{log.ActionType}</Tag>
                {renderChanges(log.ChangesJSON)}
              </div>
            )
          }))}
        />
      )}
    </div>
  );

  // Auto generate table columns from keys
  const getDynamicColumns = (dataArray: any[]) => {
    if (!dataArray || dataArray.length === 0) return [];
    const firstItem = dataArray[0] || {};
    return Object.keys(firstItem).map(key => {
      const isCurrency = ['tiền', 'Amount', 'Price', 'Đơn giá', 'Thành tiền'].some(kw => key.toLowerCase().includes(kw.toLowerCase()));
      return {
        title: key,
        dataIndex: key,
        render: (val: any) => (isCurrency && !isNaN(Number(val)) ? Number(val).toLocaleString() : val)
      };
    });
  };

  const currentColumns = currentDetails ? getDynamicColumns([...currentDetails.oldData, ...currentDetails.newData]) : [];

  return (
    <>
      <Drawer
        title={
          <div className="flex justify-between items-center w-full pr-8">
            <span>Nhật ký thay đổi</span>
            <Button 
              type="text" 
              icon={sortDesc ? <SortDescendingOutlined /> : <SortAscendingOutlined />} 
              onClick={() => setSortDesc(!sortDesc)}
            >
              Sắp xếp
            </Button>
          </div>
        }
        placement="right"
        styles={{ wrapper: { width: 480 } }}
        onClose={onClose}
        open={isOpen}
        destroyOnClose
      >
        {loading ? (
          <div className="flex justify-center p-10"><Spin /></div>
        ) : (
          <Tabs defaultActiveKey="1" items={[
            {
              key: '1',
              label: 'Tiến trình',
              children: tab1Content
            },
            {
              key: '2',
              label: 'Điều chỉnh',
              children: tab2Content
            }
          ]} />
        )}
      </Drawer>
      <Modal
        title={`Chi tiết ${currentDetails?.title || ''} thay đổi`}
        open={detailsModalVisible}
        onCancel={() => setDetailsModalVisible(false)}
        footer={null}
        width={1000}
      >
        {currentDetails && (
          <div>
            <Text strong className="block mb-2 text-lg text-red-500">Dữ liệu cũ:</Text>
            <Table
              dataSource={currentDetails.oldData}
              columns={currentColumns}
              rowKey={(r, i) => r.id || r.SEQ || i}
              pagination={false}
              size="small"
              bordered
              className="mb-4"
              scroll={{ x: 'max-content' }}
            />
            <Text strong className="block mb-2 text-lg text-green-500">Dữ liệu mới:</Text>
            <Table
              dataSource={currentDetails.newData}
              columns={currentColumns}
              rowKey={(r, i) => r.id || r.SEQ || i}
              pagination={false}
              size="small"
              bordered
              scroll={{ x: 'max-content' }}
            />
          </div>
        )}
      </Modal>
    </>
  );
};
