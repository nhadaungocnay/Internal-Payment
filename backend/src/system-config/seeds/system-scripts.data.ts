export const rawSystemScriptRegistryData = [
  // Conditions
  {
    id: 'd0000000-0000-0000-0000-000000000001',
    ScriptCode: 'CONDITION_APPROVAL_APPROVE',
    ScriptName: 'Điều kiện phê duyệt đạt',
    ScriptType: 'CONDITION',
    Category: 'APPROVAL',
    Tags: ['COMMON'],
    RecipeGroup: 'RECIPE_APPROVAL',
    RecipeRole: 'APPROVE_CONDITION',
    Description:
      'Kiểm tra xem nút bấm phê duyệt (Approve) có được nhấn và thỏa mãn số lượng/chức danh người duyệt hay không.',
  },
  {
    id: 'd0000000-0000-0000-0000-000000000002',
    ScriptCode: 'CONDITION_APPROVAL_REJECT',
    ScriptName: 'Điều kiện phê duyệt không đạt',
    ScriptType: 'CONDITION',
    Category: 'APPROVAL',
    Tags: ['COMMON'],
    RecipeGroup: 'RECIPE_APPROVAL',
    RecipeRole: 'REJECT_CONDITION',
    Description: 'Kiểm tra xem hành động là Từ chối (Reject) phê duyệt.',
  },
  {
    id: 'd0000000-0000-0000-0000-000000000019',
    ScriptCode: 'CONDITION_BUDGET_PASS',
    ScriptName: 'Điều kiện ngân sách hợp lệ (Pass)',
    ScriptType: 'CONDITION',
    Category: 'BUDGET',
    Tags: ['PAY-TYPE2', 'PAY-TYPE3', 'PAY-TYPE4', 'ADV', 'COMMON'],
    RecipeGroup: 'RECIPE_PAY_TYPE3',
    RecipeRole: 'BRANCH_PASS',
    Description:
      'Kiểm tra số dư khả dụng đủ cho giao dịch và chính sách ngân sách không bắt buộc phê duyệt quản lý quỹ.',
  },
  {
    id: 'd0000000-0000-0000-0000-00000000001a',
    ScriptCode: 'CONDITION_BUDGET_FAIL',
    ScriptName: 'Điều kiện vượt ngân sách (Fail)',
    ScriptType: 'CONDITION',
    Category: 'BUDGET',
    Tags: ['PAY-TYPE2', 'PAY-TYPE3', 'PAY-TYPE4', 'ADV', 'COMMON'],
    RecipeGroup: 'RECIPE_PAY_TYPE3',
    RecipeRole: 'BRANCH_FAIL',
    Description:
      'Kiểm tra khi số dư khả dụng không đủ (chính sách REQUIRE_MANAGER_APPROVAL) hoặc chính sách ALWAYS_REQUIRE_APPROVAL.',
  },
  // Validators
  // Post-functions
  {
    id: 'd0000000-0000-0000-0000-000000000015',
    ScriptCode: 'PAYMENT_PROFILE_UPDATE',
    ScriptName: 'Cập nhật trạng thái hồ sơ thanh toán',
    ScriptType: 'POST_FUNCTION',
    Category: 'PAYMENT',
    Tags: ['PAY-TYPE2', 'PAY-TYPE3'],
    RecipeGroup: 'RECIPE_PAYMENT_LIFECYCLE',
    RecipeRole: 'PROFILE_UPDATE',
    Description:
      'Cập nhật trạng thái Hồ sơ thanh toán (Payment Profile) khi quy trình hoàn tất hoặc thay đổi.',
  },
  {
    id: 'd0000000-0000-0000-0000-000000000016',
    ScriptCode: 'PAYMENT_REQUEST_STATUS_UPDATE',
    ScriptName: 'Đồng bộ trạng thái tờ trình',
    ScriptType: 'POST_FUNCTION',
    Category: 'PAYMENT',
    Tags: ['PAY-TYPE1'],
    RecipeGroup: 'RECIPE_PAY_TYPE1',
    RecipeRole: 'SYNC_REQUEST',
    Description:
      'Đồng bộ/Cập nhật lại trạng thái của các Tờ trình (Request) liên kết khi Thanh toán Master được duyệt.',
  },
  {
    id: 'd0000000-0000-0000-0000-000000000009',
    ScriptCode: 'ASSIGN_TO_FIELD',
    ScriptName: 'Gán người duyệt',
    ScriptType: 'POST_FUNCTION',
    Category: 'SYSTEM',
    Tags: ['COMMON'],
    RecipeGroup: 'RECIPE_SYSTEM',
    RecipeRole: 'ASSIGNMENT',
    Description:
      'Tự động gán một UserID cụ thể vào một trường trên phiếu (Ví dụ: Gán Kế toán thanh toán vào lúc chuyển trạng thái).',
  },
  {
    id: 'd0000000-0000-0000-0000-00000000000a',
    ScriptCode: 'APPROVAL_TRANSITION',
    ScriptName: 'Chuyển bước phê duyệt',
    ScriptType: 'POST_FUNCTION',
    Category: 'APPROVAL',
    Tags: ['COMMON'],
    RecipeGroup: 'RECIPE_APPROVAL',
    RecipeRole: 'ROUTER',
    Description:
      'Đẩy trạng thái của quy trình nội bộ Approval Tree lên bước tiếp theo. Thường chạy ở nút Duyệt của các cấp trung gian.',
  },
  {
    id: 'd0000000-0000-0000-0000-00000000001b',
    ScriptCode: 'NOTIFICATION_EVENT',
    ScriptName: 'Kích hoạt Sự kiện Thông báo',
    ScriptType: 'POST_FUNCTION',
    Category: 'SYSTEM',
    Tags: ['COMMON'],
    RecipeGroup: 'RECIPE_NOTIFICATION',
    RecipeRole: 'EVENT_DISPATCHER',
    Description:
      'Bắn sự kiện thông báo (Notification Scheme) để gửi tin nhắn In-App / Email theo cấu hình quy tắc khi chuyển trạng thái.',
  },
  {
    id: 'd0000000-0000-0000-0000-00000000001c',
    ScriptCode: 'FIRE_EVENT',
    ScriptName: 'Kích hoạt Sự kiện (FIRE_EVENT legacy)',
    ScriptType: 'POST_FUNCTION',
    Category: 'SYSTEM',
    Tags: ['COMMON'],
    RecipeGroup: 'RECIPE_NOTIFICATION',
    RecipeRole: 'EVENT_DISPATCHER',
    Description:
      'Bắn sự kiện hệ thống hoặc workflow qua Pub/Sub EventEmitter2.',
  },
  {
    id: 'd0000000-0000-0000-0000-00000000001d',
    ScriptCode: 'PAYROLL_BUDGET_CHECK',
    ScriptName: 'Kiểm tra ngân sách kỳ lương',
    ScriptType: 'VALIDATOR',
    Category: 'BUDGET',
    Tags: ['PAYROLL'],
    RecipeGroup: 'RECIPE_PAYROLL',
    RecipeRole: 'VALIDATOR',
    Description:
      'Kiểm tra ngân sách còn lại cho từng dòng lương theo kỳ ngân sách, cộng dồn trong cùng kỳ.',
  },
  {
    id: 'd0000000-0000-0000-0000-00000000001e',
    ScriptCode: 'NO_SELF_APPROVAL_VALIDATOR',
    ScriptName: 'Chặn tự duyệt',
    ScriptType: 'VALIDATOR',
    Category: 'APPROVAL',
    Tags: ['COMMON'],
    RecipeGroup: 'RECIPE_APPROVAL',
    RecipeRole: 'VALIDATOR',
    Description: 'Chặn người tạo chứng từ tự phê duyệt chứng từ của chính mình.',
  },
];

export const AUTO_HANDLED_SCRIPT_CODES = new Set([
  'BUDGET_REMAINING_VALIDATOR',
  'BUDGET_ADJUST',
  'BUDGET_TRANSFER',
  'BUDGET_CANCEL_ADJUST',
  'CHILD_PAYMENT_HOLD',
  'PAYMENT_ADVANCE_CLEARING',
  'ADVANCE_REFUND_APPROVE',
]);

export const systemScriptRegistryData = rawSystemScriptRegistryData.filter(
  (s) => !AUTO_HANDLED_SCRIPT_CODES.has(s.ScriptCode),
);
