'use client';
import React, { useEffect, useState } from 'react';
import { Spin, Card, Tag, Timeline } from 'antd';
import { DeploymentUnitOutlined } from '@ant-design/icons';
import api from '@/lib/axios';

interface Props {
  transactionId: string;
}

export default function TransactionGraph({ transactionId }: Props) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (transactionId) fetchGraph();
  }, [transactionId]);

  const fetchGraph = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/v1/transactions/${transactionId}/related`);
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <Spin />;
  if (!data) return null;

  return (
    <Card title={<><DeploymentUnitOutlined /> Sơ đồ dòng tiền (DAG)</>}>
      <div style={{ padding: '20px' }}>
        <Timeline mode="left">
          {data.upstream?.map((node: any) => (
            <Timeline.Item key={node.id} color="blue">
              <div style={{ marginBottom: 4 }}>
                <strong>{node.TransactionSEQ}</strong> - {node.Title}
              </div>
              <Tag color="blue">{node.TransactionTypeName}</Tag>
              <Tag>{node.StatusName}</Tag>
              <div style={{ fontSize: '12px', color: '#888' }}>Upstream (Nguồn)</div>
            </Timeline.Item>
          ))}
          
          <Timeline.Item color="green" style={{ fontSize: '16px', fontWeight: 'bold' }}>
            [Current] Giao dịch hiện tại
          </Timeline.Item>

          {data.downstream?.map((node: any) => (
            <Timeline.Item key={node.id} color="red">
              <div style={{ marginBottom: 4 }}>
                <strong>{node.TransactionSEQ}</strong> - {node.Title}
              </div>
              <Tag color="red">{node.TransactionTypeName}</Tag>
              <Tag>{node.StatusName}</Tag>
              <div style={{ fontSize: '12px', color: '#888' }}>Downstream (Đích)</div>
            </Timeline.Item>
          ))}
        </Timeline>
      </div>
    </Card>
  );
}
