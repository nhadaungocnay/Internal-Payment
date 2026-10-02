'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Card, Button, Upload, Popconfirm, Spin, Tooltip, Empty } from 'antd';
import { message } from '@/lib/feedback';
import {
  PaperClipOutlined,
  UploadOutlined,
  DeleteOutlined,
  DownloadOutlined,
  FilePdfOutlined,
  FileExcelOutlined,
  FileWordOutlined,
  FileImageOutlined,
  FileOutlined,
  InboxOutlined,
} from '@ant-design/icons';
import { attachmentService, AttachmentItem } from '@/services/attachment.service';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

export interface AttachmentManagerProps {
  referenceModel: string;
  referenceId: string;
  canUpload?: boolean;
  canDelete?: boolean;
  maxSizeMb?: number;
  maxFiles?: number;
  allowedExts?: string[];
  className?: string;
  bordered?: boolean;
  showTitle?: boolean;
}

const DEFAULT_ALLOWED_EXTS = ['PDF', 'DOCX', 'XLSX', 'PNG', 'JPG', 'JPEG', 'XML'];
const DEFAULT_MAX_SIZE_MB = 10;
const DEFAULT_MAX_FILES = 20;

function formatFileSize(bytes: number): string {
  if (!bytes || bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function getFileIcon(extension: string) {
  const ext = (extension || '').toUpperCase();
  if (ext === 'PDF') return <FilePdfOutlined className="text-red-500 text-lg" />;
  if (['XLS', 'XLSX', 'CSV'].includes(ext)) return <FileExcelOutlined className="text-emerald-600 text-lg" />;
  if (['DOC', 'DOCX'].includes(ext)) return <FileWordOutlined className="text-blue-600 text-lg" />;
  if (['PNG', 'JPG', 'JPEG', 'GIF', 'WEBP'].includes(ext)) return <FileImageOutlined className="text-purple-500 text-lg" />;
  return <FileOutlined className="text-gray-400 text-lg" />;
}

export default function AttachmentManager({
  referenceModel,
  referenceId,
  canUpload = true,
  canDelete = true,
  maxSizeMb = DEFAULT_MAX_SIZE_MB,
  maxFiles = DEFAULT_MAX_FILES,
  allowedExts = DEFAULT_ALLOWED_EXTS,
  className = '',
  bordered = true,
  showTitle = true,
}: AttachmentManagerProps) {
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { formatDateTime } = useSystemFormatter();

  const fetchAttachments = useCallback(async () => {
    if (!referenceModel || !referenceId) return;
    setLoading(true);
    try {
      const data = await attachmentService.getAttachmentsByRef(referenceModel, referenceId);
      setAttachments(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Failed to load attachments:', err);
    } finally {
      setLoading(false);
    }
  }, [referenceModel, referenceId]);

  useEffect(() => {
    fetchAttachments();
  }, [fetchAttachments]);

  const handleCustomUpload = async (file: File) => {
    // 0. Check max files limit
    if (attachments.length >= maxFiles) {
      message.error(`Số lượng tệp đính kèm đã đạt giới hạn tối đa (${maxFiles} tệp).`);
      return Upload.LIST_IGNORE;
    }

    // 1. Check size
    const maxSizeBytes = maxSizeMb * 1024 * 1024;
    if (file.size > maxSizeBytes) {
      message.error(`Kích thước file vượt quá giới hạn cho phép (${maxSizeMb} MB).`);
      return Upload.LIST_IGNORE;
    }

    // 2. Check extension
    const nameParts = file.name.split('.');
    const ext = nameParts.length > 1 ? nameParts.pop()!.toUpperCase() : '';
    const upperAllowed = allowedExts.map((e) => e.toUpperCase());
    if (!upperAllowed.includes(ext)) {
      message.error(
        `Định dạng file .${ext.toLowerCase()} không được hỗ trợ. Định dạng hợp lệ: ${upperAllowed.join(', ')}.`,
      );
      return Upload.LIST_IGNORE;
    }

    setUploading(true);
    try {
      await attachmentService.uploadAttachment(file, referenceModel, referenceId);
      message.success(`Đã tải lên tệp: ${file.name}`);
      await fetchAttachments();
    } catch (err: any) {
      console.error('Upload failed:', err);
      const errMsg = err.response?.data?.message || 'Tải lên tệp đính kèm thất bại.';
      message.error(errMsg);
    } finally {
      setUploading(false);
    }

    return false; // Prevent Antd default upload
  };

  const isLimitReached = attachments.length >= maxFiles;

  const handleDownload = async (item: AttachmentItem) => {
    setDownloadingId(item.id);
    try {
      await attachmentService.downloadAttachment(item.id, item.FileName);
    } catch (err: any) {
      console.error('Download failed:', err);
      const errMsg = err.response?.data?.message || 'Không thể tải xuống tệp đính kèm.';
      message.error(errMsg);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDelete = async (item: AttachmentItem) => {
    setDeletingId(item.id);
    try {
      await attachmentService.deleteAttachment(item.id);
      message.success(`Đã xóa tệp: ${item.FileName}`);
      await fetchAttachments();
    } catch (err: any) {
      console.error('Delete failed:', err);
      const errMsg = err.response?.data?.message || 'Không thể xóa tệp đính kèm.';
      message.error(errMsg);
    } finally {
      setDeletingId(null);
    }
  };

  const content = (
    <Spin spinning={loading}>
      {/* Upload Dragger Zone if empty and can upload */}
      {attachments.length === 0 && canUpload ? (
        <div className="py-2">
          <Upload.Dragger
            beforeUpload={handleCustomUpload}
            showUploadList={false}
            multiple
            disabled={uploading || isLimitReached}
            className="bg-slate-50/50 hover:bg-blue-50/30 border-dashed border-gray-300 rounded-lg p-3 transition-colors"
          >
            <p className="ant-upload-drag-icon text-blue-500 mb-1">
              <InboxOutlined className="text-2xl" />
            </p>
            <p className="text-xs font-medium text-gray-700 mb-0.5">
              Kéo thả tệp vào đây hoặc nhấn để tải lên
            </p>
            <p className="text-[11px] text-gray-400">
              Hỗ trợ {allowedExts.join(', ')} (tối đa {maxSizeMb}MB)
            </p>
          </Upload.Dragger>
        </div>
      ) : (
        <div 
          className="flex flex-col gap-2 max-h-[360px] overflow-y-auto pr-1.5 scrollbar-thin"
          style={{
            scrollbarWidth: 'thin',
            scrollbarColor: '#cbd5e1 #f1f5f9',
          }}
        >
          {attachments.map((item) => {
            const isDeleting = deletingId === item.id;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between p-2 rounded-lg border border-gray-150 bg-slate-50/60 hover:bg-slate-50 transition-colors text-xs gap-2"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <div className="flex-shrink-0">{getFileIcon(item.FileExtension)}</div>
                  <div className="min-w-0 flex-1">
                    <Tooltip title={item.FileName}>
                      <div className="font-medium text-gray-800 truncate">
                        {item.FileName}
                      </div>
                    </Tooltip>
                    <div className="text-[10px] text-gray-400 flex items-center gap-1.5 mt-0.5">
                      <span>{formatFileSize(item.FileSize)}</span>
                      <span>•</span>
                      <span>{item.CreatedAt ? formatDateTime(item.CreatedAt) : ''}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 flex-shrink-0">
                  <Tooltip title="Tải xuống">
                    <Button
                      type="text"
                      size="small"
                      icon={<DownloadOutlined className="text-xs" />}
                      onClick={() => handleDownload(item)}
                      className="h-6 w-6 min-w-0 p-0 flex items-center justify-center text-gray-500 hover:text-blue-600"
                    />
                  </Tooltip>

                  {canDelete && (
                    <Popconfirm
                      title="Xác nhận xóa tệp"
                      description={`Bạn có chắc muốn xóa tệp "${item.FileName}"?`}
                      onConfirm={() => handleDelete(item)}
                      okText="Xóa"
                      cancelText="Hủy"
                      okButtonProps={{ danger: true, size: 'small' }}
                      cancelButtonProps={{ size: 'small' }}
                    >
                      <Tooltip title="Xóa tệp">
                        <Button
                          type="text"
                          size="small"
                          danger
                          loading={isDeleting}
                          icon={<DeleteOutlined className="text-xs" />}
                          className="h-6 w-6 min-w-0 p-0 flex items-center justify-center text-gray-400 hover:text-red-500"
                        />
                      </Tooltip>
                    </Popconfirm>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload button footer if not empty and can upload */}
      {attachments.length > 0 && canUpload && (
        <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between">
          <span className="text-[11px] text-gray-400">
            {attachments.length}/{maxFiles} tệp đã tải
          </span>
          <Upload
            beforeUpload={handleCustomUpload}
            showUploadList={false}
            multiple
            disabled={uploading || isLimitReached}
          >
            <Button
              type="dashed"
              size="small"
              icon={<UploadOutlined />}
              loading={uploading}
              disabled={isLimitReached}
              className="text-xs"
            >
              Thêm tệp
            </Button>
          </Upload>
        </div>
      )}
    </Spin>
  );

  if (!bordered) {
    return <div className={className}>{content}</div>;
  }

  return (
    <Card
      title={
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
            <PaperClipOutlined className="text-blue-500" />
            <span>Tệp đính kèm ({attachments.length}/{maxFiles})</span>
          </div>
          {canUpload && (
            <Tooltip title={isLimitReached ? `Đã đạt giới hạn tối đa (${maxFiles} tệp)` : undefined}>
              <div>
                <Upload
                  beforeUpload={handleCustomUpload}
                  showUploadList={false}
                  multiple
                  disabled={uploading || isLimitReached}
                >
                  <Button
                    type="primary"
                    size="small"
                    icon={<UploadOutlined />}
                    loading={uploading}
                    disabled={isLimitReached}
                    className="bg-blue-600 hover:bg-blue-500 text-xs"
                  >
                    Tải lên
                  </Button>
                </Upload>
              </div>
            </Tooltip>
          )}
        </div>
      }
      size="small"
      className={`shadow-sm rounded-lg border border-gray-200 bg-white ${className}`}
    >
      {content}
    </Card>
  );
}
