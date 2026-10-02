import React, { useState } from 'react';
import { Button, Space, Upload } from 'antd';
import { message } from '@/lib/feedback';
import { DownloadOutlined, UploadOutlined, FileExcelOutlined } from '@ant-design/icons';
import api from '@/lib/axios';
import { ImportReviewModal } from './ImportReviewModal';

interface ExcelToolbarProps {
  model: string;
  onImportSuccess?: () => void;
}

export const ExcelToolbar: React.FC<ExcelToolbarProps> = ({ model, onImportSuccess }) => {
  const [uploading, setUploading] = useState(false);
  const [reviewData, setReviewData] = useState<any[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const handleDownload = async (type: 'template' | 'export') => {
    try {
      const response = await api.get(`/excel/${type}/${model}`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${model}_${type}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error: any) {
      console.error(error);
      const msg = error.response ? await error.response.data.text() : error.message;
      message.error(`Failed to download ${type}: ${msg}`);
    }
  };

  const uploadProps = {
    name: 'file',
    customRequest: async (options: any) => {
      const { file, onSuccess, onError } = options;
      const formData = new FormData();
      formData.append('file', file);
      setUploading(true);
      try {
        const res = await api.post(`/excel/import/${model}/validate`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        setReviewData(res.data);
        setModalOpen(true);
        onSuccess("ok");
      } catch (error: any) {
        message.error(`Validate failed: ${error.response?.data?.message || error.message}`);
        onError(error);
      } finally {
        setUploading(false);
      }
    },
    showUploadList: false,
    accept: ".xlsx"
  };

  const handleConfirm = async (validRows: any[]) => {
    setConfirming(true);
    try {
      const res = await api.post(`/excel/import/${model}/confirm`, { validRows });
      message.success(`Imported successfully. Success: ${res.data.successCount}, Error: ${res.data.errorCount}`);
      setModalOpen(false);
      if (onImportSuccess) onImportSuccess();
    } catch (error: any) {
      message.error(`Confirm failed: ${error.response?.data?.message || error.message}`);
    } finally {
      setConfirming(false);
    }
  };

  return (
    <>
      <Space>
        <Button icon={<FileExcelOutlined />} onClick={() => handleDownload('template')}>
          Download Template
        </Button>
        <Button icon={<DownloadOutlined />} onClick={() => handleDownload('export')}>
          Export Data
        </Button>
        <Upload {...uploadProps}>
          <Button icon={<UploadOutlined />} loading={uploading}>
            Import Data
          </Button>
        </Upload>
      </Space>
      
      <ImportReviewModal
        open={modalOpen}
        model={model}
        data={reviewData}
        onCancel={() => setModalOpen(false)}
        onConfirm={handleConfirm}
        loading={confirming}
      />
    </>
  );
};
