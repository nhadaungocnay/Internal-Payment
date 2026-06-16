import React from 'react';
import DynamicViewEngine from '../../components/dynamic-view/DynamicViewEngine';

const arch = `<tree>
  <field name="employeeId" string="ID Nhân sự" />
  <field name="email" string="Email" />
  <field name="passwordHash" string="Mật khẩu (Hash)" />
  <field name="isActive" string="Trạng thái" />
  <field name="roles" string="Nhóm quyền (Roles)" />
  <field name="lastLogin" string="Đăng nhập cuối" />
</tree>`;

export default function UsersAdmin() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden min-h-[500px]">
      <div className="p-6">
        <DynamicViewEngine actionId="action_admin_users" forceMode="list" customArch={arch} targetModel="User" />
      </div>
    </div>
  );
}

UsersAdmin.getLayout = (page: any) => page;
