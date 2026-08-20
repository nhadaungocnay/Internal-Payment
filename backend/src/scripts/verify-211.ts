/* eslint-disable */
/**
 * TASK-211 live verification script — resolve context for an existing
 * transaction and compile a sample template with the registered helpers.
 * Usage: node dist/src/scripts/verify-211.js  (after npm run build)
 */
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { AppModule } from '../app.module';
import { NotificationContextResolverService } from '../modules/notification-scheme/services/notification-context-resolver.service';
import { registerHandlebarsHelpers } from '../modules/notification-scheme/helpers/handlebars-helpers';
import * as Handlebars from 'handlebars';

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });
  registerHandlebarsHelpers();
  const resolver = app.get(NotificationContextResolverService);

  // Load an existing transaction
  const ds = app.get(DataSource);
  const txn = await ds
    .getRepository('Transaction')
    .findOne({ where: { TransactionSEQ: 'REQ_OPEX-4' } }) as any;
  if (!txn) {
    console.error('NO TXN FOUND');
    process.exit(1);
  }

  const ctx = await resolver.resolve(txn);
  console.log('=== RESOLVED CONTEXT (Request) ===');
  console.log(JSON.stringify(ctx, null, 2));

  // Compile a rich template exercising all helpers
  const template = `
  <h1>Thông báo: {{Title}}</h1>
  <p>Mã phiếu: <b>{{TransactionSEQ}}</b></p>
  <p>Trạng thái: {{statusBadge StatusName StatusCode}}</p>
  <p>Người đề nghị: {{RequesterName}} ({{RequesterEmail}})</p>
  <p>Người duyệt hiện tại: {{CurrentApproverName}}</p>
  <p>Phòng ban: {{DepartmentName}}</p>
  <p>Ngày tạo: {{formatDateTime CreatedAt}}</p>
  <p>Tổng tiền: {{formatCurrency TotalAmount "VND"}}</p>
  {{#ifGt TotalAmount 1000000}}<p style="color:green">Lớn hơn 1 triệu — cần chú ý</p>{{else}}<p>Nhỏ hơn 1 triệu</p>{{/ifGt}}
  {{#ifEquals StatusCode "BẮT_ĐẦU_(DRAFT)"}}<p>Trạng thái là DRAFT (ifEquals works)</p>{{/ifEquals}}
  <h3>Chi tiết hàng hóa:</h3>
  {{renderDetailTable Items}}
  `;

  const compiled = Handlebars.compile(template, { noEscape: true })(ctx);
  console.log('\n=== COMPILED EMAIL HTML ===');
  console.log(compiled);
  console.log('\n=== IN_APP TEXT (stripped, 500-char cap) ===');
  const plain = compiled
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 500);
  console.log(plain);
  await app.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});