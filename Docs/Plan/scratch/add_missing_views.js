const fs = require('fs');
const path = require('path');

const seedFile = path.join(__dirname, '../backend/src/seed.service.ts');
let content = fs.readFileSync(seedFile, 'utf8');

const additionalViews = [
  {"viewName":"Request List","targetModel":"Request","viewType":"list","architectureXML":"<tree>\n  <field name=\"requestCode\" string=\"Mã Đề nghị\" />\n  <field name=\"title\" string=\"Tiêu đề\" />\n  <field name=\"departmentId\" string=\"Phòng ban\" type=\"many2one\" relation=\"Department\" />\n  <field name=\"totalAmount\" string=\"Tổng tiền\" type=\"number\" />\n  <field name=\"status\" string=\"Trạng thái\" />\n</tree>"},
  {"viewName":"Request Form","targetModel":"Request","viewType":"form","architectureXML":"<form>\n  <field name=\"requestCode\" string=\"Mã Đề nghị\" />\n  <field name=\"title\" string=\"Tiêu đề\" />\n  <field name=\"departmentId\" string=\"Phòng ban\" type=\"many2one\" relation=\"Department\" />\n  <field name=\"budgetId\" string=\"Ngân sách\" type=\"many2one\" relation=\"Budget\" />\n  <field name=\"reason\" string=\"Lý do\" type=\"textarea\" />\n  <field name=\"totalAmount\" string=\"Tổng tiền\" type=\"number\" />\n</form>"},
  {"viewName":"Advance List","targetModel":"Advance","viewType":"list","architectureXML":"<tree>\n  <field name=\"advanceCode\" string=\"Mã Tạm ứng\" />\n  <field name=\"title\" string=\"Tiêu đề\" />\n  <field name=\"employeeId\" string=\"Người tạm ứng\" type=\"many2one\" relation=\"Employee\" />\n  <field name=\"amount\" string=\"Số tiền\" type=\"number\" />\n  <field name=\"status\" string=\"Trạng thái\" />\n</tree>"},
  {"viewName":"Advance Form","targetModel":"Advance","viewType":"form","architectureXML":"<form>\n  <field name=\"advanceCode\" string=\"Mã Tạm ứng\" />\n  <field name=\"title\" string=\"Tiêu đề\" />\n  <field name=\"employeeId\" string=\"Người tạm ứng\" type=\"many2one\" relation=\"Employee\" />\n  <field name=\"amount\" string=\"Số tiền\" type=\"number\" />\n  <field name=\"expectedClearanceDate\" string=\"Ngày hoàn ứng\" type=\"date\" />\n  <field name=\"reason\" string=\"Lý do\" type=\"textarea\" />\n</form>"},
  {"viewName":"Payment List","targetModel":"Payment","viewType":"list","architectureXML":"<tree>\n  <field name=\"paymentCode\" string=\"Mã Thanh toán\" />\n  <field name=\"title\" string=\"Tiêu đề\" />\n  <field name=\"amount\" string=\"Số tiền\" type=\"number\" />\n  <field name=\"paymentMethod\" string=\"Phương thức\" />\n  <field name=\"status\" string=\"Trạng thái\" />\n</tree>"},
  {"viewName":"Payment Form","targetModel":"Payment","viewType":"form","architectureXML":"<form>\n  <field name=\"paymentCode\" string=\"Mã Thanh toán\" />\n  <field name=\"title\" string=\"Tiêu đề\" />\n  <field name=\"amount\" string=\"Số tiền\" type=\"number\" />\n  <field name=\"paymentMethod\" string=\"Phương thức\" type=\"select\" options=\"cash:Tiền mặt;bank:Chuyển khoản\" />\n  <field name=\"bankAccount\" string=\"Tài khoản nhận\" />\n  <field name=\"bankName\" string=\"Ngân hàng\" />\n</form>"}
];

// Find the end of the JSON array in views
const insertIndex = content.lastIndexOf(']`);');
if (insertIndex !== -1) {
  const jsonStr = ',' + additionalViews.map(v => JSON.stringify(v)).join(',\n      ');
  content = content.slice(0, insertIndex) + jsonStr + '\n    ' + content.slice(insertIndex);
  fs.writeFileSync(seedFile, content, 'utf8');
  console.log('Successfully appended Request, Advance, Payment views to seed.service.ts');
} else {
  console.log('Could not find the JSON array in seed.service.ts');
}
