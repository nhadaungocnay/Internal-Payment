const fs = require('fs');

const seedFile = './backend/src/seed.service.ts';
let content = fs.readFileSync(seedFile, 'utf8');

const newViews = [
  {"viewName":"Position List","targetModel":"Position","viewType":"list","architectureXML":"<tree>\n  <field name=\"positionCode\" string=\"Mã Chức vụ\" />\n  <field name=\"positionName\" string=\"Tên Chức vụ\" />\n  <field name=\"isActive\" string=\"Trạng thái\" type=\"checkbox\" />\n</tree>"},
  {"viewName":"ProdcutCategory List","targetModel":"ProdcutCategory","viewType":"list","architectureXML":"<tree>\n  <field name=\"categoryCode\" string=\"Mã Danh mục\" />\n  <field name=\"categoryName\" string=\"Tên Danh mục\" />\n  <field name=\"isActive\" string=\"Trạng thái\" type=\"checkbox\" />\n</tree>"},
  {"viewName":"ProductSubCategory List","targetModel":"ProductSubCategory","viewType":"list","architectureXML":"<tree>\n  <field name=\"subCategoryCode\" string=\"Mã Sub\" />\n  <field name=\"subCategoryName\" string=\"Tên Sub\" />\n  <field name=\"categoryId\" string=\"Danh mục cha\" type=\"many2one\" relation=\"ProdcutCategory\" />\n</tree>"},
  {"viewName":"Unit List","targetModel":"Unit","viewType":"list","architectureXML":"<tree>\n  <field name=\"unitCode\" string=\"Mã ĐVT\" />\n  <field name=\"unitName\" string=\"Tên ĐVT\" />\n</tree>"},
  {"viewName":"ExpenseCategory List","targetModel":"ExpenseCategory","viewType":"list","architectureXML":"<tree>\n  <field name=\"categoryCode\" string=\"Mã Loại Chi phí\" />\n  <field name=\"categoryName\" string=\"Tên Loại Chi phí\" />\n</tree>"},
  {"viewName":"ExpenseSubCategory List","targetModel":"ExpenseSubCategory","viewType":"list","architectureXML":"<tree>\n  <field name=\"subCategoryCode\" string=\"Mã Sub\" />\n  <field name=\"subCategoryName\" string=\"Tên Sub\" />\n  <field name=\"categoryId\" string=\"Thuộc Loại CP\" type=\"many2one\" relation=\"ExpenseCategory\" />\n</tree>"},
  {"viewName":"Period List","targetModel":"Period","viewType":"list","architectureXML":"<tree>\n  <field name=\"periodCode\" string=\"Mã Kỳ\" />\n  <field name=\"periodName\" string=\"Tên Kỳ\" />\n  <field name=\"startDate\" string=\"Từ ngày\" type=\"date\" />\n  <field name=\"endDate\" string=\"Đến ngày\" type=\"date\" />\n</tree>"},
  {"viewName":"BudgetPeriod List","targetModel":"BudgetPeriod","viewType":"list","architectureXML":"<tree>\n  <field name=\"budgetId\" string=\"Quỹ\" type=\"many2one\" relation=\"Budget\" />\n  <field name=\"periodId\" string=\"Kỳ\" type=\"many2one\" relation=\"Period\" />\n  <field name=\"allocatedAmount\" string=\"Số tiền phân bổ\" type=\"number\" />\n  <field name=\"usedAmount\" string=\"Đã sử dụng\" type=\"number\" />\n</tree>"},
  {"viewName":"BudgetTransfer List","targetModel":"BudgetTransfer","viewType":"list","architectureXML":"<tree>\n  <field name=\"transferCode\" string=\"Mã Điều chuyển\" />\n  <field name=\"fromBudgetPeriodId\" string=\"Từ Quỹ\" type=\"many2one\" relation=\"BudgetPeriod\" />\n  <field name=\"toBudgetPeriodId\" string=\"Đến Quỹ\" type=\"many2one\" relation=\"BudgetPeriod\" />\n  <field name=\"amount\" string=\"Số tiền\" type=\"number\" />\n  <field name=\"status\" string=\"Trạng thái\" />\n</tree>"}
];

const match = content.match(/const views = JSON\.parse\(String\.raw\`\[([\s\S]*?)\]\`\);/);
if (match) {
  let existingViewsStr = match[1].trim();
  if (existingViewsStr.endsWith(',')) existingViewsStr = existingViewsStr.slice(0, -1);
  
  const newViewsStr = newViews.map(v => JSON.stringify(v)).join(',\n      ');
  const finalViewsStr = existingViewsStr + ',\n      ' + newViewsStr;
  
  content = content.replace(/const views = JSON\.parse\(String\.raw\`\[[\s\S]*?\]\`\);/, `const views = JSON.parse(String.raw\`[\n      ${finalViewsStr}\n    ]\`);`);
  
  fs.writeFileSync(seedFile, content, 'utf8');
  console.log('Successfully appended views.');
} else {
  console.error('Could not find views array');
}
