export const readNumberToWords = (num: number): string => {
  if (num === 0) return 'Không';
  if (isNaN(num)) return '';

  let i = 0;
  let mTemp = '';
  let mNumText = '';
  let mGroup = 0;
  let mDigit = '';

  const sNumber = Math.floor(Math.abs(num)).toString();
  const mLen = sNumber.length;

  while (i < mLen) {
    mDigit = sNumber.substring(i, i + 1);

    if (mDigit === '0') mNumText = 'không';
    else if (mDigit === '1') mNumText = 'một';
    else if (mDigit === '2') mNumText = 'hai';
    else if (mDigit === '3') mNumText = 'ba';
    else if (mDigit === '4') mNumText = 'bốn';
    else if (mDigit === '5') mNumText = 'năm';
    else if (mDigit === '6') mNumText = 'sáu';
    else if (mDigit === '7') mNumText = 'bảy';
    else if (mDigit === '8') mNumText = 'tám';
    else if (mDigit === '9') mNumText = 'chín';

    mTemp = mTemp + ' ' + mNumText;

    if (i < mLen - 1) {
      mGroup = (mLen - 1 - i) % 9;

      if (mGroup === 0) {
        mTemp = mTemp + ' tỷ';

        if (sNumber.substring(i + 1, i + 4) === '000') i = i + 3;
        if (i < mLen - 1 && sNumber.substring(i + 1, i + 4) === '000')
          i = i + 3;
        if (i < mLen - 1 && sNumber.substring(i + 1, i + 4) === '000')
          i = i + 3;
      } else if (mGroup === 6) {
        mTemp = mTemp + ' triệu';

        if (sNumber.substring(i + 1, i + 4) === '000') i = i + 3;
        if (i < mLen - 1 && sNumber.substring(i + 1, i + 4) === '000')
          i = i + 3;
      } else if (mGroup === 3) {
        mTemp = mTemp + ' nghìn';

        if (sNumber.substring(i + 1, i + 4) === '000') i = i + 3;
      } else {
        mGroup = (mLen - 1 - i) % 3;

        if (mGroup === 2) {
          mTemp = mTemp + ' trăm';
        } else if (mGroup === 1) {
          mTemp = mTemp + ' mươi';
        }
      }
    }
    i = i + 1;
  }

  // Thay thế theo Groovy script
  mTemp = mTemp.replace(/không mươi không/g, '');
  mTemp = mTemp.replace(/không mươi/g, 'lẻ ');
  mTemp = mTemp.replace(/mươi không/g, 'mươi');
  mTemp = mTemp.replace(/một mươi/g, 'mười');
  mTemp = mTemp.replace(/mươi năm/g, 'mươi lăm');
  mTemp = mTemp.replace(/mươi một/g, 'mươi mốt');
  mTemp = mTemp.replace(/mười năm/g, 'mười lăm');

  // Bỏ ký tự space thừa
  mTemp = mTemp.trim().replace(/\s+/g, ' ');

  // Xử lý số âm
  if (num < 0) {
    mTemp = 'Âm ' + mTemp;
  }

  // Viết hoa chữ cái đầu tiên
  const first = mTemp.charAt(0).toUpperCase();
  mTemp = first + mTemp.slice(1);

  return mTemp;
};
