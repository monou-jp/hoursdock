const test = require('node:test'), assert = require('node:assert/strict');
const H = require('../src/hoursdock.js');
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

// ---------- 1.1.0 で追加・修正した動作 ----------
test('祝日を祝日法から計算する（公表データのない年）', () => {
  // 2024・2025年の公表値と照合（振替休日を含む）
  const y24 = Object.keys(H.holidays(2024));
  for (const d of ['2024-02-12', '2024-05-06', '2024-08-12', '2024-09-23', '2024-11-04', '2024-03-20', '2024-09-22']) assert.ok(y24.includes(d), d);
  assert.equal(y24.length, 21);
  const y25 = H.holidays(2025);
  assert.equal(y25['2025-02-24'], '振替休日'); assert.equal(y25['2025-05-06'], '振替休日'); assert.equal(y25['2025-11-24'], '振替休日');
  assert.equal(Object.keys(y25).length, 19);
  // 2032年は9/21(火)が国民の休日になる
  assert.equal(H.holidays(2032)['2032-09-21'], '国民の休日');
  assert.equal(H.holiday('2029-07-16'), '海の日');
  const s = st(clinic, '2029-07-16 10:00');
  assert.equal(s.status, 'closed'); assert.equal(s.holidayEstimated, true);
  const off = H.create({ hours: '月 9:00-12:00', holidayEstimate: false });
  assert.equal(st(off, '2029-07-16 10:00').status, 'open');
});
test('1年ぶんの祝日を渡すと推計をやめる', () => {
  const list = {}; for (let d = 1; d <= 10; d++) list[`2031-03-${String(d).padStart(2, '0')}`] = 'テスト';
  H.addHolidays(list);
  assert.equal(H.holiday('2031-03-05'), 'テスト'); assert.equal(H.holiday('2031-01-01'), '');
});
test('最終◯曜日', () => {
  const s = H.create({ hours: '平日 9:00-17:00; 土 9:00-12:00', closed: '最終土曜, 第1・最終水' });
  assert.equal(st(s, '2026-12-26 10:00').status, 'closed');   // 最終土曜
  assert.equal(st(s, '2026-12-19 10:00').status, 'open');
  assert.equal(st(s, '2026-12-30 10:00').status, 'closed');   // 最終水曜
  assert.equal(st(s, '2026-12-02 10:00').status, 'closed');   // 第1水曜
  assert.equal(st(s, '2026-12-09 10:00').status, 'open');
  assert.deepEqual(s.table().notes, ['最終土曜は休み', '第1・最終水曜は休み']);
});
test('かっこ書きの受付時間', () => {
  const s = H.create({ hours: '月-金 9:00-17:00(受付16:30まで)', open: '2026-12-27 9:00-11:00(受付10:30まで)' });
  assert.equal(st(s, '2026-12-23 16:40').status, 'last');
  assert.equal(st(s, '2026-12-27 10:40').status, 'last');
});
test('書き間違いの追加チェック', () => {
  for (const o of [{ hours: '月 24:00-25:00' }, { hours: '月 9:00-12:00, 11:00-13:00' }])
    assert.throws(() => H.create(o), /HoursDock/, JSON.stringify(o));
  const v = H.validate({ hours: '月 9:00-12:00', closed: '第6土' , preset: 'cafe' });
  assert.equal(v.ok, false); assert.equal(v.errors[0].field, 'closed'); assert.equal(v.warnings[0].field, 'preset');
  assert.equal(H.validate({ hours: '平日 9:00-18:00' }).ok, true);
});
test('深夜帯は開始前に営業中にならない', () => {
  const s = H.create({ hours: '月 22:00-4:00', holidays: 'normal' });
  assert.equal(st(s, '2026-12-21 21:00').status, 'before');
  assert.equal(st(s, '2026-12-22 03:00').status, 'open');
  assert.equal(st(s, '2026-12-22 04:00').status, 'closed');
});
test('まもなく受付終了', () => {
  const s = H.create({ hours: '平日 9:00-12:00/11:30', soon: 30 });
  const a = st(s, '2026-12-23 11:05'); assert.equal(a.soon, true); assert.equal(a.detail, 'まもなく受付終了（11:30まで）');
  assert.equal(st(s, '2026-12-23 10:55').soon, false);
  assert.equal(st(clinic, '2026-12-23 11:05').soon, false);
});
test('この先のお知らせ（臨時休診・祝日・臨時診療）', () => {
  const u = clinic.upcoming(30, '2026-12-20');
  assert.deepEqual(u.map(x => [x.from, x.to, x.open, x.reason]), [
    ['2026-12-29', '2026-12-29', false, '年末年始'],
    ['2026-12-30', '2026-12-30', true, '臨時診療'],
    ['2026-12-31', '2027-01-03', false, '年末年始'],
    ['2027-01-11', '2027-01-11', false, '成人の日']
  ]);
  assert.equal(u[1].times[0].from, '9:00');
  // 日曜の祝日は、もともと休みなのでお知らせに出さない
  assert.deepEqual(clinic.upcoming(8, '2027-03-15').map(x => x.from), ['2027-03-22']);   // 3/21(日)の春分の日は出さず、振替休日だけ
});
test('月の一覧（カレンダー）', () => {
  const m = clinic.month(2026, 12);
  assert.equal(m.length, 31);
  assert.equal(m[0].w, 2);
  assert.equal(m.find(d => d.day === 24).part, 'am');   // 木曜は午前のみ
  assert.equal(m.find(d => d.day === 23).part, 'full');
  assert.equal(m.find(d => d.day === 12).part, 'none'); // 第2土曜
  assert.equal(m.find(d => d.day === 30).irregular, true);
});
test('.ics の取り消し済み予定とアラームを読まない', () => {
  const ics = ['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'DTSTART;VALUE=DATE:20260901', 'SUMMARY:臨時休診', 'STATUS:CANCELLED', 'END:VEVENT',
    'BEGIN:VEVENT', 'DTSTART;VALUE=DATE:20260902', 'SUMMARY:勉強会', 'BEGIN:VALARM', 'SUMMARY:休憩の通知', 'END:VALARM', 'END:VEVENT',
    'BEGIN:VEVENT', 'DTSTART;VALUE=DATE:20260903', 'SUMMARY:休診\, 学会', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const r = H.parseIcs(ics, '休');
  assert.equal(r.length, 1); assert.equal(r[0].label, '休診, 学会');
});
test('文言の上書きでプロトタイプを書き換えない', () => {
  const s = H.create({ hours: '月 9:00-12:00', preset: '__proto__', labels: JSON.parse('{"__proto__":{"open":"x"},"closed":"お休み"}') });
  assert.equal(s.labels.open, '診療中'); assert.equal(s.labels.closed, 'お休み');
  assert.equal({}.open, undefined);
});
test('版の番号がそろっている', () => {
  assert.equal(H.version, require('../package.json').version);
});
test('理由に「休診」を含むときは重ねない', () => {
  const s = H.create({ hours: '平日 9:00-12:00', closed: '2027-01-15(臨時休診・学会), 2027-01-18(院長不在)' });
  assert.equal(st(s, '2027-01-15 10:00').label, '本日臨時休診・学会');
  assert.equal(st(s, '2027-01-18 10:00').label, '本日休診（院長不在）');
  assert.deepEqual(s.upcoming(5, '2027-01-14').map(x => x.reason), ['臨時休診・学会', '院長不在']);
  assert.equal(st(clinic, '2027-03-22 10:00').label, '本日休診（振替休日）');
});
test('夜だけの店は「夜のみ」にしない・24:00 の表記', () => {
  const bar = H.create({ preset: 'shop', holidays: 'normal', hours: '月-木 17:00-24:00/23:30; 金土 17:00-2:00/1:30; 日 12:00-14:00, 17:00-22:00' });
  const m = bar.month(2026, 12);
  assert.ok(m.every(d => d.part === 'full'));
  assert.equal(bar.table().rows.find(r => r.from === '17:00' && r.last === '23:30').to, '24:00');
  assert.equal(st(bar, '2026-12-21 20:00').closesAt, '24:00');
  assert.equal(st(bar, '2026-12-26 01:00').closesAt, '翌2:00');
});
