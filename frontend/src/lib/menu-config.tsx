/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import {
  HomeOutlined,
  TeamOutlined,
  AppstoreOutlined,
  PartitionOutlined,
  SwapOutlined,
  MoneyCollectOutlined,
  FileTextOutlined,
  WalletOutlined,
  DesktopOutlined,
  SettingOutlined,
} from '@ant-design/icons';

export const getMenuItems = (router: any) => [
  {
    key: 'org',
    icon: <HomeOutlined />,
    label: 'Organization',
    children: [
      {
        key: '/org/department',
        label: 'Phòng ban (Department)',
        onClick: () => router.push('/org/department'),
      },
      {
        key: '/org/employee',
        label: 'Nhân viên (Employee)',
        onClick: () => router.push('/org/employee'),
      },
      {
        key: '/org/position',
        label: 'Chức vụ (Position)',
        onClick: () => router.push('/org/position'),
      },
    ],

  },
  {
    key: 'master-data',
    icon: <AppstoreOutlined />,
    label: 'Master Data',
    children: [
      {
        key: 'expense-group',
        icon: <MoneyCollectOutlined />,
        label: 'Expenses',
        children: [
          { key: '/expense/categories', label: 'Categories', onClick: () => router.push('/expense/categories') },
          { key: '/expense/subcategories', label: 'SubCategories', onClick: () => router.push('/expense/subcategories') },
          { key: '/expense/items', label: 'Items', onClick: () => router.push('/expense/items') },
        ]
      },
      {
        key: 'product-group',
        icon: <AppstoreOutlined />,
        label: 'Products',
        children: [
          { key: '/product/categories', label: 'Categories', onClick: () => router.push('/product/categories') },
          { key: '/product/subcategories', label: 'SubCategories', onClick: () => router.push('/product/subcategories') },
          { key: '/product/items', label: 'Products', onClick: () => router.push('/product/items') },
          { key: '/product/units', label: 'Units', onClick: () => router.push('/product/units') },
          { key: '/product/product-units', label: 'Product Units', onClick: () => router.push('/product/product-units') },
        ]
      },
    ],
  },
  {
    key: 'approval',
    icon: <PartitionOutlined />,
    label: 'Approval Flow',
    children: [
      {
        key: '/approval/inbox',
        label: 'Hộp thư phê duyệt (Inbox)',
        onClick: () => router.push('/approval/inbox'),
      },
      {
        key: '/approval/template',
        label: 'Mẫu phê duyệt (Templates)',
        onClick: () => router.push('/approval/template'),
      },
      {
        key: '/approval/tree',
        label: 'Approval Trees',
        onClick: () => router.push('/approval/tree'),
      },
      {
        key: '/approval/accounting-tree',
        label: 'Accounting Cost Trees',
        onClick: () => router.push('/approval/accounting-tree'),
      },

      {
        key: '/approval/delegation',
        icon: <SwapOutlined />,
        label: 'Delegations',
        onClick: () => router.push('/approval/delegation'),
      },
    ],
  },
  {
    key: 'budget',
    icon: <MoneyCollectOutlined />,
    label: 'Budget (Ngân sách)',
    children: [
      {
        key: '/budget/period',
        label: 'Quản lý Kỳ',
        onClick: () => router.push('/budget/period'),
      },
      {
        key: '/budget/list',
        label: 'Danh sách ngân sách',
        onClick: () => router.push('/budget/list'),
      },
      {
        key: '/budget/allocation',
        label: 'Ngân sách theo kỳ',
        onClick: () => router.push('/budget/allocation'),
      },
      {
        key: '/budget/transactions',
        icon: <AppstoreOutlined />,
        label: 'Sổ cái Ngân sách',
        onClick: () => router.push('/budget/transactions'),
      },
      {
        key: '/budget/transfers',
        icon: <SwapOutlined />,
        label: 'Transfer',
        onClick: () => router.push('/budget/transfers'),
      },
      {
        key: '/budget/changes',
        icon: <MoneyCollectOutlined />,
        label: 'Change',
        onClick: () => router.push('/budget/changes'),
      },
      {
        key: '/budget/owners',
        icon: <TeamOutlined />,
        label: 'Chủ sở hữu Quỹ',
        onClick: () => router.push('/budget/owners'),
      },
      {
        key: '/budget/departments',
        icon: <TeamOutlined />,
        label: 'Phân quyền Sử dụng',
        onClick: () => router.push('/budget/departments'),
      },
      {
        key: '/budget/reports',
        label: 'Báo cáo Ngân sách',
        onClick: () => router.push('/budget/reports'),
      },
      {
        key: '/budget/approval-tree',
        label: 'Budget Approval Tree',
        icon: <PartitionOutlined />,
        onClick: () => router.push('/budget/approval-tree'),
      },
    ],
  },
  {
    key: '/request',
    icon: <FileTextOutlined />,
    label: 'Tờ trình (Request)',
    onClick: () => router.push('/request'),
  },
  {
    key: '/advance-payment/advance',
    icon: <WalletOutlined />,
    label: 'Tạm ứng (Advance)',
    onClick: () => router.push('/advance-payment/advance'),
  },
  {
    key: '/advance-payment/payment',
    icon: <MoneyCollectOutlined />,
    label: 'Thanh toán (Payment)',
    onClick: () => router.push('/advance-payment/payment'),
  },
  {
    key: 'accountant',
    icon: <DesktopOutlined />,
    label: 'Không gian Kế toán',
    onClick: () => router.push('/accountant/workspace'),
  },
  {
    key: 'transaction',
    icon: <PartitionOutlined />,
    label: 'Transaction',
    children: [
      {
        key: '/transaction/categories',
        label: 'Nhóm Giao dịch',
        onClick: () => router.push('/transaction/categories'),
      },
      {
        key: '/transaction/types',
        label: 'Loại Giao dịch',
        onClick: () => router.push('/transaction/types'),
      },
      {
        key: '/transaction/list',
        label: 'Danh sách Giao dịch',
        onClick: () => router.push('/transaction/list'),
      },
    ],
  },
  {
    key: 'workflow',
    icon: <AppstoreOutlined />,
    label: 'Workflow Engine',
    children: [
      {
        key: '/workflow/list',
        label: 'Danh sách Quy trình',
        onClick: () => router.push('/workflow/list'),
      },
      {
        key: '/workflow/status',
        label: 'Danh mục Trạng thái',
        onClick: () => router.push('/workflow/status'),
      },
      {
        key: '/workflow/categories',
        label: 'Danh mục màu sắc',
        onClick: () => router.push('/workflow/categories'),
      },
      {
        key: '/workflow/scripts',
        label: 'Script Editor',
        onClick: () => router.push('/workflow/scripts'),
      },
      {
        key: '/workflow/properties',
        label: 'Từ điển Thuộc tính',
        onClick: () => router.push('/workflow/properties'),
      },
    ],
  },
  {
    key: 'system-config-group',
    icon: <SettingOutlined />,
    label: 'System Config',
    children: [
      {
        key: '/admin/system-config',
        label: 'Tham số hệ thống',
        onClick: () => router.push('/admin/system-config'),
      },
      {
        key: '/admin/users',
        label: 'Quản lý Tài khoản (User)',
        onClick: () => router.push('/admin/users'),
      },
      {
        key: '/admin/roles',
        label: 'Quản lý Phân quyền (Role)',
        onClick: () => router.push('/admin/roles'),
      },
      {
        key: '/admin/menus',
        label: 'Quản lý Menu Động',
        onClick: () => router.push('/admin/menus'),
      },
      {
        key: '/admin/test-data',
        label: 'Dữ liệu mẫu (Test Data)',
        onClick: () => router.push('/admin/test-data'),
      },
    ],
  },
];
