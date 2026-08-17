const fs = require('fs');

const replaceInFile = (file, regex, replacement) => {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(regex, replacement);
  fs.writeFileSync(file, content);
};

const budgetReconcilePath = 'backend/src/modules/budget/services/budget-reconcile.service.ts';
replaceInFile(budgetReconcilePath, /CONTRACT_INSTALLMENT/g, 'CONTRACT_FROM_REQUEST');
// for ADVANCE_CLEARING in budget-reconcile.service.ts
let budgetContent = fs.readFileSync(budgetReconcilePath, 'utf8');
budgetContent = budgetContent.replace(/payment\.PaymentType === PaymentType\.ADVANCE_CLEARING/g, '(payment.PaymentType === PaymentType.DIRECT_EXPENSE && payment.AdvanceClearingTransaction)');
budgetContent = budgetContent.replace(/ONE_OFF_PURCHASE, ADVANCE_CLEARING/g, 'ONE_OFF_PURCHASE, DIRECT_EXPENSE with AdvanceClearing');
fs.writeFileSync(budgetReconcilePath, budgetContent);

const paymentServicePath = 'backend/src/modules/payment/services/payment.service.ts';
replaceInFile(paymentServicePath, /CONTRACT_INSTALLMENT/g, 'CONTRACT_FROM_REQUEST');
let paymentContent = fs.readFileSync(paymentServicePath, 'utf8');
paymentContent = paymentContent.replace(/payload\.PaymentType === PaymentType\.ADVANCE_CLEARING/g, '(payload.PaymentType === PaymentType.DIRECT_EXPENSE && payload.AdvanceClearingTransaction)');
fs.writeFileSync(paymentServicePath, paymentContent);

const testPath = 'backend/test/payment.e2e-spec.ts';
replaceInFile(testPath, /CONTRACT_INSTALLMENT/g, 'CONTRACT_FROM_REQUEST');
