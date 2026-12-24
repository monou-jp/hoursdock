/*!
 * HoursDock v1.1.0 - 「診療中」「受付終了」「本日休診」を自動で切り替える表示ライブラリ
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
    else if (root) root.HoursDock = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function (window) {
    'use strict';

    var document = window && window.document;
    var VERSION = '1.1.0';
    var WEEK = '日月火水木金土';
    var MIN_DAY = 1440;

    // 内閣府公表の「国民の祝日・休日」（2026年・2027年）。
    // 公表済みの年はこの表を使い、それ以外の年は祝日法の規定から計算した推計値を使う。
    var HOLIDAYS = {
        '2026-01-01': '元日', '2026-01-12': '成人の日', '2026-02-11': '建国記念の日',
        '2026-02-23': '天皇誕生日', '2026-03-20': '春分の日', '2026-04-29': '昭和の日',
        '2026-05-03': '憲法記念日', '2026-05-04': 'みどりの日', '2026-05-05': 'こどもの日',
        '2026-05-06': '振替休日', '2026-07-20': '海の日', '2026-08-11': '山の日',
        '2026-09-21': '敬老の日', '2026-09-22': '国民の休日', '2026-09-23': '秋分の日',
        '2026-10-12': 'スポーツの日', '2026-11-03': '文化の日', '2026-11-23': '勤労感謝の日',
        '2027-01-01': '元日', '2027-01-11': '成人の日', '2027-02-11': '建国記念の日',
        '2027-02-23': '天皇誕生日', '2027-03-21': '春分の日', '2027-03-22': '振替休日',
        '2027-04-29': '昭和の日', '2027-05-03': '憲法記念日', '2027-05-04': 'みどりの日',
        '2027-05-05': 'こどもの日', '2027-07-19': '海の日', '2027-08-11': '山の日',
        '2027-09-20': '敬老の日', '2027-09-23': '秋分の日', '2027-10-11': 'スポーツの日',
        '2027-11-03': '文化の日', '2027-11-23': '勤労感謝の日'
    };
    var OFFICIAL = { 2026: true, 2027: true };   // 公表データがそろっている年
    var ESTIMATE_FROM = 2022, ESTIMATE_TO = 2099; // 推計する範囲（春分・秋分の近似式が使える範囲）

    var PRESETS = {
        clinic: {
            open: '診療中', last: '受付終了', before: '診療時間前', break: '休憩時間中',
            after: '本日の診療は終了しました', closed: '本日休診',
            lastUntil: '受付は{time}まで', closeUntil: '{time}まで診療', next: '次の診療: {date} {time}〜',
            soon: 'まもなく受付終了（{time}まで）',
            colTime: '診療時間', mark: '○', part: '△', none: '休', lastNote: '受付{time}まで',
            dayOpen: '診療', dayClosed: '休診', am: '午前', pm: '午後',
            noticeEmpty: 'この先{days}日間は、通常どおり診療します',
            calTitle: '{y}年{m}月', prevMonth: '前の月', nextMonth: '次の月',
            legendOpen: '診療日', legendAm: '午前のみ', legendPm: '午後のみ', legendClosed: '休診日'
        },
        shop: {
            open: '営業中', last: 'ラストオーダー終了', before: '営業時間前', break: '休憩時間中',
            after: '本日の営業は終了しました', closed: '本日定休日',
            lastUntil: 'ラストオーダー{time}', closeUntil: '{time}まで営業', next: '次の営業: {date} {time}〜',
            soon: 'まもなくラストオーダー（{time}）',
            colTime: '営業時間', mark: '○', part: '△', none: '休', lastNote: 'L.O.{time}',
            dayOpen: '営業', dayClosed: '休業', am: '昼', pm: '夜',
            noticeEmpty: 'この先{days}日間は、通常どおり営業します',
            calTitle: '{y}年{m}月', prevMonth: '前の月', nextMonth: '次の月',
            legendOpen: '営業日', legendAm: '昼のみ', legendPm: '夜のみ', legendClosed: '休業日'
        },
        office: {
            open: '受付中', last: '本日の受付終了', before: '受付時間前', break: '休憩時間中',
            after: '本日の受付は終了しました', closed: '本日休業',
            lastUntil: '受付は{time}まで', closeUntil: '{time}まで受付', next: '次の受付: {date} {time}〜',
            soon: 'まもなく受付終了（{time}まで）',
            colTime: '受付時間', mark: '○', part: '△', none: '休', lastNote: '最終{time}',
            dayOpen: '受付', dayClosed: '休業', am: '午前', pm: '午後',
            noticeEmpty: 'この先{days}日間は、通常どおり受付します',
            calTitle: '{y}年{m}月', prevMonth: '前の月', nextMonth: '次の月',
            legendOpen: '受付日', legendAm: '午前のみ', legendPm: '午後のみ', legendClosed: '休業日'
        }
    };

    var DEFAULTS = {
        hours: '', closed: '', open: '',
        holidays: 'closed',        // closed: 祝日は休み / normal: 曜日どおり（hours に「祝」があればそちらを優先）
        holidayEstimate: true,     // 公表データのない年は、祝日法から計算した祝日を使う
        preset: 'clinic',
        labels: null,              // PRESETS の文言を個別に上書き
        detail: true,              // 「受付は11:30まで」などの補足を出す
        soon: 0,                   // 受付終了（終了）の何分前から「まもなく」を出すか。0 で出さない
        days: 60,                  // notice: 何日先までのお知らせを出すか
        weekStart: 0,              // calendar: 週の始まり（0: 日曜 / 1: 月曜）
        jsonld: null,              // 構造化データを <head> に入れる（基本情報のオブジェクトまたは JSON）
        ics: '',                   // 休みの予定が入った .ics の URL（同一オリジン推奨）
        icsMatch: '休',            // この語を件名に含む終日予定を休みとして扱う
        css: true,                 // false で標準の CSS を入れない（CSP 環境では hoursdock.css を読み込む）
        cssNonce: '',              // CSP の nonce を <style> に付ける
        interval: 20000,
        now: null,                 // テスト用: 現在時刻を返す関数
        onChange: null
    };

    // ---------- 小道具 ----------
    function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
    function extend(to, from) {
        for (var k in from) {
            if (has(from, k) && from[k] != null && k !== '__proto__' && k !== 'constructor' && k !== 'prototype') to[k] = from[k];
        }
        return to;
    }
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
    function fmtClock(min) { return min === MIN_DAY ? '24:00' : (min > MIN_DAY ? '翌' : '') + fmt(min % MIN_DAY); }
    function tpl(s, v) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return has(v, k) ? v[k] : m; }); }

    // 日付は「日本時間の年月日」を UTC の通し日数に置き換えて扱う（閲覧者の端末の時差に影響されない）
    function dayNo(y, m, d) { return Math.round(Date.UTC(y, m - 1, d) / 864e5); }
    function info(no) {
        var d = new Date(no * 864e5);
        return { no: no, y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: d.getUTCDay() };
    }
    function iso(no) { var i = info(no); return i.y + '-' + pad(i.m) + '-' + pad(i.d); }
    function md(no) { var i = info(no); return i.m + '/' + i.d + '(' + WEEK[i.w] + ')'; }
    function jst(date) {
        var t = Math.floor(date.getTime() / 60000) + 540;
        return { no: Math.floor(t / MIN_DAY), min: ((t % MIN_DAY) + MIN_DAY) % MIN_DAY };
    }
    function toNo(date) {
        if (typeof date === 'string') {
            var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(date);
            if (m) return dayNo(+m[1], +m[2], +m[3]);
            date = new Date(date);
        }
        return jst(date || new Date()).no;
    }
    function validDate(y, m, d) { var i = info(dayNo(y, m, d)); return i.y === y && i.m === m && i.d === d; }
    function monthDays(y, m) { return info(dayNo(y, m + 1, 1) - 1).d; }

    // ---------- 祝日 ----------
    // 祝日法（2020年以降の規定）による計算。春分・秋分は近似式なので、公表後は公式データで上書きする
    function calcHolidays(y) {
        var h = {}, keys, k, d;
        function mon(m, n) { var w = info(dayNo(y, m, 1)).w; return 1 + (8 - w) % 7 + (n - 1) * 7; }
        function set(m, day, name) { h[dayNo(y, m, day)] = name; }
        var b = y - 1980;
        set(1, 1, '元日'); set(1, mon(1, 2), '成人の日'); set(2, 11, '建国記念の日'); set(2, 23, '天皇誕生日');
        set(3, Math.floor(20.8431 + 0.242194 * b - Math.floor(b / 4)), '春分の日');
        set(4, 29, '昭和の日'); set(5, 3, '憲法記念日'); set(5, 4, 'みどりの日'); set(5, 5, 'こどもの日');
        set(7, mon(7, 3), '海の日'); set(8, 11, '山の日'); set(9, mon(9, 3), '敬老の日');
        set(9, Math.floor(23.2488 + 0.242194 * b - Math.floor(b / 4)), '秋分の日');
        set(10, mon(10, 2), 'スポーツの日'); set(11, 3, '文化の日'); set(11, 23, '勤労感謝の日');
        keys = Object.keys(h).map(Number).sort(function (a, c) { return a - c; });
        var extra = {};
        // 国民の休日: 前日と翌日が祝日である日
        for (k = 1; k < keys.length; k++) if (keys[k] - keys[k - 1] === 2) extra[keys[k] - 1] = '国民の休日';
        // 振替休日: 祝日が日曜なら、その後で最も近い祝日でない日
        keys.forEach(function (n) {
            if (info(n).w !== 0) return;
            for (d = n + 1; has(h, d) || has(extra, d); d++) { /* 次へ */ }
            extra[d] = '振替休日';
        });
        var out = {};
        keys.forEach(function (n) { out[iso(n)] = h[n]; });
        for (k in extra) if (has(extra, k)) out[iso(+k)] = extra[k];
        return out;
    }
    var calcCache = {};
    function holidaysOf(y) {
        var out = {}, k, prefix = y + '-';
        if (!OFFICIAL[y] && y >= ESTIMATE_FROM && y <= ESTIMATE_TO) extend(out, calcCache[y] || (calcCache[y] = calcHolidays(y)));
        for (k in HOLIDAYS) if (has(HOLIDAYS, k) && k.indexOf(prefix) === 0) out[k] = HOLIDAYS[k];
        return out;
    }
    function holidayName(no, estimate) {
        var key = iso(no);
        if (has(HOLIDAYS, key)) return HOLIDAYS[key];
        var y = +key.slice(0, 4);
        if (OFFICIAL[y] || estimate === false || y < ESTIMATE_FROM || y > ESTIMATE_TO) return '';
        var c = calcCache[y] || (calcCache[y] = calcHolidays(y));
        return has(c, key) ? c[key] : '';
    }
    function lastOfficial() {
        var y = Object.keys(OFFICIAL).map(Number).sort(function (a, b) { return a - b; }).pop();
        return dayNo(y, 12, 31);
    }

    // ---------- 書式の解析 ----------
    function parseDays(src) {
        var s = src.replace(/曜日?/g, '').replace(/\s+/g, '')
            .replace(/(\d)[・,\/]第?(?=\d)/g, '$1・').replace(/(\d)[・,\/]最終/g, '$1・最終');
        var out = [], m, i, a, b;
        function week(w, nth) { out.push({ w: w, nth: nth || null }); }
        while (s) {
            if ((m = /^[・,\/]/.exec(s))) { /* 区切り */ }
            else if ((m = /^(?:第(\d(?:・\d)*)(・最終)?|(最終))([日月火水木金土]+)/.exec(s))) {
                a = m[1] ? m[1].split('・').map(Number) : [];
                if (a.some(function (n) { return n < 1 || n > 5; })) throw new Error('HoursDock: 第1〜第5で指定してください: ' + src);
                if (m[2] || m[3]) a.push(-1);                         // -1 は「最終◯曜」
                for (i = 0; i < m[4].length; i++) week(WEEK.indexOf(m[4][i]), a);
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
    function nthText(nth) {
        var n = nth.filter(function (x) { return x > 0; }), s = n.length ? '第' + n.join('・') : '';
        return nth.indexOf(-1) >= 0 ? s + (s ? '・' : '') + '最終' : s;
    }

    function parseTimes(src) {
        var list = src.split(',').map(function (t) { return t.replace(/[()]/g, ' ').replace(/\s+/g, ' ').trim(); }).filter(Boolean).map(function (t) {
            var m = /^(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})\s*(?:(?:\/|受付|LO|L\.O\.?)\s*(\d{1,2}:\d{2})\s*(?:まで)?)?$/i.exec(t);
            if (!m) throw new Error('HoursDock: 時間の指定を読み取れません: ' + t);
            var from = toMin(m[1]), to = toMin(m[2]), last = m[3] ? toMin(m[3]) : null;
            if (from >= MIN_DAY) throw new Error('HoursDock: 開始時刻は23:59までで指定してください: ' + t);
            if (to <= from) to += MIN_DAY;                       // 18:00-2:00 は翌日2時まで
            if (to - from > MIN_DAY) throw new Error('HoursDock: 24時間を超える時間帯は指定できません: ' + t);
            if (last != null && last < from) last += MIN_DAY;
            if (last != null && last > to) throw new Error('HoursDock: 受付終了が終了時刻より後です: ' + t);
            return { from: from, to: to, last: last };
        }).sort(byFrom);
        for (var k = 1; k < list.length; k++) {
            if (list[k].from < list[k - 1].to) throw new Error('HoursDock: 時間帯が重なっています: ' + src.trim());
        }
        return list;
    }
    function byFrom(a, b) { return a.from - b.from; }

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
        // 「(受付10:30まで)」のように時刻を含むかっこは理由ではなく時間の一部
        return m && !/\d{1,2}:\d{2}/.test(m[2]) ? { body: m[1], label: m[2] } : { body: s, label: '' };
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
    function unescapeIcs(s) {
        return s.replace(/\\([\\,;nN])/g, function (m, c) { return c === 'n' || c === 'N' ? ' ' : c; });
    }
    function parseIcs(text, match) {
        var out = [], lines = String(text).replace(/\r?\n[ \t]/g, '').split(/\r?\n/), ev = null, nest = 0;
        if (match == null) match = '休';
        lines.forEach(function (l) {
            l = l.replace(/\s+$/, '');
            if (l === 'BEGIN:VEVENT') { ev = {}; nest = 0; return; }
            if (!ev) return;
            if (/^BEGIN:/.test(l)) { nest++; return; }              // VALARM など、予定の中の部品は読まない
            if (nest && /^END:/.test(l)) { nest--; return; }
            if (nest) return;
            if (l === 'END:VEVENT') {
                if (ev.from != null && !ev.cancelled && (ev.summary || '').indexOf(match) >= 0) {
                    out.push({
                        range: { from: ev.from, to: ev.to ? Math.max(ev.from, ev.to - 1) : ev.from },   // DTEND は終わりの翌日
                        label: ev.summary
                    });
                }
                ev = null; return;
            }
            var m = /^(DTSTART|DTEND)(?:;[^:]*)?:(\d{4})(\d{2})(\d{2})$/.exec(l);
            if (m) ev[m[1] === 'DTSTART' ? 'from' : 'to'] = dayNo(+m[2], +m[3], +m[4]);
            else if ((m = /^SUMMARY(?:;[^:]*)?:(.*)$/.exec(l))) ev.summary = unescapeIcs(m[1]);
            else if (/^STATUS(?:;[^:]*)?:CANCELLED$/i.test(l)) ev.cancelled = true;
        });
        return out;
    }

    // ---------- 判定 ----------
    function matchDays(days, i) {
        var nth = Math.ceil(i.d / 7), lastWeek = i.d + 7 > monthDays(i.y, i.m), hit = null;
        days.forEach(function (x) {
            if (x.w === i.w) {
                if (x.nth) { if (x.nth.indexOf(nth) >= 0 || (lastWeek && x.nth.indexOf(-1) >= 0)) hit = 'nth'; }
                else if (!hit) hit = 'week';
            }
        });
        return hit;
    }
    function hasHoliday(days) { return days.some(function (x) { return x.holiday; }); }
    function pubTimes(t) {
        return t.map(function (x) { return { from: fmt(x.from), to: fmtClock(x.to), last: x.last != null ? fmtClock(x.last) : '' }; });
    }
    function timesText(t) { return t.map(function (x) { return fmt(x.from) + '〜' + fmtClock(x.to); }).join('、'); }

    function Schedule(opts) {
        var o = extend(extend({}, DEFAULTS), opts || {});
        this.options = o;
        this.hours = parseHours(o.hours);
        this.closed = parseClosed(o.closed);
        this.open = parseOpen(o.open);
        this.labels = extend(extend({}, has(PRESETS, o.preset) ? PRESETS[o.preset] : PRESETS.clinic), o.labels || {});
    }

    // 指定日の営業時間。優先順: 臨時の時間 > 日付指定の休み > 休みの曜日・祝日 > 通常の曜日
    // irregular は「いつもの曜日どおりではない日」（臨時の時間・日付指定の休み・祝日による変更）
    Schedule.prototype.day = function (no) {
        if (typeof no !== 'number') no = toNo(no);
        var i = info(no), key = iso(no), holiday = holidayName(no, this.options.holidayEstimate);
        var k, c, times = null, level = '';
        var res = { date: key, weekday: WEEK[i.w], holiday: holiday, times: [], reason: '', special: false, irregular: false };
        for (k = 0; k < this.open.length; k++) {
            if (inRange(this.open[k].range, i)) {
                res.times = this.open[k].times; res.reason = this.open[k].label; res.special = res.irregular = true; return res;
            }
        }
        for (k = 0; k < this.closed.length; k++) {
            c = this.closed[k];
            if (c.range && inRange(c.range, i)) { res.reason = c.label; res.special = res.irregular = true; return res; }
        }
        for (k = 0; k < this.closed.length; k++) {
            c = this.closed[k];
            var byWeek = c.days && matchDays(c.days, i), byHoliday = c.days && holiday && hasHoliday(c.days);
            if (byWeek || byHoliday) {
                res.reason = c.label || (byHoliday ? holiday : '');
                res.irregular = !byWeek && this.weekTimes(i).length > 0;     // 祝日のせいで休みになった日だけ
                return res;
            }
        }
        if (holiday) {
            for (k = 0; k < this.hours.length; k++) if (hasHoliday(this.hours[k].days)) times = (times || []).concat(this.hours[k].times);
            if (times || this.options.holidays !== 'normal') {
                res.times = (times || []).slice().sort(byFrom); res.reason = holiday;
                res.irregular = timesText(res.times) !== timesText(this.weekTimes(i));
                return res;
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
    // 祝日や臨時の指定がなかった場合の、その日の時間（お知らせに出すかどうかの判定用）
    Schedule.prototype.weekTimes = function (i) {
        var k, times = [], level = '';
        for (k = 0; k < this.closed.length; k++) if (this.closed[k].days && matchDays(this.closed[k].days, i)) return [];
        for (k = 0; k < this.hours.length; k++) {
            var hit = matchDays(this.hours[k].days, i);
            if (!hit) continue;
            if (hit === 'nth' && level !== 'nth') { times = []; level = 'nth'; }
            if (hit === 'week' && level === 'nth') continue;
            level = level || hit;
            times = times.concat(this.hours[k].times);
        }
        return times.sort(byFrom);
    };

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
        for (k = 0; k < y.length; k++) {
            if (y[k].to > MIN_DAY && t.min + MIN_DAY >= y[k].from && t.min + MIN_DAY < y[k].to) cur = { s: y[k], min: t.min + MIN_DAY };
        }
        for (k = 0; k < today.times.length; k++) {
            s = today.times[k];
            if (t.min >= s.from && t.min < s.to) cur = { s: s, min: t.min };
        }
        var r = {
            status: '', isOpen: false, soon: false, date: today.date, weekday: today.weekday, holiday: today.holiday,
            reason: today.reason, special: today.special, closesAt: '', lastAt: '', next: null
        };
        if (cur) {
            r.closesAt = fmtClock(cur.s.to);
            r.lastAt = cur.s.last != null ? fmtClock(cur.s.last) : '';
            r.isOpen = cur.s.last == null || cur.min < cur.s.last;      // 受付できるかどうか
            r.status = r.isOpen ? 'open' : 'last';
            if (r.isOpen && +this.options.soon > 0) r.soon = (cur.s.last != null ? cur.s.last : cur.s.to) - cur.min <= +this.options.soon;
        } else if (!today.times.length) r.status = 'closed';
        else if (t.min < today.times[0].from) r.status = 'before';
        else if (t.min < today.times[today.times.length - 1].from) r.status = 'break';
        else r.status = 'after';
        if (!r.isOpen) r.next = this.next(t.no, t.min);

        var L = this.labels, detail = '';
        if (r.isOpen) detail = tpl(r.soon ? L.soon : r.lastAt ? L.lastUntil : L.closeUntil, { time: r.lastAt || r.closesAt });
        else if (r.next) {
            var n = info(r.next.no);
            detail = tpl(L.next, {
                date: r.next.days === 0 ? '本日' : (r.next.days === 1 ? '明日 ' : '') + n.m + '/' + n.d + '(' + WEEK[n.w] + ')',
                time: r.next.time
            });
        }
        r.label = r.status === 'closed' ? closedLabel(L, r.reason) : L[r.status];
        r.detail = detail;
        r.holidayDataMissing = t.no > lastOfficial();
        r.holidayEstimated = r.holidayDataMissing && this.options.holidayEstimate !== false;
        return r;
    };

    // 指定日から count 日のうち、いつもと違う日（臨時休診・祝日・臨時診療）。続いた休みは1件にまとめる
    Schedule.prototype.upcoming = function (count, date) {
        var start = toNo(date), out = [], prev = null, k, d;
        for (k = 0; k < (count || this.options.days || 60); k++) {
            d = this.day(start + k);
            if (!d.irregular) { prev = null; continue; }
            var open = d.times.length > 0;
            if (prev && !open && !prev.open && prev.reason === d.reason) { prev.to = d.date; prev.days++; continue; }
            prev = { from: d.date, to: d.date, days: 1, open: open, times: pubTimes(d.times), reason: d.reason, holiday: d.holiday };
            out.push(prev);
            if (open) prev = null;
        }
        return out;
    };

    // 月の一覧（カレンダー用）
    Schedule.prototype.month = function (y, m) {
        var first = dayNo(y, m, 1), n = monthDays(y, m), days = [], k, AM = 13 * 60, PM = 12 * 60;
        function isAm(x) { return x.to <= AM; }
        function isPm(x) { return x.from >= PM; }
        for (k = 0; k < n; k++) days.push(this.day(first + k));
        // 「午前のみ」「午後のみ」は、その月にもう一方の時間帯がある日に限って付ける（夜だけの店は毎日○）
        var all = [].concat.apply([], days.map(function (d) { return d.times; }));
        var hasAm = all.some(isAm), hasPm = all.some(isPm);
        return days.map(function (d, k) {
            var t = d.times, part = !t.length ? 'none' : 'full';
            if (t.length && hasAm && hasPm) {
                if (t.every(isAm)) part = 'am';
                else if (t.every(isPm)) part = 'pm';
            }
            return {
                date: d.date, day: k + 1, weekday: d.weekday, w: info(first + k).w, holiday: d.holiday, reason: d.reason,
                open: t.length > 0, part: part, irregular: d.irregular, times: pubTimes(t)
            };
        });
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
                if (d.nth) notes.push(nthText(d.nth) + WEEK[d.w] + '曜は ' + timesText(h.times));
            });
        });
        self.closed.forEach(function (c) {
            if (!c.days) return;
            c.days.forEach(function (d) {
                var col = d.holiday ? 7 : order.indexOf(d.w), k;
                for (k in slots) if (slots[k].cells[col]) slots[k].cells[col] = d.nth ? 'part' : '';
                if (d.nth) notes.push(nthText(d.nth) + WEEK[d.w] + '曜は休み');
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
        var self = this, start = toNo(date), week = [], w, k;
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

    // { 'YYYY-MM-DD': '名称' } / ['YYYY-MM-DD'] / 内閣府CSVの文字列 を受け取る
    // 1年ぶん（10日以上）がまとめて渡された年は、推計をやめて渡されたデータだけを使う
    function addHolidays(src) {
        var n = 0, years = {}, y;
        function add(d, name) {
            var m = /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/.exec(String(d).trim());
            if (m && validDate(+m[1], +m[2], +m[3])) {
                HOLIDAYS[m[1] + '-' + pad(+m[2]) + '-' + pad(+m[3])] = name ? String(name).trim() : '祝日';
                years[m[1]] = (years[m[1]] || 0) + 1; n++;
            }
        }
        if (typeof src === 'string') src.split(/\r?\n/).forEach(function (l) { var p = l.replace(/"/g, '').split(','); add(p[0], p[1]); });
        else if (Array.isArray(src)) src.forEach(function (d) { add(d); });
        else if (src) for (var k in src) if (has(src, k)) add(k, src[k]);
        for (y in years) if (has(years, y) && years[y] >= 10) OFFICIAL[y] = true;
        instances.forEach(function (x) { x.last = null; x.refresh(); });
        return n;
    }

    // 設定の書き間違いを、表示せずに確かめる
    function validate(o) {
        var errors = [], warnings = [], P = { hours: parseHours, closed: parseClosed, open: parseOpen };
        o = o || {};
        Object.keys(P).forEach(function (k) {
            try { P[k](o[k]); } catch (e) { errors.push({ field: k, message: e.message }); }
        });
        if (!String(o.hours || '').trim() && !String(o.open || '').trim()) warnings.push({ field: 'hours', message: 'HoursDock: 時間（hours）が指定されていません' });
        if (o.preset && !has(PRESETS, o.preset)) warnings.push({ field: 'preset', message: 'HoursDock: preset は clinic / shop / office のいずれかです: ' + o.preset });
        if (o.holidays && o.holidays !== 'closed' && o.holidays !== 'normal') warnings.push({ field: 'holidays', message: 'HoursDock: holidays は closed / normal のいずれかです: ' + o.holidays });
        return { ok: !errors.length, errors: errors, warnings: warnings };
    }

    // ---------- 画面 ----------
    var instances = [], warned = false, uid = 0;
    var CSS = '.hoursdock{display:inline-flex;align-items:center;gap:.5em;flex-wrap:wrap;line-height:1.5}' +
        '.hoursdock-badge{display:inline-flex;align-items:center;gap:.4em;padding:.2em .8em;border-radius:999px;font-weight:700;color:#fff;background:var(--hoursdock-off,#5f6b7a)}' +
        '.hoursdock-badge::before{content:"";width:.55em;height:.55em;border-radius:50%;background:currentColor}' +
        '.hoursdock[data-status=open] .hoursdock-badge{background:var(--hoursdock-open,#0b7a4b)}' +
        '.hoursdock[data-status=last] .hoursdock-badge,.hoursdock[data-status=break] .hoursdock-badge,.hoursdock[data-soon] .hoursdock-badge{background:var(--hoursdock-pause,#9a5b00)}' +
        '.hoursdock-detail{font-size:.92em}' +
        '.hoursdock-sr{position:absolute;width:1px;height:1px;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
        '.hoursdock-table,.hoursdock-cal table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}' +
        '.hoursdock-table th,.hoursdock-table td,.hoursdock-cal th,.hoursdock-cal td{border:1px solid var(--hoursdock-line,#c9d1da);padding:.5em .3em;text-align:center}' +
        '.hoursdock-table thead th,.hoursdock-cal thead th{background:var(--hoursdock-head,rgba(127,140,155,.15))}' +
        '.hoursdock-table .is-today{background:var(--hoursdock-today,rgba(240,165,0,.2))}' +
        '.hoursdock-table small{display:block;font-weight:400}' +
        '.hoursdock-notes,.hoursdock-notice{margin:.5em 0 0;padding:0;list-style:none;font-size:.9em}' +
        '.hoursdock-notice{font-size:1em;margin:0}.hoursdock-notice li{padding:.4em 0;border-bottom:1px solid var(--hoursdock-line,#c9d1da)}' +
        '.hoursdock-notice time{font-weight:700;margin-right:.5em;font-variant-numeric:tabular-nums}' +
        '.hoursdock-notice .is-closed .hoursdock-notice-text{color:var(--hoursdock-alert,#c0392b);font-weight:700}' +
        '.hoursdock-cal{max-width:30rem}.hoursdock-cal table{table-layout:fixed}.hoursdock-cal td{padding:.3em 0;height:3.2em;vertical-align:top}' +
        '.hoursdock-cal-head{display:flex;align-items:center;justify-content:space-between;gap:.5em;margin-bottom:.4em;font-weight:700;font-size:1.1em}' +
        '.hoursdock-cal-head button{font:inherit;font-size:.9em;min-width:2.6em;min-height:2.4em;border:1px solid var(--hoursdock-line,#c9d1da);border-radius:.4em;background:transparent;color:inherit;cursor:pointer}' +
        '.hoursdock-cal-head button:disabled{opacity:.35;cursor:default}' +
        '.hoursdock-cal-day{display:block;font-weight:700}.hoursdock-cal-mark{display:block;font-size:.78em}' +
        '.hoursdock-cal .is-sun .hoursdock-cal-day,.hoursdock-cal .is-holiday .hoursdock-cal-day{color:var(--hoursdock-sun,#d0393b)}' +
        '.hoursdock-cal .is-sat .hoursdock-cal-day{color:var(--hoursdock-sat,#2a6fdb)}' +
        '.hoursdock-cal .is-closed{background:var(--hoursdock-closed,rgba(95,107,122,.16))}' +
        '.hoursdock-cal .is-am,.hoursdock-cal .is-pm{background:var(--hoursdock-half,rgba(154,91,0,.12))}' +
        '.hoursdock-cal .is-irregular .hoursdock-cal-mark{font-weight:700;text-decoration:underline}' +
        '.hoursdock-cal .is-today{outline:3px solid var(--hoursdock-open,#0b7a4b);outline-offset:-3px}' +
        '.hoursdock-cal-legend{display:flex;flex-wrap:wrap;gap:.2em 1em;margin:.5em 0 0;padding:0;list-style:none;font-size:.85em}' +
        '.hoursdock-cal-legend span{display:inline-block;min-width:1.6em;margin-right:.3em;padding:0 .3em;text-align:center;border:1px solid var(--hoursdock-line,#c9d1da)}';

    function injectCss(nonce) {
        if (!document || document.getElementById('hoursdock-css')) return;
        var s = document.createElement('style');
        s.id = 'hoursdock-css'; s.textContent = CSS;
        if (nonce) s.setAttribute('nonce', nonce);
        document.head.insertBefore(s, document.head.firstChild);     // サイト側の CSS で上書きできるよう先頭に入れる
    }
    function el(tag, cls, text) {
        var e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    }

    function readOptions(node) {
        var o = {}, k, v, a = {
            hours: 'hours', closed: 'closed', open: 'open', holidays: 'holidays', preset: 'preset', ics: 'ics', icsMatch: 'ics-match',
            soon: 'soon', days: 'days', weekStart: 'week-start'
        };
        var from = node.getAttribute('data-from'), src = from ? document.querySelector(from) : node;
        if (!src) throw new Error('HoursDock: data-from の要素が見つかりません: ' + from);
        if (from && !src.hasAttribute('data-hours') && !src.hasAttribute('data-open')) {
            throw new Error('HoursDock: data-from の要素に data-hours がありません（id の重複などで別の要素を指していないか確認してください）: ' + from);
        }
        for (k in a) { v = src.getAttribute('data-' + a[k]); if (v != null) o[k] = v; }
        // 表示ごとに変えたい項目は、data-from を使っていても自分の要素の指定を優先する
        ['soon', 'days', 'weekStart'].forEach(function (k) { var x = node.getAttribute('data-' + a[k]); if (x != null) o[k] = x; });
        if (o.weekStart != null) o.weekStart = /^(1|mon|月)$/.test(o.weekStart) ? 1 : 0;
        if (node.getAttribute('data-detail') === 'false') o.detail = false;
        v = src.getAttribute('data-labels');
        if (v) o.labels = JSON.parse(v);
        v = node.getAttribute('data-jsonld');
        if (v != null) o.jsonld = v.trim() ? JSON.parse(v) : {};
        return o;
    }

    function Dock(node, opts) {
        this.el = node;
        this.view = node.getAttribute('data-hoursdock') || 'badge';
        if (!/^(badge|table|calendar|notice)$/.test(this.view)) throw new Error('HoursDock: 表示の種類は badge / table / calendar / notice のいずれかです: ' + this.view);
        this.schedule = new Schedule(extend(extend(extend({}, window.HOURSDOCK_CONFIG || {}), readOptions(node)), opts || {}));
        this.last = null;
        this.offset = 0;              // calendar: 今月からのずれ
        var self = this, o = this.schedule.options;
        if (o.css !== false) injectCss(o.cssNonce);
        this.refresh();
        this.timer = setInterval(function () { self.refresh(); }, Math.max(1000, +o.interval || 20000));
        if (o.ics && window.fetch) {
            window.fetch(o.ics, { credentials: 'same-origin' }).then(function (r) {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.text();
            }).then(function (t) {
                if (!self.timer) return;      // 読み込み中に destroy された
                self.schedule.closed = parseIcs(t, o.icsMatch).concat(self.schedule.closed);
                node.removeAttribute('data-ics-error');
                self.last = null;
                self.refresh();
            }).catch(function (e) {
                node.setAttribute('data-ics-error', '');
                if (window.console) console.warn('HoursDock: 休診日カレンダーを読み込めませんでした', o.ics, e);
            });
        }
    }
    Dock.prototype.now = function () { var o = this.schedule.options; return o.now ? o.now() : new Date(); };
    Dock.prototype.refresh = function () {
        var o = this.schedule.options, now = this.now(), s = this.schedule.status(now);
        var sig = this.view === 'badge' ? [s.status, s.label, s.detail, s.soon].join('|') : s.date + '|' + this.offset;
        if (s.holidayDataMissing && !warned && window.console) {
            warned = true;
            console.warn(o.holidayEstimate !== false
                ? 'HoursDock: 祝日の公表データがない年のため、祝日法から計算した祝日で判定しています。公表後は addHolidays() で追加してください。'
                : 'HoursDock: 祝日データの収録期間を過ぎています。addHolidays() で追加してください。');
        }
        if (sig !== this.last) {
            this.last = sig;
            if (this.view === 'table') this.renderTable(s);
            else if (this.view === 'calendar') this.renderCalendar(s);
            else if (this.view === 'notice') this.renderNotice(now);
            else this.renderBadge(s);
            if (o.jsonld) this.renderJsonLd(now);
        }
        // onChange と hoursdock:change は、表示の種類によらず状態が変わったときだけ
        var st = [s.status, s.label, s.detail, s.soon].join('|');
        if (st === this.lastStatus) return;
        this.lastStatus = st;
        if (o.onChange) o.onChange(s, this.el);
        if (typeof CustomEvent === 'function') this.el.dispatchEvent(new CustomEvent('hoursdock:change', { bubbles: true, detail: s }));
    };
    Dock.prototype.renderBadge = function (s) {
        var n = this.el;
        n.classList.add('hoursdock');
        n.setAttribute('data-status', s.status);
        if (s.soon) n.setAttribute('data-soon', ''); else n.removeAttribute('data-soon');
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
            if (r.last) th.appendChild(el('small', '', tpl(L.lastNote, { time: r.last })));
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
    // 「本日休診（年末年始）」。理由に「休診」などを含むときは「本日臨時休診（学会）」のように重ねない
    function closedLabel(L, reason) {
        if (!reason) return L.closed;
        if (L.dayClosed && reason.indexOf(L.dayClosed) >= 0 && /^本日/.test(L.closed)) return '本日' + reason;
        return L.closed + '（' + reason + '）';
    }
    function noticeText(x, L) {
        var fromNo = toNo(x.from), toN = toNo(x.to);
        var date = md(fromNo) + (x.days > 1 ? '〜' + md(toN) : '');
        var times = x.times.map(function (t) { return t.from + '〜' + t.to; }).join('、');
        var text = x.open ? (x.reason || L.dayOpen) + ' ' + times
            : !x.reason ? L.dayClosed : x.reason.indexOf(L.dayClosed) >= 0 ? x.reason : L.dayClosed + '（' + x.reason + '）';
        return { date: date, text: text };
    }
    Dock.prototype.renderNotice = function (now) {
        var o = this.schedule.options, L = this.schedule.labels, list = this.schedule.upcoming(+o.days || 60, now);
        this.el.textContent = '';
        if (!list.length) { this.el.appendChild(el('p', 'hoursdock-notice-empty', tpl(L.noticeEmpty, { days: +o.days || 60 }))); return; }
        var ul = el('ul', 'hoursdock-notice');
        list.forEach(function (x) {
            var t = noticeText(x, L), li = el('li', x.open ? 'is-open' : 'is-closed'), tm = el('time', '', t.date);
            tm.setAttribute('datetime', x.from);
            li.appendChild(tm);
            li.appendChild(el('span', 'hoursdock-notice-text', t.text));
            ul.appendChild(li);
        });
        this.el.appendChild(ul);
    };
    Dock.prototype.renderCalendar = function (s) {
        var self = this, L = this.schedule.labels, ws = +this.schedule.options.weekStart === 1 ? 1 : 0;
        if (!this.cal) {
            var head = el('div', 'hoursdock-cal-head'), prev = el('button', '', '‹'), next = el('button', '', '›'), title = el('span', 'hoursdock-cal-title');
            prev.type = next.type = 'button';
            prev.setAttribute('aria-label', L.prevMonth); next.setAttribute('aria-label', L.nextMonth);
            prev.onclick = function () { self.move(-1); }; next.onclick = function () { self.move(1); };
            title.setAttribute('aria-live', 'polite');
            head.appendChild(prev); head.appendChild(title); head.appendChild(next);
            this.cal = { head: head, prev: prev, next: next, title: title, body: el('div') };
            this.el.textContent = '';
            this.el.classList.add('hoursdock-cal');
            this.el.appendChild(head); this.el.appendChild(this.cal.body);
        }
        var base = info(toNo(s.date)), y = base.y, m = base.m + this.offset;
        while (m > 12) { m -= 12; y++; }
        while (m < 1) { m += 12; y--; }
        var days = this.schedule.month(y, m), MARK = { full: L.mark, am: L.am, pm: L.pm, none: L.none };
        this.cal.title.textContent = tpl(L.calTitle, { y: y, m: m });
        this.cal.prev.disabled = this.offset <= -12; this.cal.next.disabled = this.offset >= 12;
        var tb = el('table'), tr = el('tr'), k, th;
        for (k = 0; k < 7; k++) { th = el('th', '', WEEK[(k + ws) % 7]); th.scope = 'col'; tr.appendChild(th); }
        var hd = el('thead'); hd.appendChild(tr); tb.appendChild(hd);
        var bd = el('tbody'), lead = (days[0].w - ws + 7) % 7;
        tr = el('tr');
        for (k = 0; k < lead; k++) tr.appendChild(el('td', 'is-outside'));
        days.forEach(function (d) {
            var cls = ['is-' + (d.part === 'none' ? 'closed' : d.part === 'full' ? 'open' : d.part)];
            if (d.w === 0) cls.push('is-sun'); if (d.w === 6) cls.push('is-sat');
            if (d.holiday) cls.push('is-holiday'); if (d.irregular) cls.push('is-irregular');
            if (d.date === s.date) cls.push('is-today');
            var td = el('td', cls.join(' ')), desc = m + '月' + d.day + '日(' + d.weekday + ') ' +
                (d.open ? d.times.map(function (t) { return t.from + '〜' + t.to; }).join('、') : L.dayClosed) +
                (d.reason ? '（' + d.reason + '）' : '');
            td.title = desc;
            td.appendChild(el('span', 'hoursdock-cal-day', String(d.day)));
            td.appendChild(el('span', 'hoursdock-cal-mark', MARK[d.part]));
            td.appendChild(el('span', 'hoursdock-sr', desc));
            td.children[0].setAttribute('aria-hidden', 'true'); td.children[1].setAttribute('aria-hidden', 'true');
            if (d.date === s.date) td.setAttribute('aria-current', 'date');
            tr.appendChild(td);
            if (tr.children.length === 7) { bd.appendChild(tr); tr = el('tr'); }
        });
        if (tr.children.length) { while (tr.children.length < 7) tr.appendChild(el('td', 'is-outside')); bd.appendChild(tr); }
        tb.appendChild(bd);
        var legend = el('ul', 'hoursdock-cal-legend');
        [[L.mark, L.legendOpen], [L.am, L.legendAm], [L.pm, L.legendPm], [L.none, L.legendClosed]].forEach(function (x, i) {
            var used = days.some(function (d) { return d.part === ['full', 'am', 'pm', 'none'][i]; });
            if (!used) return;
            var li = el('li'); li.appendChild(el('span', '', x[0])); li.appendChild(document.createTextNode(x[1])); legend.appendChild(li);
        });
        // その月の、いつもと違う日の説明
        var notes = el('ul', 'hoursdock-notes'), first = toNo(days[0].date);
        this.schedule.upcoming(days.length, iso(first)).forEach(function (x) {
            var t = noticeText(x, L); notes.appendChild(el('li', '', t.date + ' ' + t.text));
        });
        this.cal.body.textContent = '';
        this.cal.body.appendChild(tb); this.cal.body.appendChild(legend);
        if (notes.children.length) this.cal.body.appendChild(notes);
    };
    Dock.prototype.move = function (n) {
        this.offset = Math.max(-12, Math.min(12, this.offset + n));
        this.refresh();
    };
    Dock.prototype.renderJsonLd = function (now) {
        var o = this.schedule.options, base = typeof o.jsonld === 'object' ? o.jsonld : {};
        if (!this.ld) {
            this.ld = document.createElement('script');
            this.ld.type = 'application/ld+json';
            this.ld.id = 'hoursdock-jsonld-' + (++uid);
            document.head.appendChild(this.ld);
        }
        this.ld.textContent = JSON.stringify(this.schedule.jsonLd(base, 60, now)).replace(/</g, '\\u003c');
    };
    Dock.prototype.destroy = function () {
        clearInterval(this.timer);
        this.timer = null;
        if (this.ld && this.ld.parentNode) this.ld.parentNode.removeChild(this.ld);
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
            try { return mount(n); } catch (e) {
                n.setAttribute('data-hoursdock-error', e.message);
                if (window.console) console.error(e.message, n);
                return null;
            }   // 1か所の書き間違いで他を止めない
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
        validate: validate, css: CSS,
        holidays: function (y) { return holidaysOf(+y); },
        holiday: function (date) { return holidayName(toNo(date)); },
        create: function (o) { return new Schedule(o); }
    };
});
