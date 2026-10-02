'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { Card, Button, Mentions, Popconfirm, Spin, Tooltip, Avatar, Empty } from 'antd';
import { message } from '@/lib/feedback';
import {
  MessageOutlined,
  SendOutlined,
  DeleteOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { commentService, CommentItem } from '@/services/comment.service';
import { apiClient } from '@/lib/axios';
import { useAuthStore } from '@/store/useAuthStore';
import { useSystemFormatter } from '@/hooks/useSystemFormatter';

export interface WatcherOption {
  id?: string;
  UserID?: string;
  Username?: string;
  EmployeeName?: string;
  name?: string;
}

export interface CommentBoxProps {
  referenceModel: string;
  referenceId: string;
  watchers?: WatcherOption[];
  currentUser?: {
    id?: string;
    userId?: string;
    role?: string;
    roles?: string[];
    [key: string]: any;
  } | null;
  className?: string;
  bordered?: boolean;
}

export default function CommentBox({
  referenceModel,
  referenceId,
  watchers = [],
  currentUser: propUser,
  className = '',
  bordered = true,
}: CommentBoxProps) {
  const storeUser = useAuthStore((state) => state.user);
  const currentUser = propUser || storeUser;

  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [text, setText] = useState('');

  const { formatDateTime } = useSystemFormatter();

  const currentUserId = currentUser?.id || currentUser?.userId;
  const isAdmin =
    currentUser?.role === 'ADMIN' ||
    (Array.isArray(currentUser?.roles) && currentUser.roles.includes('ADMIN'));

  const [internalWatchers, setInternalWatchers] = useState<WatcherOption[]>([]);
  const effectiveWatchers = (watchers && watchers.length > 0) ? watchers : internalWatchers;

  const fetchWatchers = useCallback(async () => {
    if (!referenceId) return;
    try {
      // If referenceModel is Transaction or default, fetch transaction watchers
      const endpoint = referenceModel === 'Transaction' || !referenceModel
        ? `/v1/transactions/${referenceId}/watchers`
        : `/v1/transactions/${referenceId}/watchers`;
      const res = await apiClient.get(endpoint);
      if (Array.isArray(res.data)) {
        setInternalWatchers(res.data);
      }
    } catch (e) {
      // Fallback silently if watchers endpoint fails
    }
  }, [referenceModel, referenceId]);

  useEffect(() => {
    if (!watchers || watchers.length === 0) {
      fetchWatchers();
    }
  }, [referenceId, fetchWatchers]);

  const fetchComments = useCallback(async () => {
    if (!referenceModel || !referenceId) return;
    setLoading(true);
    try {
      const data = await commentService.getComments(referenceModel, referenceId);
      setComments(Array.isArray(data) ? data : []);
    } catch (err: any) {
      console.error('Failed to load comments:', err);
    } finally {
      setLoading(false);
    }
  }, [referenceModel, referenceId]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  // Build mention options from effective watchers
  const mentionOptions = (effectiveWatchers || []).map((w) => {
    const rawVal = w.Username || w.name || w.EmployeeName || w.UserID || w.id || '';
    const label = w.EmployeeName || w.Username || w.name || 'Người dùng';
    const cleanVal = rawVal.replace(/\s+/g, '_');
    return {
      value: cleanVal,
      label: `${label}${w.Username ? ` (@${w.Username})` : ''}`,
      userId: w.UserID || w.id,
    };
  });

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed) return;

    // Detect mentioned users
    const mentionedUserIds: string[] = [];
    mentionOptions.forEach((opt) => {
      if (opt.userId && (trimmed.includes(`@${opt.value}`) || trimmed.includes(`@${opt.label}`))) {
        if (!mentionedUserIds.includes(opt.userId)) {
          mentionedUserIds.push(opt.userId);
        }
      }
    });

    setSubmitting(true);
    try {
      await commentService.createComment({
        Content: trimmed,
        ReferenceModel: referenceModel,
        ReferenceID: referenceId,
        Mentions: mentionedUserIds.length > 0 ? mentionedUserIds : undefined,
      });
      message.success('Đã gửi bình luận');
      setText('');
      await fetchComments();
    } catch (err: any) {
      console.error('Failed to send comment:', err);
      const errMsg = err.response?.data?.message || 'Không thể gửi bình luận.';
      message.error(errMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    setDeletingId(commentId);
    try {
      await commentService.deleteComment(commentId);
      message.success('Đã xóa bình luận');
      await fetchComments();
    } catch (err: any) {
      console.error('Failed to delete comment:', err);
      const errMsg = err.response?.data?.message || 'Không thể xóa bình luận.';
      message.error(errMsg);
    } finally {
      setDeletingId(null);
    }
  };

  const content = (
    <Spin spinning={loading}>
      {/* Comment List */}
      <div 
        className="flex flex-col gap-3 max-h-[420px] overflow-y-auto pr-1.5 mb-4 scrollbar-thin"
        style={{
          scrollbarWidth: 'thin',
          scrollbarColor: '#cbd5e1 #f1f5f9',
        }}
      >
        {comments.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={
              <span className="text-xs text-gray-400 italic">
                Chưa có bình luận nào. Hãy bắt đầu cuộc trò chuyện!
              </span>
            }
            className="my-3"
          />
        ) : (
          comments.map((item) => {
            const authorName =
              item.Author?.Employee?.EmployeeName ||
              item.Author?.Username ||
              'Người dùng';
            const canDelete =
              !item.IsDeleted &&
              (item.AuthorID === currentUserId || isAdmin);

            return (
              <div
                key={item.id}
                className={`p-3 rounded-lg border text-sm transition-all ${
                  item.IsDeleted
                    ? 'bg-gray-50 border-gray-200 text-gray-400'
                    : 'bg-slate-50/70 border-slate-200/80 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <Avatar
                      size="small"
                      icon={<UserOutlined />}
                      className={item.IsDeleted ? 'bg-gray-300' : 'bg-blue-500'}
                    />
                    <span className="font-semibold text-gray-800 text-xs">
                      {authorName}
                    </span>
                    <span className="text-[11px] text-gray-400">
                      {item.CreatedAt ? formatDateTime(item.CreatedAt) : ''}
                    </span>
                  </div>

                  {canDelete && (
                    <Popconfirm
                      title="Xác nhận xóa"
                      description="Bạn có chắc muốn xóa bình luận này không?"
                      onConfirm={() => handleDelete(item.id)}
                      okText="Xóa"
                      cancelText="Hủy"
                      okButtonProps={{ danger: true, size: 'small' }}
                      cancelButtonProps={{ size: 'small' }}
                    >
                      <Tooltip title="Xóa bình luận">
                        <Button
                          type="text"
                          size="small"
                          danger
                          loading={deletingId === item.id}
                          icon={<DeleteOutlined className="text-xs" />}
                          className="h-6 w-6 min-w-0 p-0 flex items-center justify-center text-gray-400 hover:text-red-500"
                        />
                      </Tooltip>
                    </Popconfirm>
                  )}
                </div>

                <div
                  className={`pl-7 whitespace-pre-wrap break-words leading-relaxed text-xs ${
                    item.IsDeleted
                      ? 'text-gray-400 italic'
                      : 'text-gray-700 font-normal'
                  }`}
                >
                  {item.Content}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Input Box */}
      <div className="border-t border-gray-100 pt-3">
        <div className="flex flex-col gap-2">
          <Mentions
            rows={2}
            placeholder="Nhập bình luận... (Gõ @ để gắn thẻ người theo dõi)"
            value={text}
            onChange={setText}
            prefix="@"
            options={mentionOptions}
            className="rounded-md text-xs"
            autoSize={{ minRows: 2, maxRows: 5 }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                handleSend();
              }
            }}
          />

          <div className="flex items-center justify-between">
            <span className="text-[11px] text-gray-400 italic">
              Mẹo: Nhấn Ctrl+Enter để gửi nhanh
            </span>
            <Button
              type="primary"
              size="small"
              icon={<SendOutlined />}
              loading={submitting}
              disabled={!text.trim()}
              onClick={handleSend}
              className="bg-blue-600 hover:bg-blue-500"
            >
              Gửi
            </Button>
          </div>
        </div>
      </div>
    </Spin>
  );

  if (!bordered) {
    return <div className={className}>{content}</div>;
  }

  return (
    <Card
      title={
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
          <MessageOutlined className="text-blue-500" />
          <span>Bình luận & Thảo luận ({comments.length})</span>
        </div>
      }
      size="small"
      className={`shadow-sm rounded-lg border border-gray-200 bg-white ${className}`}
    >
      {content}
    </Card>
  );
}
