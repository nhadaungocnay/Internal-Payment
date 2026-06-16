import React from 'react';
import DynamicViewEngine from '../../components/dynamic-view/DynamicViewEngine';

const arch = `<tree>
  <field name="configKey" string="Từ khóa" />
  <field name="configValue" string="Giá trị" />
  <field name="dataType" string="Kiểu dữ liệu" />
  <field name="description" string="Mô tả" />
</tree>`;

export default function ConfigAdmin() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden min-h-[500px]">
      <div className="p-6">
        <DynamicViewEngine actionId="action_admin_config" forceMode="list" customArch={arch} targetModel="SystemConfig" />
      </div>
    </div>
  );
}

ConfigAdmin.getLayout = (page: any) => page;
