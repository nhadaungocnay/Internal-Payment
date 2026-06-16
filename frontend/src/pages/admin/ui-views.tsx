import React from 'react';
import DynamicViewEngine from '../../components/dynamic-view/DynamicViewEngine';

const arch = `<tree>
  <field name="viewName" string="Tên View" />
  <field name="targetModel" string="Model Đích" type="select" options="SystemConfig:Cấu hình hệ thống,User:Người dùng,Role:Vai trò,Permission:Quyền hạn,UIAction:Hành động UI,UIView:Giao diện UI,JobSchedule:Lập lịch" />
  <field name="viewType" string="Loại View (tree, kanban...)" type="select" options="tree:Dạng Bảng (Tree),form:Dạng Form,kanban:Dạng Thẻ (Kanban)" />
  <field name="architectureXML" string="Cấu trúc (XML/JSON)" />
</tree>`;

export default function UIViewsAdmin() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden min-h-[500px]">
      <div className="p-6">
        <DynamicViewEngine actionId="action_admin_ui_views" forceMode="list" customArch={arch} targetModel="UIView" />
      </div>
    </div>
  );
}

UIViewsAdmin.getLayout = (page: any) => page;
