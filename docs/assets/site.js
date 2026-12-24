// ドキュメントサイト共通: コードのコピーボタンと、デモの「確認したい日時」
(function () {
    'use strict';

    // ---- コードのコピー ----
    function addCopy(pre) {
        if (pre.parentNode.classList.contains('code-wrap')) return;
        var wrap = document.createElement('div');
        wrap.className = 'code-wrap';
        pre.parentNode.insertBefore(wrap, pre);
        wrap.appendChild(pre);
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'copy'; b.textContent = 'コピー';
        b.addEventListener('click', function () {
            var text = pre.textContent;
            var done = function () { b.textContent = 'コピーしました'; setTimeout(function () { b.textContent = 'コピー'; }, 1600); };
            if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, function () { b.textContent = 'コピーできませんでした'; });
            else {
                var r = document.createRange(); r.selectNodeContents(pre);
                var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
                try { document.execCommand('copy'); done(); } catch (e) { b.textContent = '選択しました'; }
            }
        });
        wrap.appendChild(b);
    }
    window.HDSite = { addCopy: addCopy };

    // ---- デモの日時 ----
    // HOURSDOCK_CONFIG.now から fake を参照する。fake が null なら現在時刻
    var fake = null;
    window.HDSite.now = function () { return fake || new Date(); };
    function setTime(v) {
        fake = v ? new Date(v + ':00+09:00') : null;
        document.querySelectorAll('[data-hoursdock]').forEach(function (e) { if (e.__hoursdock && !e.hasAttribute('data-realtime')) e.__hoursdock.refresh(); });
    }

    document.addEventListener('DOMContentLoaded', function () {
        document.querySelectorAll('pre:not(.nocopy)').forEach(addCopy);

        var input = document.getElementById('demo-time');
        if (!input) return;
        var chips = document.querySelectorAll('[data-time]');
        function press(btn) { chips.forEach(function (c) { c.setAttribute('aria-pressed', c === btn ? 'true' : 'false'); }); }
        input.addEventListener('input', function () { press(null); setTime(input.value); });
        chips.forEach(function (b) {
            b.addEventListener('click', function () {
                press(b);
                input.value = b.getAttribute('data-time');
                setTime(input.value);
            });
        });
        var real = document.getElementById('demo-real');
        if (real) real.addEventListener('click', function () {
            press(null);
            var t = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16);
            input.value = t; setTime('');
        });
        setTime(input.value);
    });
})();
