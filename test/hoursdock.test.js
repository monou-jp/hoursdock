const test = require('node:test'), assert = require('node:assert/strict');
const H = require('../hoursdock.js');
const at = s => new Date(s.replace(' ', 'T') + ':00+09:00');
const clinic = H.create({ hours: '月火水金 9:00-12:00/11:30, 16:00-19:00/18:30; 木土 9:00-12:00/11:30', closed: '日祝, 第2土曜, 12/29-1/3(年末年始)', open: '2026-12-30 9:00-11:00(臨時診療)' });
const st = (s, t) => s.status(at(t));

test('診療中・受付終了・休憩・終了・診療前', () => {
  assert.equal(st(clinic, '2026-12-23 08:59').status, 'before');
  const a = st(clinic, '2026-12-23 09:00'); assert.equal(a.status, 'open'); assert.equal(a.detail, '受付は11:30まで');
  const b = st(clinic, '2026-12-23 11:30'); assert.equal(b.status, 'last'); assert.equal(b.isOpen, false); assert.equal(b.detail, '次の診療: 本日 16:00〜');
  assert.equal(st(clinic, '2026-12-23 12:00').status, 'break');
  const c = st(clinic, '2026-12-23 19:00'); assert.equal(c.status, 'after'); assert.equal(c.detail, '次の診療: 明日 12/24(木) 9:00〜');
});
test('第2土曜・祝日・年末年始・臨時診療', () => {
  assert.equal(st(clinic, '2026-12-12 10:00').status, 'closed');
  assert.equal(st(clinic, '2026-12-19 10:00').status, 'open');
  assert.equal(st(clinic, '2026-11-23 10:00').label, '本日休診（勤労感謝の日）');
  assert.equal(st(clinic, '2027-01-02 10:00').label, '本日休診（年末年始）');
  assert.equal(st(clinic, '2026-12-30 10:00').status, 'open');
  assert.equal(st(clinic, '2026-12-30 11:00').detail, '次の診療: 1/4(月) 9:00〜');
});
test('端末の時差に影響されない', () => {
  assert.equal(clinic.status(new Date('2026-12-23T00:30:00Z')).status, 'open');
  assert.equal(clinic.status(new Date('2026-12-22T15:00:00Z')).date, '2026-12-23');
});
test('深夜営業と祝日の扱い', () => {
  const bar = H.create({ hours: '月-土 18:00-2:00', holidays: 'normal', preset: 'shop' });
  const a = st(bar, '2026-12-24 01:30'); assert.equal(a.status, 'open'); assert.equal(a.closesAt, '翌2:00');
  assert.equal(st(bar, '2026-12-24 02:00').status, 'before');
  assert.equal(st(bar, '2026-11-23 19:00').status, 'open');
  assert.equal(st(bar, '2026-12-27 01:00').status, 'open');     // 土曜の営業が日曜未明まで
  assert.equal(st(bar, '2026-12-27 03:00').status, 'closed');
  assert.equal(bar.table().head.length, 7);
  const h = H.create({ hours: '平日 9:00-18:00; 祝 10:00-15:00' });
  assert.equal(st(h, '2026-11-23 09:30').status, 'before'); assert.equal(st(h, '2026-11-23 10:30').status, 'open');
});
test('第◯曜日だけの時間は通常より優先', () => {
  const s = H.create({ hours: '土 9:00-12:00; 第2・第4土 9:00-17:00' });
  assert.equal(st(s, '2026-12-12 15:00').status, 'open'); assert.equal(st(s, '2026-12-19 15:00').status, 'after');
});
test('表記ゆれを読める', () => {
  const s = H.create({ hours: '月曜日〜金曜日　９：００～１７：００（受付１６：３０まで）'.replace('（', ' ').replace('）', ''), closed: '第1,3水曜、8月13日〜15日（お盆）、2026-08-20~2026-08-21、8/25-27' });
  assert.equal(st(s, '2026-08-05 10:00').status, 'closed'); assert.equal(st(s, '2026-08-12 10:00').lastAt, '16:30');
  assert.equal(st(s, '2026-08-14 10:00').label, '本日休診（お盆）'); assert.equal(st(s, '2026-08-21 10:00').status, 'closed');
  assert.equal(st(s, '2026-08-26 10:00').status, 'closed'); assert.equal(st(s, '2026-08-28 10:00').status, 'open');
});
test('書き間違いはエラーにする', () => {
  for (const o of [{ hours: '月 9-12' }, { hours: '9:00-12:00' }, { hours: '月 9:00-12:00/13:00' }, { hours: 'mon 9:00-12:00' }, { hours: '月 9:00-12:00', closed: '2/30' }, { hours: '月 9:00-12:00', closed: '未定' }]) assert.throws(() => H.create(o), /HoursDock/, JSON.stringify(o));
});
test('時間表と構造化データ', () => {
  const t = clinic.table();
  assert.deepEqual(t.rows[0].cells, ['full', 'full', 'full', 'full', 'full', 'part', '', '']);
  assert.deepEqual(t.rows[1].cells, ['full', 'full', 'full', '', 'full', '', '', '']);
  assert.deepEqual(t.notes, ['第2土曜は休み']);
  const j = clinic.jsonLd({ '@type': 'MedicalClinic' }, 30, at('2026-12-20 00:00'));
  assert.equal(j['@type'], 'MedicalClinic'); assert.equal(j.openingHoursSpecification.length, 10);
  assert.deepEqual(j.specialOpeningHoursSpecification.map(x => x.validFrom), ['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-09', '2027-01-11']);
});
test('祝日データの収録範囲と追加', () => {
  assert.equal(st(clinic, '2027-12-31 10:00').holidayDataMissing, false); assert.equal(st(clinic, '2028-01-01 10:00').holidayDataMissing, true);
  assert.equal(H.addHolidays('国民の祝日・休日月日,国民の祝日・休日名称\r\n2028/1/10,成人の日\r\n'), 1);
  assert.equal(st(clinic, '2028-01-10 10:00').status, 'closed');
});
test('.ics の休みを読む（終了日は翌日表記）', () => {
  const r = H.parseIcs('BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20260813\r\nDTEND;VALUE=DATE:20260816\r\nSUMMARY:夏季休\r\n 診\r\nEND:VEVENT\r\nBEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20260901\r\nSUMMARY:健診\r\nEND:VEVENT\r\nEND:VCALENDAR', '休');
  assert.equal(r.length, 1); assert.equal(r[0].range.to - r[0].range.from, 2); assert.equal(r[0].label, '夏季休診');
});
