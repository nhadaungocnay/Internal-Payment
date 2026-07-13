import React, { useState, useEffect } from 'react';
import { Drawer, Timeline, Typography, Tag, Spin, Empty, Tabs, Button, Popover, Table, Modal } from 'antd';
import { SortAscendingOutlined, SortDescendingOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '@/lib/axios';

const { Text } = Typography;
const { TabPane } = Tabs;

interface ChangeLogDrawerProps {
  transactionId: string;
  isOpen: boolean;
  onClose: () => void;
  currentStatusName?: string;
}

export const ChangeLogDrawer: React.FC<ChangeLogDrawerProps> = ({ transactionId, isOpen, onClose, currentStatusName }) => {
  const [loading, setLoading] = useState(false);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [workflowHistory, setWorkflowHistory] = useState<any[]>([]);
  const [sortDesc, setSortDesc] = useState(true); // default newest first
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [currentDetails, setCurrentDetails] = useState<{oldData: any[], newData: any[]}|null>(null);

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


  const renderChanges = (changes: any[]) => {
    if (!changes || changes.length === 0) return null;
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

          if (c.field?.includes('Chi tiết hàng hoá')) {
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
                    setCurrentDetails({ oldData, newData });
                    setDetailsModalVisible(true);
                  }}
                >
                  [🔗 Xem chi tiết hàng hoá thay đổi]
                </Button>
              </div>
            );
          }
          
          const FIELD_LABELS: Record<string, string> = {
            Title: 'Tiêu đề / Lý do',
            RequesterID: 'Người đề nghị',
            DepartmentID: 'Phòng ban',
            BudgetPeriodID: 'Nguồn ngân sách',
            ApprovalTreeID: 'Cây phê duyệt',
            BuyerID: 'Người mua hàng',
            TotalAmount: 'Tổng tiền',
          };
          const displayField = FIELD_LABELS[c.field] || c.field;
          const isCurrency = displayField === 'Tổng tiền';
          const displayOld = c.oldValue !== null && c.oldValue !== undefined ? (isCurrency ? Number(c.oldValue).toLocaleString() : String(c.oldValue)) : 'Trống';
          const displayNew = c.newValue !== null && c.newValue !== undefined ? (isCurrency ? Number(c.newValue).toLocaleString() : String(c.newValue)) : 'Trống';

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
    if (prev && prev.ActionBy === h.ActionBy && dayjs(h.ActionDate).diff(dayjs(prev.ActionDate), 'second') < 5) {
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
                color: h.ActionName === 'Từ chối' || h.ActionName === 'TREE_VOTE_REJECT' ? 'red' : 'green',
                children: (
                  <div key={`${gIdx}-${i}`}>
                    <div className="flex justify-between items-start mb-1">
                      <Text strong className={h.ActionName === 'Từ chối' || h.ActionName === 'TREE_VOTE_REJECT' ? 'text-red-600' : 'text-green-600'}>
                        {h.ActionName === 'TREE_VOTE_APPROVE' ? 'Đồng ý' : h.ActionName === 'TREE_VOTE_REJECT' ? 'Từ chối' : h.ActionName === 'Chuyển trạng thái' ? 'Khởi tạo giao dịch' : h.ActionName}
                      </Text>
                      <Text type="secondary" className="text-xs">
                        {dayjs(h.ActionDate).format('HH:mm:ss DD/MM/YYYY')}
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
            color: 'purple',
            children: (
              <div key={i}>
                <div className="flex justify-between items-start mb-1">
                  <Text strong>{log.ActionByName || 'Hệ thống'}</Text>
                  <Text type="secondary" className="text-xs">
                    {dayjs(log.CreatedAt).format('HH:mm:ss DD/MM/YYYY')}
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

  const detailColumns = [
    { title: '#', dataIndex: 'SEQ', width: 50 },
    { title: 'Sản phẩm', dataIndex: 'ProductName', width: 200 },
    { title: 'Hạng mục chi phí', dataIndex: 'ExpenseName', width: 150 },
    { title: 'Diễn giải', dataIndex: 'Description', width: 150 },
    { title: 'ĐVT', dataIndex: 'UnitName', width: 80 },
    { title: 'Đơn giá', dataIndex: 'Price', render: (val: number) => val?.toLocaleString(), width: 100 },
    { title: 'SL', dataIndex: 'Quantity', width: 80 },
    { title: 'Thành tiền', dataIndex: 'Amount', render: (val: number) => val?.toLocaleString(), width: 120 },
  ];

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
        width={480}
        onClose={onClose}
        open={isOpen}
        destroyOnClose
      >
        {loading ? (
          <div className="flex justify-center p-10"><Spin /></div>
        ) : (
          <Tabs defaultActiveKey="1">
            <TabPane tab="Tiến trình" key="1">
              {tab1Content}
            </TabPane>
            <TabPane tab="Điều chỉnh" key="2">
              {tab2Content}
            </TabPane>
          </Tabs>
        )}
      </Drawer>
      <Modal
        title="Chi tiết hàng hoá thay đổi"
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
              columns={detailColumns}
              rowKey="SEQ"
              pagination={false}
              size="small"
              bordered
              className="mb-4"
            />
            <Text strong className="block mb-2 text-lg text-green-500">Dữ liệu mới:</Text>
            <Table
              dataSource={currentDetails.newData}
              columns={detailColumns}
              rowKey="SEQ"
              pagination={false}
              size="small"
              bordered
            />
          </div>
        )}
      </Modal>
    </>
  );
};
