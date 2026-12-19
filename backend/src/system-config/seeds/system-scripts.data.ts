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
  {
    id: 'd0000000-0000-0000-0000-000000000003',
    ScriptCode: 'BUDGET_REMAINING_VALIDATOR',
    ScriptName: 'Kiểm tra ngân sách còn lại',
    ScriptType: 'VALIDATOR',
    Category: 'BUDGET',
    Tags: ['PAY-TYPE2', 'PAY-TYPE3', 'PAY-TYPE4', 'ADV'],
    RecipeGroup: 'RECIPE_BUDGET_GENERAL',
    RecipeRole: 'VALIDATOR',
    Description:
      'Kiểm tra ngân sách còn lại (Khả dụng) của kỳ ngân sách có đủ để thực hiện giao dịch hay không.',
  },
  // Post-functions
  {
    id: 'd0000000-0000-0000-0000-00000000000e',
    ScriptCode: 'CHILD_PAYMENT_HOLD',
    ScriptName: 'Hold ngân sách thanh toán con',
    ScriptType: 'POST_FUNCTION',
    Category: 'BUDGET',
    Tags: ['PAY-TYPE1'],
    RecipeGroup: 'RECIPE_PAY_TYPE1',
    RecipeRole: 'CHILD_HOLD',
    Description:
      'Thực hiện giữ (Hold) ngân sách tương ứng với từng loại thanh toán (Thanh toán con, Thanh toán Type 2 - Đề nghị trực tiếp, Type 3 - Theo hợp đồng).',
  },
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
    id: 'd0000000-0000-0000-0000-000000000017',
    ScriptCode: 'PAYMENT_ADVANCE_CLEARING',
    ScriptName: 'Cấn trừ / hoàn ứng',
    ScriptType: 'POST_FUNCTION',
    Category: 'PAYMENT',
    Tags: ['PAY-TYPE4'],
    RecipeGroup: 'RECIPE_PAY_TYPE2',
    RecipeRole: 'CLEARING',
    Description:
      'Xử lý nghiệp vụ hoàn ứng/cấn trừ tạm ứng (Clearing) khi thanh toán được chi thực tế.',
  },
  {
    id: 'd0000000-0000-0000-0000-000000000018',
    ScriptCode: 'ADVANCE_REFUND_APPROVE',
    ScriptName: 'Duyệt phiếu hoàn tạm ứng',
    ScriptType: 'POST_FUNCTION',
    Category: 'PAYMENT',
    Tags: ['ADV-REFUND'],
    RecipeGroup: 'RECIPE_ADVANCE',
    RecipeRole: 'REFUND_APPROVE',
    Description:
      'Khi phiếu Hoàn tạm ứng (AdvanceRefund) được duyệt: trừ RemainingClearingAmount của Tạm ứng gốc và nhả quỹ HOLD_ADVANCE tương ứng.',
  },
  {
    id: 'd0000000-0000-0000-0000-00000000000b',
    ScriptCode: 'BUDGET_CANCEL_ADJUST',
    ScriptName: 'Hủy điều chỉnh/điều chuyển ngân sách',
    ScriptType: 'POST_FUNCTION',
    Category: 'BUDGET',
    Tags: ['BUDGET-ADJ'],
    RecipeGroup: 'RECIPE_BUDGET_ADJUST',
    RecipeRole: 'CANCEL',
    Description:
      'Các nghiệp vụ cộng/trừ trực tiếp ngân sách (dành riêng cho phân hệ Điều chỉnh & Điều chuyển).',
  },
  {
    id: 'd0000000-0000-0000-0000-000000000007',
    ScriptCode: 'BUDGET_ADJUST',
    ScriptName: 'Điều chỉnh ngân sách',
    ScriptType: 'POST_FUNCTION',
    Category: 'BUDGET',
    Tags: ['BUDGET-ADJ'],
    RecipeGroup: 'RECIPE_BUDGET_ADJUST',
    RecipeRole: 'EXECUTE',
    Description:
      'Các nghiệp vụ cộng/trừ trực tiếp ngân sách (dành riêng cho phân hệ Điều chỉnh & Điều chuyển).',
  },
  {
    id: 'd0000000-0000-0000-0000-000000000008',
    ScriptCode: 'BUDGET_TRANSFER',
    ScriptName: 'Điều chuyển ngân sách',
    ScriptType: 'POST_FUNCTION',
    Category: 'BUDGET',
    Tags: ['BUDGET-TRANSFER'],
    RecipeGroup: 'RECIPE_BUDGET_TRANSFER',
    RecipeRole: 'EXECUTE',
    Description:
      'Các nghiệp vụ cộng/trừ trực tiếp ngân sách (dành riêng cho phân hệ Điều chỉnh & Điều chuyển).',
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
];

const AUTO_HANDLED_BUDGET_SCRIPTS = new Set([
  'BUDGET_REMAINING_VALIDATOR',
  'BUDGET_ADJUST',
  'BUDGET_TRANSFER',
  'BUDGET_CANCEL_ADJUST',
  'CHILD_PAYMENT_HOLD',
  'PAYMENT_ADVANCE_CLEARING',
  'ADVANCE_REFUND_APPROVE',
]);

export const systemScriptRegistryData = rawSystemScriptRegistryData.filter(
  (s) => !AUTO_HANDLED_BUDGET_SCRIPTS.has(s.ScriptCode),
);
