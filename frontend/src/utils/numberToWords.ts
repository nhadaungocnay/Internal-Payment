const defaultNumbers = ' hai ba bốn năm sáu bảy tám chín';
const units = ('1 một' + defaultNumbers).split(' ');
const tens = ('lẻ mười' + defaultNumbers).split(' ');
const blocks = ' nghìn triệu tỉ'.split(' ');

export function numberToWords(number: number | string): string {
  if (number === 0 || number === '0') return 'Không đồng';
  
  let str = Math.floor(Number(number)).toString();
  if (str === 'NaN' || str === '0') return 'Không đồng';

  let result = '';
  let blockCount = 0;

  while (str.length > 0) {
    const chunk = str.slice(-3);
    str = str.slice(0, -3);

    const chunkText = readChunk(chunk, str.length > 0);
    if (chunkText) {
      result = chunkText + (blocks[blockCount] || '') + ' ' + result;
    }
    blockCount++;
  }

  result = result.trim() + ' đồng chẵn';
  return result.charAt(0).toUpperCase() + result.slice(1);
}

function readChunk(chunk: string, full: boolean): string {
  let result = '';
  const num = parseInt(chunk, 10);
  if (num === 0) return full ? 'không trăm ' : '';

  const c = chunk.padStart(3, '0');
  const h = parseInt(c[0], 10);
  const t = parseInt(c[1], 10);
  const u = parseInt(c[2], 10);

  if (full || h !== 0) {
    result += (h === 0 ? 'không' : units[h]) + ' trăm ';
  }

  if (t !== 0) {
    result += (t === 1 ? 'mười' : tens[t] + ' mươi') + ' ';
  } else if (u !== 0 && (full || h !== 0)) {
    result += 'lẻ ';
  }

  if (u !== 0) {
    if (u === 1 && t > 1) {
      result += 'mốt ';
    } else if (u === 5 && t > 0) {
      result += 'lăm ';
    } else {
      result += units[u] + ' ';
    }
  }

  return result;
}
