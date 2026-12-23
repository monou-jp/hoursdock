/*!
 * HoursDock v1.0.0 - 「診療中」「受付終了」「本日休診」を自動で切り替える表示ライブラリ
 * Copyright (c) 2026 門王 (https://monou.jp)
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 *
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the documentation
 *    and/or other materials provided with the distribution.
 *
 * 3. Neither the name of the copyright holder nor the names of its
 *    contributors may be used to endorse or promote products derived from
 *    this software without specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */
(function (root, factory) {
    'use strict';
    var api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.HoursDock = api;
})(typeof window !== 'undefined' ? window : this, function (window) {
    'use strict';

    var document = window && window.document;
    var VERSION = '1.0.0';
    var WEEK = '日月火水木金土';
    var MIN_DAY = 1440;

    // 内閣府公表の「国民の祝日・休日」（2026年・2027年）。
    // 新しい年が公表されたら、ここに足すか HoursDock.addHolidays() で渡してください。
    var HOLIDAYS = {
        '2026-01-01': '元日', '2026-01-12': '成人の日', '2026-02-11': '建国記念の日',
        '2026-02-23': '天皇誕生日', '2026-03-20': '春分の日', '2026-04-29': '昭和の日',
        '2026-05-03': '憲法記念日', '2026-05-04': 'みどりの日', '2026-05-05': 'こどもの日',
        '2026-05-06': '休日', '2026-07-20': '海の日', '2026-08-11': '山の日',
        '2026-09-21': '敬老の日', '2026-09-22': '休日', '2026-09-23': '秋分の日',
        '2026-10-12': 'スポーツの日', '2026-11-03': '文化の日', '2026-11-23': '勤労感謝の日',
        '2027-01-01': '元日', '2027-01-11': '成人の日', '2027-02-11': '建国記念の日',
        '2027-02-23': '天皇誕生日', '2027-03-21': '春分の日', '2027-03-22': '休日',
        '2027-04-29': '昭和の日', '2027-05-03': '憲法記念日', '2027-05-04': 'みどりの日',
        '2027-05-05': 'こどもの日', '2027-07-19': '海の日', '2027-08-11': '山の日',
        '2027-09-20': '敬老の日', '2027-09-23': '秋分の日', '2027-10-11': 'スポーツの日',
        '2027-11-03': '文化の日', '2027-11-23': '勤労感謝の日'
    };

    var PRESETS = {
        clinic: {
            open: '診療中', last: '受付終了', before: '診療時間前', break: '休憩時間中',
            after: '本日の診療は終了しました', closed: '本日休診',
            lastUntil: '受付は{time}まで', closeUntil: '{time}まで診療', next: '次の診療: {date} {time}〜',
            colTime: '診療時間', mark: '○', part: '△', none: '休', lastNote: '受付{time}まで'
        },
        shop: {
            open: '営業中', last: 'ラストオーダー終了', before: '営業時間前', break: '休憩時間中',
            after: '本日の営業は終了しました', closed: '本日定休日',
            lastUntil: 'ラストオーダー{time}', closeUntil: '{time}まで営業', next: '次の営業: {date} {time}〜',
            colTime: '営業時間', mark: '○', part: '△', none: '休', lastNote: 'L.O.{time}'
        },
        office: {
            open: '受付中', last: '本日の受付終了', before: '受付時間前', break: '休憩時間中',
            after: '本日の受付は終了しました', closed: '本日休業',
            lastUntil: '受付は{time}まで', closeUntil: '{time}まで受付', next: '次の受付: {date} {time}〜',
            colTime: '受付時間', mark: '○', part: '△', none: '休', lastNote: '最終{time}'
        }
    };

    var DEFAULTS = {
        hours: '', closed: '', open: '',
        holidays: 'closed',        // closed: 祝日は休み / normal: 曜日どおり（hours に「祝」があればそちらを優先）
        preset: 'clinic',
        labels: null,              // PRESETS の文言を個別に上書き
        detail: true,              // 「受付は11:30まで」などの補足を出す
        ics: '',                   // 休みの予定が入った .ics の URL（同一オリジン推奨）
        icsMatch: '休',            // この語を件名に含む終日予定を休みとして扱う
        interval: 20000,
        now: null,                 // テスト用: 現在時刻を返す関数
        onChange: null
    };

    // ---------- 小道具 ----------
    function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
    function extend(to, from) { for (var k in from) if (has(from, k) && from[k] != null) to[k] = from[k]; return to; }
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    function norm(s) {
        s = String(s == null ? '' : s);
        if (s.normalize) s = s.normalize('NFKC');
        return s.replace(/[〜~–—―−‐‑]/g, '-').replace(/、/g, ',');
    }
    function toMin(hm) {
        var p = hm.split(':'), h = +p[0], m = +p[1];
        if (h > 30 || m > 59) throw new Error('HoursDock: 時刻が正しくありません: ' + hm);
        return h * 60 + m;
    }
    function fmt(min) { return Math.floor(min / 60) + ':' + pad(min % 60); }
    function fmtClock(min) { return (min >= MIN_DAY ? '翌' : '') + fmt(min % MIN_DAY); }

    // 日付は「日本時間の年月日」を UTC の通し日数に置き換えて扱う（閲覧者の端末の時差に影響されない）
    function dayNo(y, m, d) { return Math.round(Date.UTC(y, m - 1, d) / 864e5); }
    function info(no) {
        var d = new Date(no * 864e5);
        return { no: no, y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: d.getUTCDay() };
    }
    function iso(no) { var i = info(no); return i.y + '-' + pad(i.m) + '-' + pad(i.d); }
    function jst(date) {
        var t = Math.floor(date.getTime() / 60000) + 540;
        return { no: Math.floor(t / MIN_DAY), min: ((t % MIN_DAY) + MIN_DAY) % MIN_DAY };
    }
    function validDate(y, m, d) { var i = info(dayNo(y, m, d)); return i.y === y && i.m === m && i.d === d; }

    // ---------- 書式の解析 ----------
    function parseDays(src) {
        var s = src.replace(/曜日?/g, '').replace(/\s+/g, '')
            .replace(/(\d)[・,\/]第?(?=\d)/g, '$1・');
        var out = [], m, i, a, b;
        function week(w, nth) { out.push({ w: w, nth: nth || null }); }
        while (s) {
            if ((m = /^[・,\/]/.exec(s))) { /* 区切り */ }
            else if ((m = /^第(\d(?:・\d)*)([日月火水木金土]+)/.exec(s))) {
                a = m[1].split('・').map(Number);
                if (a.some(function (n) { return n < 1 || n > 5; })) throw new Error('HoursDock: 第1〜第5で指定してください: ' + src);
                for (i = 0; i < m[2].length; i++) week(WEEK.indexOf(m[2][i]), a);
            } else if ((m = /^平日/.exec(s))) { for (i = 1; i <= 5; i++) week(i); }
            else if ((m = /^毎日/.exec(s))) { for (i = 0; i < 7; i++) week(i); out.push({ holiday: true }); }
            else if ((m = /^祝日?/.exec(s))) out.push({ holiday: true });
            else if ((m = /^([日月火水木金土])-([日月火水木金土])/.exec(s))) {
                a = WEEK.indexOf(m[1]); b = WEEK.indexOf(m[2]);
                for (i = a; ; i = (i + 1) % 7) { week(i); if (i === b) break; }
            } else if ((m = /^[日月火水木金土]/.exec(s))) week(WEEK.indexOf(m[0]));
            else throw new Error('HoursDock: 曜日の指定を読み取れません: ' + src);
            s = s.slice(m[0].length);
        }
        if (!out.length) throw new Error('HoursDock: 曜日の指定がありません');
        return out;
    }

    function parseTimes(src) {
        return src.split(',').map(function (t) { return t.trim(); }).filter(Boolean).map(function (t) {
            var m = /^(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})\s*(?:(?:\/|受付|LO|L\.O\.)\s*(\d{1,2}:\d{2})(?:まで)?)?$/i.exec(t);
            if (!m) throw new Error('HoursDock: 時間の指定を読み取れません: ' + t);
            var from = toMin(m[1]), to = toMin(m[2]), last = m[3] ? toMin(m[3]) : null;
            if (to <= from) to += MIN_DAY;                       // 18:00-2:00 は翌日2時まで
            if (last != null && last < from) last += MIN_DAY;
            if (last != null && last > to) throw new Error('HoursDock: 受付終了が終了時刻より後です: ' + t);
            return { from: from, to: to, last: last };
        }).sort(function (a, b) { return a.from - b.from; });
    }

    function parseHours(src) {
        if (!src) return [];
        return norm(src).split(/[;\n]/).map(function (s) { return s.trim(); }).filter(Boolean).map(function (r) {
            var i = r.search(/\d{1,2}:\d{2}/);
            if (i < 1) throw new Error('HoursDock: 「曜日 時間」の形で指定してください: ' + r);
            return { days: parseDays(r.slice(0, i)), times: parseTimes(r.slice(i)) };
        });
    }

    var DATE = '(?:(\\d{4})[-\\/年])?(\\d{1,2})[-\\/月](\\d{1,2})日?';
    var RE_DATE = new RegExp('^' + DATE + '(?:\\s*-\\s*(?:' + DATE + '|(\\d{1,2})日?))?$');

    function parseDateRange(src) {
        var m = RE_DATE.exec(src.trim());
        if (!m) return null;
        var a = { y: m[1] ? +m[1] : null, m: +m[2], d: +m[3] };
        var b = m[5] ? { y: m[4] ? +m[4] : null, m: +m[5], d: +m[6] } : m[7] ? { y: a.y, m: a.m, d: +m[7] } : a;
        if (a.y && !b.y) b = { y: (b.m * 100 + b.d < a.m * 100 + a.d) ? a.y + 1 : a.y, m: b.m, d: b.d };
        if (!validDate(a.y || 2024, a.m, a.d) || !validDate(b.y || 2024, b.m, b.d)) {
            throw new Error('HoursDock: 存在しない日付です: ' + src);
        }
        if (a.y) {
            var r = { from: dayNo(a.y, a.m, a.d), to: dayNo(b.y, b.m, b.d) };
            if (r.to < r.from) throw new Error('HoursDock: 期間の終わりが始まりより前です: ' + src);
            return r;
        }
        return { annual: true, from: a.m * 100 + a.d, to: b.m * 100 + b.d };
    }
    function inRange(r, i) {
        if (!r.annual) return i.no >= r.from && i.no <= r.to;
        var v = i.m * 100 + i.d;
        return r.from <= r.to ? v >= r.from && v <= r.to : v >= r.from || v <= r.to;
    }
    function splitLabel(s) {
        var m = /^(.*?)\s*\(([^()]*)\)$/.exec(s);
        return m ? { body: m[1], label: m[2] } : { body: s, label: '' };
    }

    function parseClosed(src) {
        if (!src) return [];
        return norm(src).replace(/(第\d(?:・\d)*)\s*,\s*(?=\d(?:,\d)*[日月火水木金土])/g, '$1・')
            .split(/[,;\n]/).map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) {
                var p = splitLabel(s), r = parseDateRange(p.body);
                return r ? { range: r, label: p.label } : { days: parseDays(p.body), label: p.label };
            });
    }
    function parseOpen(src) {
        if (!src) return [];
        return norm(src).split(/[;\n]/).map(function (s) { return s.trim(); }).filter(Boolean).map(function (s) {
            var p = splitLabel(s), i = p.body.search(/\d{1,2}:\d{2}/);
            var r = i > 0 && parseDateRange(p.body.slice(0, i));
            if (!r) throw new Error('HoursDock: 臨時の時間は「日付 時間」の形で指定してください: ' + s);
            return { range: r, times: parseTimes(p.body.slice(i)), label: p.label };
        });
    }

    // .ics の終日予定から休みを取り出す
    function parseIcs(text, match) {
        var out = [], lines = String(text).replace(/\r?\n[ \t]/g, '').split(/\r?\n/), ev = null;
        lines.forEach(function (l) {
            if (l === 'BEGIN:VEVENT') { ev = {}; return; }
            if (!ev) return;
            if (l === 'END:VEVENT') {
                if (ev.from && (ev.summary || '').indexOf(match) >= 0) {
                    out.push({
                        range: { from: ev.from, to: ev.to ? Math.max(ev.from, ev.to - 1) : ev.from },   // DTEND は終わりの翌日
                        label: ev.summary.replace(/\\([,;\\])/g, '$1')
                    });
                }
                ev = null; return;
            }
            var m = /^(DTSTART|DTEND)[^:]*:(\d{4})(\d{2})(\d{2})$/.exec(l);
            if (m) ev[m[1] === 'DTSTART' ? 'from' : 'to'] = dayNo(+m[2], +m[3], +m[4]);
            else if ((m = /^SUMMARY[^:]*:(.*)$/.exec(l))) ev.summary = m[1];
        });
        return out;
    }

    // ---------- 判定 ----------
    function matchDays(days, i) {
        var nth = Math.ceil(i.d / 7), hit = null;
        days.forEach(function (x) {
            if (x.w === i.w) {
                if (x.nth) { if (x.nth.indexOf(nth) >= 0) hit = 'nth'; }
                else if (!hit) hit = 'week';
            }
        });
        return hit;
    }
    function hasHoliday(days) { return days.some(function (x) { return x.holiday; }); }

    function Schedule(opts) {
        var o = extend(extend({}, DEFAULTS), opts || {});
        this.options = o;
        this.hours = parseHours(o.hours);
        this.closed = parseClosed(o.closed);
        this.open = parseOpen(o.open);
        this.labels = extend(extend({}, PRESETS[o.preset] || PRESETS.clinic), o.labels || {});
    }

    // 指定日の営業時間。優先順: 臨時の時間 > 日付指定の休み > 休みの曜日・祝日 > 通常の曜日
    Schedule.prototype.day = function (no) {
        var i = info(no), key = iso(no), holiday = has(HOLIDAYS, key) ? HOLIDAYS[key] : '';
        var k, c, times = null, level = '';
        var res = { date: key, weekday: WEEK[i.w], holiday: holiday, times: [], reason: '', special: false };
        for (k = 0; k < this.open.length; k++) {
            if (inRange(this.open[k].range, i)) {
                res.times = this.open[k].times; res.reason = this.open[k].label; res.special = true; return res;
            }
        }
        for (k = 0; k < this.closed.length; k++) {
            c = this.closed[k];
            if (c.range && inRange(c.range, i)) { res.reason = c.label; res.special = true; return res; }
        }
        for (k = 0; k < this.closed.length; k++) {
            c = this.closed[k];
            if (c.days && (matchDays(c.days, i) || (holiday && hasHoliday(c.days)))) {
                res.reason = c.label || (holiday && hasHoliday(c.days) ? holiday : ''); return res;
            }
        }
        if (holiday) {
            for (k = 0; k < this.hours.length; k++) if (hasHoliday(this.hours[k].days)) times = (times || []).concat(this.hours[k].times);
            if (times || this.options.holidays !== 'normal') {
                res.times = (times || []).slice().sort(byFrom); res.reason = holiday; return res;
            }
        }
        for (k = 0; k < this.hours.length; k++) {
            var hit = matchDays(this.hours[k].days, i);
            if (!hit) continue;
            if (hit === 'nth' && level !== 'nth') { times = []; level = 'nth'; }     // 第◯の指定は通常の曜日より優先
            if (hit === 'week' && level === 'nth') continue;
            level = level || hit;
            times = (times || []).concat(this.hours[k].times);
        }
        res.times = (times || []).slice().sort(byFrom);
        return res;
    };
    function byFrom(a, b) { return a.from - b.from; }

    Schedule.prototype.next = function (no, min) {
        for (var d = 0; d <= 120; d++) {
            var t = this.day(no + d).times;
            for (var k = 0; k < t.length; k++) {
                if (d > 0 || t[k].from > min) return { no: no + d, date: iso(no + d), time: fmt(t[k].from), days: d };
            }
        }
        return null;
    };

    Schedule.prototype.status = function (date) {
        var t = jst(date || new Date()), today = this.day(t.no), cur = null, k, s;
        // 前日の深夜営業が続いているか
        var y = this.day(t.no - 1).times;
        for (k = 0; k < y.length; k++) if (y[k].to > MIN_DAY && t.min + MIN_DAY < y[k].to) cur = { s: y[k], min: t.min + MIN_DAY };
        for (k = 0; k < today.times.length; k++) {
            s = today.times[k];
            if (t.min >= s.from && t.min < s.to) cur = { s: s, min: t.min };
        }
        var r = { status: '', isOpen: false, date: today.date, weekday: today.weekday, holiday: today.holiday, reason: today.reason, closesAt: '', lastAt: '', next: null };
        if (cur) {
            r.closesAt = fmtClock(cur.s.to);
            r.lastAt = cur.s.last != null ? fmtClock(cur.s.last) : '';
            r.isOpen = cur.s.last == null || cur.min < cur.s.last;      // 受付できるかどうか
            r.status = r.isOpen ? 'open' : 'last';
        } else if (!today.times.length) r.status = 'closed';
        else if (t.min < today.times[0].from) r.status = 'before';
        else if (t.min < today.times[today.times.length - 1].from) r.status = 'break';
        else r.status = 'after';
        if (!r.isOpen) r.next = this.next(t.no, t.min);

        var L = this.labels, detail = '';
        if (r.isOpen) detail = (r.lastAt ? L.lastUntil : L.closeUntil).replace('{time}', r.lastAt || r.closesAt);
        else if (r.next) {
            var n = info(r.next.no);
            detail = L.next.replace('{date}', r.next.days === 0 ? '本日' : (r.next.days === 1 ? '明日 ' : '') + n.m + '/' + n.d + '(' + WEEK[n.w] + ')').replace('{time}', r.next.time);
        }
        r.label = L[r.status];
        if (r.status === 'closed' && r.reason) r.label += '（' + r.reason + '）';
        r.detail = detail;
        r.holidayDataMissing = t.no > lastHoliday();
        return r;
    };

    // 週間の時間表。rows は時間帯ごと、cells は 月〜日＋祝
    Schedule.prototype.table = function () {
        var self = this, order = [1, 2, 3, 4, 5, 6, 0], slots = {}, notes = [];
        function key(t) { return t.from + '-' + t.to + '-' + t.last; }
        function put(t, col, v) {
            var s = slots[key(t)] || (slots[key(t)] = { t: t, cells: ['', '', '', '', '', '', '', ''] });
            if (s.cells[col] !== 'full') s.cells[col] = v;
        }
        self.hours.forEach(function (h) {
            h.days.forEach(function (d) {
                h.times.forEach(function (t) {
                    if (d.holiday) put(t, 7, 'full');
                    else put(t, order.indexOf(d.w), d.nth ? 'part' : 'full');
                });
                if (d.nth) notes.push('第' + d.nth.join('・') + WEEK[d.w] + '曜は ' + h.times.map(function (t) { return fmt(t.from) + '〜' + fmtClock(t.to); }).join('、'));
            });
        });
        self.closed.forEach(function (c) {
            if (!c.days) return;
            c.days.forEach(function (d) {
                var col = d.holiday ? 7 : order.indexOf(d.w), k;
                for (k in slots) if (slots[k].cells[col]) slots[k].cells[col] = d.nth ? 'part' : '';
                if (d.nth) notes.push('第' + d.nth.join('・') + WEEK[d.w] + '曜は休み');
            });
        });
        var rows = Object.keys(slots).map(function (k) { return slots[k]; }).sort(function (a, b) { return a.t.from - b.t.from || a.t.to - b.t.to; });
        // 祝日も曜日どおりなら、祝の列は出さない
        var noHol = self.options.holidays === 'normal' && !self.hours.concat(self.closed).some(function (h) { return h.days && hasHoliday(h.days); });
        if (noHol) rows.forEach(function (s) { s.cells.pop(); });
        return {
            head: ['月', '火', '水', '木', '金', '土', '日'].concat(noHol ? [] : ['祝']),
            rows: rows.map(function (s) {
                return { from: fmt(s.t.from), to: fmtClock(s.t.to), last: s.t.last != null ? fmtClock(s.t.last) : '', cells: s.cells };
            }),
            notes: notes.filter(function (n, i) { return notes.indexOf(n) === i; })
        };
    };

    // 検索エンジン向けの構造化データ。第◯曜日や祝日は、向こう days 日ぶんを日付指定で書き出す
    Schedule.prototype.jsonLd = function (base, days, date) {
        var EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
        var self = this, start = jst(date || new Date()).no, week = [], w, k;
        function hm(m) { m = m % MIN_DAY; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
        function plain(wd) {
            if (self.closed.some(function (c) { return c.days && c.days.some(function (d) { return d.w === wd && !d.nth; }); })) return [];
            var t = [];
            self.hours.forEach(function (h) { if (h.days.some(function (d) { return d.w === wd && !d.nth; })) t = t.concat(h.times); });
            return t.sort(byFrom);
        }
        function sig(t) { return t.map(function (x) { return x.from + '-' + x.to; }).join(); }
        var out = extend({ '@context': 'https://schema.org', '@type': 'LocalBusiness' }, base || {});
        out.openingHoursSpecification = [];
        out.specialOpeningHoursSpecification = [];
        for (w = 0; w < 7; w++) {
            week[w] = plain(w);
            week[w].forEach(function (t) {
                out.openingHoursSpecification.push({ '@type': 'OpeningHoursSpecification', dayOfWeek: EN[w], opens: hm(t.from), closes: hm(t.to) });
            });
        }
        for (k = 0; k < (days || 60); k++) {
            var d = self.day(start + k), wd = info(start + k).w;
            if (sig(d.times) === sig(week[wd])) continue;
            (d.times.length ? d.times : [{ from: 0, to: 0 }]).forEach(function (t) {
                out.specialOpeningHoursSpecification.push({ '@type': 'OpeningHoursSpecification', validFrom: d.date, validThrough: d.date, opens: hm(t.from), closes: hm(t.to) });
            });
        }
        if (!out.specialOpeningHoursSpecification.length) delete out.specialOpeningHoursSpecification;
        return out;
    };

    function lastHoliday() {
        var y = Object.keys(HOLIDAYS).sort().pop().slice(0, 4);
        return dayNo(+y, 12, 31);
    }
    // { 'YYYY-MM-DD': '名称' } / ['YYYY-MM-DD'] / 内閣府CSVの文字列 を受け取る
    function addHolidays(src) {
        var n = 0;
        function add(d, name) {
            var m = /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/.exec(String(d).trim());
            if (m) { HOLIDAYS[m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3])] = name || '祝日'; n++; }
        }
        if (typeof src === 'string') src.split(/\r?\n/).forEach(function (l) { var p = l.replace(/"/g, '').split(','); add(p[0], p[1]); });
        else if (Array.isArray(src)) src.forEach(function (d) { add(d); });
        else for (var k in src) if (has(src, k)) add(k, src[k]);
        instances.forEach(function (x) { x.refresh(); });
        return n;
    }

    // ---------- 画面 ----------
    var instances = [], warned = false;
    var CSS = '.hoursdock{display:inline-flex;align-items:center;gap:.5em;flex-wrap:wrap;line-height:1.5}' +
        '.hoursdock-badge{display:inline-flex;align-items:center;gap:.4em;padding:.2em .8em;border-radius:999px;font-weight:700;color:#fff;background:var(--hoursdock-off,#5f6b7a)}' +
        '.hoursdock-badge::before{content:"";width:.55em;height:.55em;border-radius:50%;background:currentColor}' +
        '.hoursdock[data-status=open] .hoursdock-badge{background:var(--hoursdock-open,#0b7a4b)}' +
        '.hoursdock[data-status=last] .hoursdock-badge,.hoursdock[data-status=break] .hoursdock-badge{background:var(--hoursdock-pause,#9a5b00)}' +
        '.hoursdock-detail{font-size:.92em}' +
        '.hoursdock-table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}' +
        '.hoursdock-table th,.hoursdock-table td{border:1px solid var(--hoursdock-line,#c9d1da);padding:.5em .3em;text-align:center}' +
        '.hoursdock-table thead th{background:var(--hoursdock-head,#eef2f6)}' +
        '.hoursdock-table .is-today{background:var(--hoursdock-today,#fff4d6)}' +
        '.hoursdock-table small{display:block;font-weight:400}' +
        '.hoursdock-notes{margin:.5em 0 0;padding:0;list-style:none;font-size:.9em}';

    function injectCss() {
        if (document.getElementById('hoursdock-css')) return;
        var s = document.createElement('style');
        s.id = 'hoursdock-css'; s.textContent = CSS;
        document.head.insertBefore(s, document.head.firstChild);     // サイト側の CSS で上書きできるよう先頭に入れる
    }
    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }

    function readOptions(node) {
        var o = {}, a = { hours: 'hours', closed: 'closed', open: 'open', holidays: 'holidays', preset: 'preset', ics: 'ics', icsMatch: 'ics-match' }, k, v;
        var from = node.getAttribute('data-from'), src = from ? document.querySelector(from) : node;
        if (!src) throw new Error('HoursDock: data-from の要素が見つかりません: ' + from);
        for (k in a) { v = src.getAttribute('data-' + a[k]); if (v != null) o[k] = v; }
        if (node.getAttribute('data-detail') === 'false') o.detail = false;
        v = src.getAttribute('data-labels');
        if (v) o.labels = JSON.parse(v);
        return o;
    }

    function Dock(node, opts) {
        this.el = node;
        this.view = node.getAttribute('data-hoursdock') || 'badge';
        this.schedule = new Schedule(extend(extend(extend({}, window.HOURSDOCK_CONFIG || {}), readOptions(node)), opts || {}));
        this.last = null;
        injectCss();
        this.refresh();
        var self = this, o = this.schedule.options;
        this.timer = setInterval(function () { self.refresh(); }, o.interval);
        if (o.ics && window.fetch) {
            window.fetch(o.ics).then(function (r) {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.text();
            }).then(function (t) {
                self.schedule.closed = parseIcs(t, o.icsMatch).concat(self.schedule.closed);
                self.refresh();
            }).catch(function (e) {
                node.setAttribute('data-ics-error', '');
                console.warn('HoursDock: 休診日カレンダーを読み込めませんでした', o.ics, e);
            });
        }
    }
    Dock.prototype.refresh = function () {
        var o = this.schedule.options, now = o.now ? o.now() : new Date(), s = this.schedule.status(now);
        var sig = this.view === 'table' ? s.date : [s.status, s.label, s.detail].join('|');
        if (s.holidayDataMissing && !warned) {
            warned = true;
            console.warn('HoursDock: 祝日データの収録期間を過ぎています。addHolidays() で追加してください。');
        }
        if (sig === this.last) return;
        this.last = sig;
        if (this.view === 'table') this.renderTable(s); else this.renderBadge(s);
        if (o.onChange) o.onChange(s, this.el);
        this.el.dispatchEvent(new CustomEvent('hoursdock:change', { bubbles: true, detail: s }));
    };
    Dock.prototype.renderBadge = function (s) {
        var n = this.el;
        n.classList.add('hoursdock');
        n.setAttribute('data-status', s.status);
        n.setAttribute('role', 'status');
        n.textContent = '';
        n.appendChild(el('span', 'hoursdock-badge', s.label));
        if (this.schedule.options.detail && s.detail) n.appendChild(el('span', 'hoursdock-detail', s.detail));
    };
    Dock.prototype.renderTable = function (s) {
        var t = this.schedule.table(), L = this.schedule.labels, tb = el('table', 'hoursdock-table'), tr = el('tr'), th;
        var today = s.holiday && t.head.length > 7 ? 7 : '月火水木金土日'.indexOf(s.weekday), TXT = { full: L.mark, part: L.part, '': L.none };
        th = el('th', '', L.colTime); th.scope = 'col'; tr.appendChild(th);
        t.head.forEach(function (h, i) { th = el('th', i === today ? 'is-today' : '', h); th.scope = 'col'; tr.appendChild(th); });
        var hd = el('thead'); hd.appendChild(tr); tb.appendChild(hd);
        var bd = el('tbody');
        t.rows.forEach(function (r) {
            tr = el('tr');
            th = el('th', '', r.from + '〜' + r.to); th.scope = 'row';
            if (r.last) th.appendChild(el('small', '', L.lastNote.replace('{time}', r.last)));
            tr.appendChild(th);
            r.cells.forEach(function (c, i) { tr.appendChild(el('td', i === today ? 'is-today' : '', TXT[c])); });
            bd.appendChild(tr);
        });
        tb.appendChild(bd);
        this.el.textContent = '';
        this.el.appendChild(tb);
        if (t.notes.length) {
            var ul = el('ul', 'hoursdock-notes');
            t.notes.forEach(function (n) { ul.appendChild(el('li', '', L.part + ' ' + n)); });
            this.el.appendChild(ul);
        }
    };
    Dock.prototype.destroy = function () {
        clearInterval(this.timer);
        instances = instances.filter(function (x) { return x !== this; }, this);
        delete this.el.__hoursdock;
    };

    function mount(node, opts) {
        if (node.__hoursdock) return node.__hoursdock;
        var d = new Dock(node, opts);
        node.__hoursdock = d; instances.push(d);
        return d;
    }
    function init(rootNode) {
        return Array.prototype.map.call((rootNode || document).querySelectorAll('[data-hoursdock]'), function (n) {
            try { return mount(n); } catch (e) { console.error(e.message, n); return null; }   // 1か所の書き間違いで他を止めない
        });
    }

    if (document) {
        document.addEventListener('visibilitychange', function () {
            if (!document.hidden) instances.forEach(function (x) { x.refresh(); });
        });
        if (!window.HOURSDOCK_CONFIG || window.HOURSDOCK_CONFIG.autoInit !== false) {
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); });
            else init();
        }
    }

    return {
        version: VERSION, init: init, mount: mount, addHolidays: addHolidays, presets: PRESETS, parseIcs: parseIcs,
        create: function (o) { return new Schedule(o); }
    };
});
