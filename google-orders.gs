const SHEET_ID = '1FJ94LAzutjUJwZQVsmM0In42yp8-IFCwTbhakzlHwPs';
const HEADERS = ['Mã đơn','Thời gian','Họ tên','Điện thoại','Địa chỉ','Ghi chú','Sản phẩm','Tạm tính','Phí giao','Mã ưu đãi','Giảm giá','Thành tiền','Thanh toán'];

function doPost(e) {
  const payload = JSON.parse(e.postData.contents);
  if (payload.action === 'checkout') return receivePublicCheckout(payload);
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
function receivePublicCheckout(p) {
  const reply = value => ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
  const info = p.info || {};
  const fields = ['name','phone','address','note'];
  const limits = [120,24,350,1000];
  if (!/^[0-9a-f-]{36}$/i.test(p.requestId) || !['cod','bank','zalo'].includes(p.method) ||
      fields.some((key,i) => typeof info[key] !== 'string' || info[key].length > limits[i] || (i < 3 && !info[key].trim())) ||
      !/^\+?[0-9\s().-]{7,24}$/.test(info.phone) || !Array.isArray(p.lines) || !p.lines.length || p.lines.length > 6)
    return reply({error:'Vui lòng kiểm tra thông tin giao hàng và giỏ hàng.'});
  const products = {'luc-tra-co-thu':['Lục Trà Đỉnh Nương Sơn',95000], 'hong-tra-shan-tuyet':['Hồng Trà Đỉnh Nương Sơn',110000]};
  let total = 0;
  const items = [];
  const seen = new Set();
  for (const line of p.lines) {
    const m = /^(luc-tra-co-thu|hong-tra-shan-tuyet)(?::(200|500)g)?$/.exec(line.id);
    if (!m || seen.has(line.id) || !Number.isInteger(line.qty) || line.qty < 1 || line.qty > 99)
      return reply({error:'Sản phẩm hoặc số lượng không hợp lệ.'});
    seen.add(line.id);
    const weight = Number(m[2] || 100);
    const [name, base] = products[m[1]];
    const price = base * weight / 100;
    total += price * line.qty;
    items.push(name + ' · ' + weight + 'g × ' + line.qty + ' (' + price + ' đ)');
  }
  const shipping = total >= 500000 ? 0 : 30000;
  if (total + shipping !== p.expectedTotal || p.couponCode) return reply({error:'Vui lòng tải lại giỏ hàng để cập nhật giá.'});
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const book = SpreadsheetApp.openById(SHEET_ID);
    const tab = book.getSheetByName('Đơn hàng') || book.insertSheet('Đơn hàng');
    if (!tab.getLastRow()) tab.appendRow(HEADERS);
    if (tab.getRange(1,1,1,HEADERS.length).getValues()[0].some((v,i)=>v!==HEADERS[i])) throw Error('Tiêu đề không khớp');
    const keyCol = HEADERS.length + 1;
    const heading = tab.getRange(1,keyCol);
    if (!heading.getValue()) heading.setValue('Mã yêu cầu web');
    if (heading.getValue() !== 'Mã yêu cầu web') throw Error('Cột mã yêu cầu đang được sử dụng');
    const last = tab.getLastRow();
    const existing = last > 1 && tab.getRange(2,keyCol,last-1,1).createTextFinder(p.requestId).matchEntireCell(true).findNext();
    if (existing) return reply({code:tab.getRange(existing.getRow(),1).getDisplayValue()});
    const props = PropertiesService.getScriptProperties();
    const n = Number(props.getProperty('WEB_ORDER_SEQUENCE') || 0) + 1;
    const code = 'W' + String(n).padStart(3,'0');
    props.setProperty('WEB_ORDER_SEQUENCE', String(n));
    const safe = s => /^[\s]*[=+@-]/.test(s) ? "'" + s : s;
    tab.getRange(last+1,4).setNumberFormat('@');
    tab.appendRow([code,new Date(),safe(info.name),safe(info.phone),safe(info.address),safe(info.note),items.join('\n'),total,shipping,'',0,total+shipping,p.method,p.requestId]);
    SpreadsheetApp.flush();
    return reply({code});
  } finally {
    lock.releaseLock();
  }
}
