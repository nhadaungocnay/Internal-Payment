import React from 'react';
import DynamicViewEngine from '../../components/dynamic-view/DynamicViewEngine';

const arch = `<tree>
  <field name="jobName" string="Tên tiến trình" />
  <field name="cronExpression" string="Chu kỳ (Cron)" />
  <field name="status" string="Trạng thái" />
  <field name="lastRunAt" string="Chạy lần cuối" />
  <field name="nextRunAt" string="Chạy lần tới" />
  <field name="lastError" string="Lỗi gần nhất" />
</tree>`;

export default function JobsAdmin() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden min-h-[500px]">
      <div className="p-6">
        <DynamicViewEngine actionId="action_admin_jobs" forceMode="list" customArch={arch} targetModel="JobSchedule" />
      </div>
    </div>
  );
}

JobsAdmin.getLayout = (page: any) => page;
