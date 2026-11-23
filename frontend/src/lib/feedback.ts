"use client";

import { useEffect } from 'react';
import { App as AntdApp } from 'antd';
import type { MessageInstance } from 'antd/es/message/interface';
import type { NotificationInstance } from 'antd/es/notification/interface';
import type { ModalStaticFunctions } from 'antd/es/modal/confirm';

let messageInstance: MessageInstance;
let notificationInstance: NotificationInstance;
let modalInstance: Omit<ModalStaticFunctions, 'warn'>;

/**
 * FeedbackBridge mounts inside Antd <App> provider
 * and connects global static instances to Ant Design's context-aware instances.
 */
export const FeedbackBridge = () => {
  const staticApp = AntdApp.useApp();
  useEffect(() => {
    messageInstance = staticApp.message;
    notificationInstance = staticApp.notification;
    modalInstance = staticApp.modal;
  }, [staticApp]);
  return null;
};

/**
 * Context-safe Message bridge — eliminates Ant Design static function warnings
 * and prevents Next.js Dev Error Overlay popups.
 */
export const message: MessageInstance = {
  success: (content: any, duration?: number | (() => void), onClose?: () => void) =>
    messageInstance ? messageInstance.success(content, duration, onClose) : Promise.resolve(true as any),
  error: (content: any, duration?: number | (() => void), onClose?: () => void) =>
    messageInstance ? messageInstance.error(content, duration, onClose) : Promise.resolve(true as any),
  info: (content: any, duration?: number | (() => void), onClose?: () => void) =>
    messageInstance ? messageInstance.info(content, duration, onClose) : Promise.resolve(true as any),
  warning: (content: any, duration?: number | (() => void), onClose?: () => void) =>
    messageInstance ? messageInstance.warning(content, duration, onClose) : Promise.resolve(true as any),
  loading: (content: any, duration?: number | (() => void), onClose?: () => void) =>
    messageInstance ? messageInstance.loading(content, duration, onClose) : Promise.resolve(true as any),
  open: (args: any) =>
    messageInstance ? messageInstance.open(args) : Promise.resolve(true as any),
  destroy: (key?: React.Key) =>
    messageInstance?.destroy(key),
} as MessageInstance;

/**
 * Context-safe Notification bridge
 */
export const notification: NotificationInstance = {
  success: (args: any) => notificationInstance?.success(args),
  error: (args: any) => notificationInstance?.error(args),
  info: (args: any) => notificationInstance?.info(args),
  warning: (args: any) => notificationInstance?.warning(args),
  open: (args: any) => notificationInstance?.open(args),
  destroy: (key?: React.Key) => notificationInstance?.destroy(key),
} as NotificationInstance;

/**
 * Context-safe Modal bridge
 */
export const modal = {
  confirm: (props: any) => modalInstance?.confirm(props),
  info: (props: any) => modalInstance?.info(props),
  success: (props: any) => modalInstance?.success(props),
  error: (props: any) => modalInstance?.error(props),
  warning: (props: any) => modalInstance?.warning(props),
};

export default { message, notification, modal, FeedbackBridge };
