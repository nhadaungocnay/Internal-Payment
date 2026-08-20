import * as Handlebars from 'handlebars';

/**
 * Handlebars helper registry for notification templates (DECISION-026).
 * Register once at module init via registerHandlebarsHelpers().
 */

export interface NotificationContextItem {
  No: number;
  ItemName: string;
  Unit: string;
  Quantity: number;
  Price: number;
  Amount: number;
}

/** Format a number as Vietnamese currency, e.g. 15,000,000 ₫ */
export function formatCurrency(
  value: unknown,
  currency: string = 'VND',
): string {
  const num = Number(value);
  if (!isFinite(num)) return '';
  const symbol = currency && currency !== 'VND' ? ` ${currency}` : ' ₫';
  return num.toLocaleString('vi-VN') + symbol;
}

/** Normalize a date-like value to a Date (null-safe). */
function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  const d = new Date(value as string | number);
  return isNaN(d.getTime()) ? null : d;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Format a date as DD/MM/YYYY (local time of the stored value). */
export function formatDate(value: unknown): string {
  const d = toDate(value);
  if (!d) return '';
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** Format a datetime as DD/MM/YYYY HH:mm. */
export function formatDateTime(value: unknown): string {
  const d = toDate(value);
  if (!d) return '';
  return `${formatDate(d)} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** Map a status code to a badge color (used by statusBadge). */
function statusColor(statusCode: string): string {
  const code = (statusCode || '').toUpperCase();
  if (
    code.includes('APPROVE') ||
    code.includes('DONE') ||
    code.includes('COMPLETE') ||
    code.includes('SUCCESS')
  ) {
    return '#52c41a';
  }
  if (
    code.includes('REJECT') ||
    code.includes('CANCEL') ||
    code.includes('FAIL')
  ) {
    return '#ff4d4f';
  }
  if (
    code.includes('PENDING') ||
    code.includes('DRAFT') ||
    code.includes('START') ||
    code.includes('NEW')
  ) {
    return '#1677ff';
  }
  if (
    code.includes('PROCESS') ||
    code.includes('SUBMIT') ||
    code.includes('WAIT')
  ) {
    return '#faad14';
  }
  return '#8c8c8c';
}

/** Safely stringify a template value for display (avoids [object Object]). */
function toDisplayString(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number')
    return String(value);
  return '';
}

/** Colored HTML span badge. Returns SafeString so EMAIL renders raw HTML. */
export function statusBadge(
  statusName: unknown,
  statusCode: unknown,
): Handlebars.SafeString {
  const name = toDisplayString(statusName) || toDisplayString(statusCode);
  const color = statusColor(toDisplayString(statusCode));
  return new Handlebars.SafeString(
    `<span style="display:inline-block;padding:2px 10px;border-radius:12px;background:${color};color:#fff;font-size:13px;font-weight:600;">${Handlebars.escapeExpression(String(name))}</span>`,
  );
}

/** Build a responsive HTML table of line items. Returns SafeString. */
export function renderDetailTable(
  items: NotificationContextItem[],
): Handlebars.SafeString {
  const rows = Array.isArray(items) ? items : [];
  if (rows.length === 0) {
    return new Handlebars.SafeString('');
  }
  const head = `
    <table style="width:100%;border-collapse:collapse;font-size:14px;font-family:Arial,sans-serif;">
      <thead>
        <tr style="background:#f5f5f5;">
          <th style="border:1px solid #e8e8e8;padding:8px;text-align:left;">#</th>
          <th style="border:1px solid #e8e8e8;padding:8px;text-align:left;">Tên hàng hóa / Nội dung</th>
          <th style="border:1px solid #e8e8e8;padding:8px;text-align:left;">Đơn vị</th>
          <th style="border:1px solid #e8e8e8;padding:8px;text-align:right;">Số lượng</th>
          <th style="border:1px solid #e8e8e8;padding:8px;text-align:right;">Đơn giá</th>
          <th style="border:1px solid #e8e8e8;padding:8px;text-align:right;">Thành tiền</th>
        </tr>
      </thead>
      <tbody>`;
  const bodyRows = rows
    .map((item) => {
      const name = Handlebars.escapeExpression(String(item.ItemName || ''));
      const unit = Handlebars.escapeExpression(String(item.Unit || ''));
      return `<tr>
        <td style="border:1px solid #e8e8e8;padding:8px;text-align:left;">${item.No}</td>
        <td style="border:1px solid #e8e8e8;padding:8px;text-align:left;">${name}</td>
        <td style="border:1px solid #e8e8e8;padding:8px;text-align:left;">${unit}</td>
        <td style="border:1px solid #e8e8e8;padding:8px;text-align:right;">${item.Quantity}</td>
        <td style="border:1px solid #e8e8e8;padding:8px;text-align:right;">${formatCurrency(item.Price, '')}</td>
        <td style="border:1px solid #e8e8e8;padding:8px;text-align:right;">${formatCurrency(item.Amount, '')}</td>
      </tr>`;
    })
    .join('');
  const foot = `</tbody></table>`;
  return new Handlebars.SafeString(`${head}${bodyRows}${foot}`);
}

/**
 * Register all notification template helpers on the global Handlebars instance.
 * Safe to call multiple times (idempotent — later registrations overwrite).
 */
export function registerHandlebarsHelpers(): void {
  Handlebars.registerHelper('formatCurrency', formatCurrency);
  Handlebars.registerHelper('formatDate', formatDate);
  Handlebars.registerHelper('formatDateTime', formatDateTime);
  Handlebars.registerHelper('statusBadge', statusBadge);
  Handlebars.registerHelper('renderDetailTable', renderDetailTable);
  Handlebars.registerHelper(
    'ifEquals',
    function (
      this: unknown,
      a: unknown,
      b: unknown,
      options: Handlebars.HelperOptions,
    ) {
      return a === b ? options.fn(this) : options.inverse(this);
    },
  );
  Handlebars.registerHelper(
    'ifGt',
    function (
      this: unknown,
      a: unknown,
      b: unknown,
      options: Handlebars.HelperOptions,
    ) {
      return Number(a) > Number(b) ? options.fn(this) : options.inverse(this);
    },
  );
}
