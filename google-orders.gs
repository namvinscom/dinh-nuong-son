const SHEET_ID = '1FJ94LAzutjUJwZQVsmM0In42yp8-IFCwTbhakzlHwPs';
const HEADERS = ['Mã đơn','Thời gian','Họ tên','Điện thoại','Địa chỉ','Ghi chú','Sản phẩm','Tạm tính','Phí giao','Mã ưu đãi','Giảm giá','Thành tiền','Thanh toán'];

function doPost(e) {
  const payload = JSON.parse(e.postData.contents);
  const secret = PropertiesService.getScriptProperties().getProperty('GOOGLE_ORDERS_SECRET');
  if (!secret || payload.secret !== secret) throw Error('Sai khóa');
  const o = payload.order;
  if (!/^DNS-[A-F0-9]{12}$/.test(o.code)) throw Error('Sai mã đơn');
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const book = SpreadsheetApp.openById(SHEET_ID);
    const tab = book.getSheetByName('Đơn hàng') || book.insertSheet('Đơn hàng');
    if (!tab.getLastRow()) tab.appendRow(HEADERS);
    const headers = tab.getRange(1,1,1,HEADERS.length).getValues()[0];
    if (headers.some((name,i) => name !== HEADERS[i])) throw Error('Tiêu đề trang Đơn hàng chưa khớp');
    const displayCode = /^T[0-9]+$/.test(o.displayCode) ? o.displayCode : o.code;
    const last = tab.getLastRow();
    const codes = last > 1 && tab.getRange(2,1,last-1,1);
    const exists = codes && [displayCode, o.code].some(code =>
      codes.createTextFinder(code).matchEntireCell(true).findNext()
    );
    if (!exists) {
      const safe = value => /^[\s]*[=+@-]/.test(value) ? "'" + value : value;
      const details = o.items.map(i => i.name + ' · ' + i.unit + ' × ' + i.qty + ' (' + i.price + ' đ)').join('\n');
      tab.getRange(last+1,4).setNumberFormat('@');
      tab.appendRow([displayCode,new Date(o.createdAt),safe(o.info.name),safe(o.info.phone),safe(o.info.address),safe(o.info.note),safe(details),o.total,o.shippingFee,o.couponCode || '',o.discount || 0,o.finalTotal,o.method]);
      SpreadsheetApp.flush();
    }
    return ContentService.createTextOutput(JSON.stringify({code:o.code})).setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}
