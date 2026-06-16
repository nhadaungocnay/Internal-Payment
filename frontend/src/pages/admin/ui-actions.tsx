import React from 'react';
import DynamicViewEngine from '../../components/dynamic-view/DynamicViewEngine';

const arch = `<tree>
  <field name="actionName" string="Tên Action" />
  <field name="targetModel" string="Model Đích" />
  <field name="viewModes" string="Chế độ View" />
  <field name="domainFilter" string="Bộ lọc (Domain)" />
</tree>`;

export default function UIActionsAdmin() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden min-h-[500px]">
      <div className="p-6">
        <DynamicViewEngine actionId="action_admin_ui_actions" forceMode="list" customArch={arch} targetModel="UIAction" />
      </div>
    </div>
  );
}

UIActionsAdmin.getLayout = (page: any) => page;
