/* SOCready: SOC analyst training, shift simulator and interview prep */
(function () {
  'use strict';

  var UNITS = window.UNITS, LESSONS = window.LESSONS, BANK = window.BANK || [];
  var CASES = window.CASES, IQ = window.IQ, ICATS = window.ICATS, TRIAGE = window.TRIAGE;
  var $app = document.getElementById('app');
  var $modal = document.getElementById('modal');
  var $toast = document.getElementById('toast');

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function strip(html) { var d = document.createElement('div'); d.innerHTML = String(html).replace(/<br\s*\/?>/g, '. '); return d.textContent.replace(/\s+/g, ' ').trim(); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function unitOf(id) { for (var i = 0; i < UNITS.length; i++) if (UNITS[i].id === id) return UNITS[i]; return { id: '', name: 'General', short: 'General', color: '#8E9AB5', icon: '📌' }; }
  function ansSet(c) { return Array.isArray(c.a) ? c.a : [c.a]; }
  function multi(c) { return ansSet(c).length > 1 && !c.any; }
  function xhtml(c) { return c.x ? (c.h ? c.x : esc(c.x)) : ''; }
  function ansText(c) { return ansSet(c).map(function (i) { return esc(c.o[i]); }).join(c.any ? ' <i>or</i> ' : '<br>'); }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function yesterday() { var d = new Date(Date.now() - 864e5); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function toast(msg) { $toast.textContent = msg; $toast.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(function () { $toast.classList.add('hidden'); }, 2200); }

  /* ---------- state ---------- */
  var KEY = 'socready_v1';
  var DEF = { xp: 0, streak: 0, lastDay: '', daily: { date: '', xp: 0 }, done: {}, stats: {}, missed: [], known: {}, exams: [], cases: {}, tickets: {}, iv: {}, mocks: [],
    settings: { autoRead: true, rate: 1.0, goal: 30 } };
  var S;
  function load() {
    try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { S = {}; }
    for (var k in DEF) if (S[k] === undefined) S[k] = JSON.parse(JSON.stringify(DEF[k]));
    for (var s in DEF.settings) if (S.settings[s] === undefined) S.settings[s] = DEF.settings[s];
    if (!S.ttsOn2) { S.settings.autoRead = true; S.ttsOn2 = 1; save(); }
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }
  function dailyXp() { return S.daily.date === today() ? S.daily.xp : 0; }
  function addXp(n) {
    if (n <= 0) return;
    S.xp += n;
    if (S.daily.date !== today()) S.daily = { date: today(), xp: 0 };
    S.daily.xp += n;
    if (S.lastDay !== today()) { S.streak = S.lastDay === yesterday() ? S.streak + 1 : 1; S.lastDay = today(); }
    save();
  }
  function streakNow() { return (S.lastDay === today() || S.lastDay === yesterday()) ? S.streak : 0; }
  function record(qid, unit, ok) {
    var st = S.stats[unit] || (S.stats[unit] = { c: 0, t: 0 });
    st.t++; if (ok) st.c++;
    var i = S.missed.indexOf(qid);
    if (!ok && i < 0) S.missed.push(qid);
    if (ok && i >= 0) S.missed.splice(i, 1);
    save();
  }

  /* ---------- question pool ---------- */
  var POOL = [], BYID = {};
  LESSONS.forEach(function (l) {
    l.cards.forEach(function (c, i) {
      if (c.k === 'mc' || c.k === 'fill') POOL.push({ id: l.id + '#' + i, u: l.unit, k: c.k, q: c.q, o: c.o, a: c.a, x: c.x });
      else if (c.k === 'tf') POOL.push({ id: l.id + '#' + i, u: l.unit, k: 'tf', q: c.q, o: ['True', 'False'], a: c.a ? 0 : 1, x: c.x });
    });
  });
  BANK.forEach(function (b, i) { POOL.push({ id: 'B' + i, u: b.u, k: 'mc', q: b.q, o: b.o, a: b.a, x: b.x, lab: b.lab ? 1 : 0 }); });
  POOL.forEach(function (p) { BYID[p.id] = p; });
  var KEYTERMS = [];
  LESSONS.forEach(function (l) { l.cards.forEach(function (c) { if (c.k === 'match') c.p.forEach(function (p) { KEYTERMS.push([p[0], p[1], l.unit]); }); }); });

  /* ---------- text to speech ---------- */
  var speaking = false;
  window.onTtsDone = function () { speaking = false; var b = document.querySelector('.speak'); if (b) b.classList.remove('on'); };
  window.addEventListener('desktoptts-done', function () { window.onTtsDone(); });
  function speak(text) {
    text = strip(text);
    speaking = true;
    if (window.AndroidTTS && window.AndroidTTS.isReady()) { window.AndroidTTS.speak(text, S.settings.rate); return true; }
    if (window.DesktopTTS && window.DesktopTTS.isReady()) { window.DesktopTTS.speak(text, S.settings.rate); return true; }
    if (window.speechSynthesis) {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text); u.rate = S.settings.rate; u.lang = 'en-US';
      u.onend = window.onTtsDone; speechSynthesis.speak(u); return true;
    }
    speaking = false; toast('Text-to-speech is not available on this device'); return false;
  }
  function stopSpeak() {
    speaking = false;
    if (window.AndroidTTS) window.AndroidTTS.stop();
    if (window.DesktopTTS) window.DesktopTTS.stop();
    if (window.speechSynthesis) speechSynthesis.cancel();
  }
  function autoSpeak(btn, getText) {
    if (!S.settings.autoRead) return;
    setTimeout(function () { if (btn.isConnected && speak(getText())) btn.classList.add('on'); }, 300);
  }
  function speakBtn(getText) {
    var b = document.createElement('button');
    b.className = 'speak'; b.innerHTML = '🔊 Listen';
    b.onclick = function () {
      if (b.classList.contains('on')) { stopSpeak(); b.classList.remove('on'); return; }
      if (speak(getText())) b.classList.add('on');
    };
    return b;
  }

  /* ---------- modal ---------- */
  function sheet(title, body, buttons) {
    $modal.innerHTML = '';
    var s = document.createElement('div'); s.className = 'sheet pop';
    s.innerHTML = '<h3>' + title + '</h3><p>' + body + '</p>';
    buttons.forEach(function (b) {
      var el = document.createElement('button'); el.className = 'btn' + (b.ghost ? ' ghost' : ''); el.textContent = b.label;
      el.onclick = function () { closeModal(); if (b.fn) b.fn(); };
      s.appendChild(el);
    });
    $modal.appendChild(s);
    $modal.classList.remove('hidden');
    $modal.onclick = function (e) { if (e.target === $modal) closeModal(); };
  }
  function closeModal() { $modal.classList.add('hidden'); $modal.innerHTML = ''; }

  /* ---------- navigation ---------- */
  var view = { name: 'home', tab: 'learn' };
  window.handleBack = function () {
    var z = document.querySelector('.zoom'); if (z) { z.remove(); return true; }
    if (!$modal.classList.contains('hidden')) { closeModal(); return true; }
    if (view.name === 'player') { confirmQuit(); return true; }
    if (view.name === 'cards' || view.name === 'review' || view.name === 'result') { home(view.backTab || 'practice'); return true; }
    if (view.back) { view.back(); return true; }
    if (view.name === 'home' && view.tab === 'cards') { home('practice'); return true; }
    if (view.name === 'home' && view.tab !== 'learn') { home('learn'); return true; }
    return false;
  };

  /* ================= HOME ================= */
  function home(tab) {
    stopSpeak(); clearInterval(timerId);
    view = { name: 'home', tab: tab || view.tab || 'learn' };
    $app.innerHTML = '';
    var top = document.createElement('div'); top.className = 'topbar';
    top.innerHTML = '<div class="brand">SOC<span>ready</span></div>' +
      '<div class="pill">🔥 ' + streakNow() + '</div><div class="pill">⚡ ' + S.xp + '</div>';
    $app.appendChild(top);
    var sc = document.createElement('div'); sc.className = 'scroll'; $app.appendChild(sc);
    ({ learn: renderLearn, shift: renderShift, interview: renderInterview, practice: renderPractice, cards: renderCardsTab, me: renderMe })[view.tab](sc);
    var nav = document.createElement('div'); nav.className = 'nav';
    [['learn', '🗺️', 'Learn'], ['shift', '🚨', 'SOC Shift'], ['interview', '🎤', 'Interview'], ['practice', '🎯', 'Practice'], ['me', '📈', 'Progress']].forEach(function (t) {
      var b = document.createElement('button'); if (t[0] === view.tab || (t[0] === 'practice' && view.tab === 'cards')) b.className = 'on';
      b.innerHTML = '<span class="ic">' + t[1] + '</span>' + t[2];
      b.onclick = function () { home(t[0]); };
      nav.appendChild(b);
    });
    $app.appendChild(nav);
    if (view.tab === 'learn' && home.scrollTo !== undefined) { sc.scrollTop = home.scrollTo; home.scrollTo = undefined; }
  }

  function lessonsOf(u) { return LESSONS.filter(function (l) { return l.unit === u; }); }
  function isUnlocked(l) {
    var ls = lessonsOf(l.unit), i = ls.indexOf(l);
    return i === 0 || !!S.done[ls[i - 1].id] || !!S.done[l.id];
  }
  function nextLesson(iv) { for (var i = 0; i < LESSONS.length; i++) if ((LESSONS[i].unit === 'i1') === !!iv && !S.done[LESSONS[i].id]) return LESSONS[i]; return null; }
  var LEARN = UNITS.filter(function (u) { return u.id !== 'i1'; });

  function renderLearn(sc) {
    var g = S.settings.goal, d = dailyXp();
    var goal = document.createElement('div'); goal.className = 'goal';
    goal.innerHTML = '<div class="goal-row"><span>Daily goal</span><span>' + Math.min(d, g) + ' / ' + g + ' XP ' + (d >= g ? '✅' : '') + '</span></div>' +
      '<div class="bar"><i style="width:' + Math.min(100, d / g * 100) + '%"></i></div>';
    sc.appendChild(goal);

    var nxt = nextLesson();
    if (nxt) {
      var c = document.createElement('button'); c.className = 'card tile'; c.style.borderColor = unitOf(nxt.unit).color;
      c.innerHTML = '<div class="em">▶️</div><div class="tx"><h3>Continue learning</h3><p>' + esc(nxt.title) + ' · ' + esc(unitOf(nxt.unit).short) + '</p></div><div class="chev">›</div>';
      c.onclick = function () { startLesson(nxt, sc.scrollTop); };
      sc.appendChild(c);
    }

    var offsets = [0, 70, 110, 70, 0, -70, -110, -70];
    LEARN.forEach(function (u) {
      var ls = lessonsOf(u.id);
      var doneN = ls.filter(function (l) { return S.done[l.id]; }).length;
      var h = document.createElement('div'); h.className = 'unit-head';
      h.style.background = 'linear-gradient(135deg,' + u.color + ',' + u.color + 'AA)';
      h.innerHTML = '<div class="big">' + u.icon + '</div><small>' + 'Unit ' + u.id.slice(1) + '</small><h2>' + esc(u.name) + '</h2><div class="meta">' + doneN + ' / ' + ls.length + ' lessons</div>';
      sc.appendChild(h);
      var path = document.createElement('div'); path.className = 'path';
      var firstOpen = true;
      ls.forEach(function (l, i) {
        var done = !!S.done[l.id], open = isUnlocked(l);
        var cur = open && !done && firstOpen; if (cur) firstOpen = false;
        var n = document.createElement('div');
        n.className = 'node' + (open ? '' : ' locked') + (cur ? ' current' : '');
        n.style.marginLeft = 'calc(50% - 65px + ' + offsets[i % offsets.length] + 'px)';
        var icon = done ? (S.done[l.id].perfect ? '⭐' : '✓') : open ? (i + 1) : '🔒';
        n.innerHTML = '<button class="dot" style="background:' + (done ? u.color : open ? u.color + 'CC' : '') + '">' + icon + '</button><div class="lbl">' + esc(l.title) + '</div>';
        n.querySelector('.dot').onclick = function () {
          if (!open) {
            sheet('Lesson locked 🔒', 'Finish "' + esc(ls[i - 1].title) + '" first. Want to skip ahead anyway?', [
              { label: 'Skip ahead', fn: function () { startLesson(l, sc.scrollTop); } }, { label: 'Cancel', ghost: true }]);
            return;
          }
          startLesson(l, sc.scrollTop);
        };
        path.appendChild(n);
      });
      sc.appendChild(path);
    });
  }

  /* ================= LESSON / QUIZ PLAYER ================= */
  var P = null, timerId = null;

  function startLesson(l, scrollPos) {
    home.scrollTo = scrollPos;
    var cards = l.cards.map(function (c, i) { var o = JSON.parse(JSON.stringify(c)); o._i = i; return o; });
    P = { mode: 'lesson', lesson: l, queue: cards, pos: 0, total: cards.length, right: 0, wrong: 0, retried: {}, backTab: l.unit === 'i1' ? 'interview' : 'learn' };
    view = { name: 'player' };
    renderCard();
  }

  function startQuiz(title, items, opts) {
    opts = opts || {};
    if (!items.length) { toast('No questions here yet'); return; }
    var q = items.map(function (p) { return { k: p.k === 'fill' ? 'fill' : 'mc', q: p.q, o: p.o, a: p.a, x: p.x, h: p.h, any: p.any, lab: typeof p.lab === 'string' ? p.lab : (p.lab ? 'LOG LAB · ' + unitOf(p.u).short : undefined), _id: p.id, _u: p.u }; });
    P = { mode: opts.exam ? 'exam' : 'quiz', title: title, queue: q, pos: 0, total: q.length, right: 0, wrong: 0, retried: {}, answers: [], flags: {}, backTab: 'practice' };
    if (opts.exam) {
      P.end = Date.now() + opts.minutes * 60000;
      clearInterval(timerId);
      timerId = setInterval(function () {
        var el = document.querySelector('.timer'); var left = P && P.end ? P.end - Date.now() : 0;
        if (!P || P.mode !== 'exam') { clearInterval(timerId); return; }
        if (left <= 0) { clearInterval(timerId); toast('⏰ Time is up!'); finishExam(); return; }
        if (el) { var m = Math.floor(left / 60000), s = Math.floor(left % 60000 / 1000); el.textContent = m + ':' + (s < 10 ? '0' : '') + s; }
      }, 1000);
    }
    view = { name: 'player' };
    renderCard();
  }

  function confirmQuit() {
    sheet('Leave now?', P && P.mode === 'exam' ? 'Your test will be lost.' : 'Your progress in this lesson will be lost.', [
      { label: 'Keep going' }, { label: 'Quit', ghost: true, fn: function () { var bt = P && P.backTab; clearInterval(timerId); P = null; home(bt || 'learn'); } }]);
  }

  function playerShell() {
    $app.innerHTML = '';
    var w = document.createElement('div'); w.className = 'player';
    var pct = P.mode === 'exam' ? (P.pos / P.total * 100) : (P.pos / P.queue.length * 100);
    w.innerHTML = '<div class="ph"><button class="x">✕</button><div class="bar"><i style="width:' + pct + '%"></i></div>' +
      (P.mode === 'exam' ? '<div class="timer">--:--</div>' : '') + '</div><div class="pbody"></div><div class="pfoot"></div>';
    w.querySelector('.x').onclick = confirmQuit;
    $app.appendChild(w);
    return { body: w.querySelector('.pbody'), foot: w.querySelector('.pfoot') };
  }

  function kindLabel(c) {
    return { learn: '📘 Learn', mc: '❓ Choose the answer', tf: '⚖️ True or false', fill: '✏️ Fill in the blank', match: '🔗 Match the pairs', order: '🧩 Tap in order' }[c.k];
  }

  function renderCard() {
    stopSpeak();
    if (P.pos >= P.queue.length) { return P.mode === 'lesson' ? finishLesson() : P.mode === 'exam' ? finishExam() : finishQuiz(); }
    var c = P.queue[P.pos];
    var ui = playerShell(), body = ui.body, foot = ui.foot;
    var head = document.createElement('div'); head.className = 'kind';
    head.innerHTML = '<span>' + (P.mode === 'exam' ? 'Question ' + (P.pos + 1) + ' of ' + P.total : kindLabel(c)) + '</span>';
    var readText = function () {
      if (c.k === 'learn') return c.h + '. ' + c.b;
      if (c.k === 'match') return 'Match each term with its meaning.';
      if (c.k === 'order') return c.q + ' Tap the pieces in the right order.';
      var t = c.q.replace(/____/g, 'blank');
      if (c.k === 'mc') t += '. ' + c._opts.map(function (o, i) { return 'Option ' + String.fromCharCode(65 + i) + ': ' + o; }).join('. ');
      return t;
    };
    if (c.k === 'mc' || P.mode === 'exam') c._opts = c._opts || shuffleOpts(c);
    head.appendChild(speakBtn(readText));
    body.appendChild(head);

    if (S.settings.autoRead) setTimeout(function () { var b = document.querySelector('.speak'); if (b && speak(readText())) b.classList.add('on'); }, 250);
    if (P.mode === 'exam') return renderExamQ(c, body, foot);
    ({ learn: rLearn, mc: rMC, tf: rTF, fill: rFill, match: rMatch, order: rOrder })[c.k](c, body, foot);
  }

  function shuffleOpts(c) {
    var idx = c.o.map(function (_, i) { return i; });
    if (!c.h) idx = shuffle(idx);
    c._map = idx; // displayed position -> original index
    return idx.map(function (i) { return c.o[i]; });
  }

  function footButton(foot, label, fn, disabled) {
    foot.className = 'pfoot'; foot.innerHTML = '';
    var b = document.createElement('button'); b.className = 'btn'; b.textContent = label; b.disabled = !!disabled; b.onclick = fn;
    foot.appendChild(b); return b;
  }

  function feedback(foot, ok, c, extra) {
    foot.className = 'pfoot ' + (ok ? 'good' : 'bad');
    var praise = ['Nice!', 'Correct!', 'Great job!', 'You got it!', 'Excellent!'];
    foot.innerHTML = '<div class="fb-title">' + (ok ? '✔ ' + praise[Math.floor(Math.random() * praise.length)] : '✘ Not quite') + '</div>' +
      '<div class="fb-text">' + (extra || '') + xhtml(c) + '</div>';
    var b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Continue';
    b.onclick = function () { P.pos++; renderCard(); };
    foot.appendChild(b);
    if (!ok && P.mode === 'lesson' && !P.retried[c._i]) { P.retried[c._i] = 1; var copy = JSON.parse(JSON.stringify(c)); delete copy._opts; P.queue.push(copy); }
    var qid = c._id || (P.lesson ? P.lesson.id + '#' + c._i : null);
    var unit = c._u || (P.lesson ? P.lesson.unit : null);
    if (qid && unit && c.k !== 'match' && c.k !== 'order') record(qid, unit, ok);
    if (ok) P.right++; else P.wrong++;
    if (P.mode === 'quiz' && ok) addXp(1);
  }

  function rLearn(c, body, foot) {
    var d = document.createElement('div'); d.className = 'learn pop';
    d.innerHTML = '<h2>' + c.h + '</h2><div class="txt">' + c.b + '</div>';
    body.appendChild(d);
    footButton(foot, 'Continue', function () { P.pos++; renderCard(); });
  }

  function isRight(c, picked) { // picked = array of displayed positions
    var want = ansSet(c), got = picked.map(function (i) { return c._map[i]; });
    if (c.any) return got.length === 1 && want.indexOf(got[0]) >= 0;
    if (got.length !== want.length) return false;
    return want.every(function (w) { return got.indexOf(w) >= 0; });
  }
  function rMC(c, body, foot) {
    if (c.lab) { var lb = document.createElement('div'); lb.className = 'qlab'; lb.textContent = '🧪 ' + c.lab; body.appendChild(lb); }
    var q = document.createElement('div'); q.className = 'q pop'; q.innerHTML = c.q; body.appendChild(q);
    var need = multi(c) ? ansSet(c).length : 1;
    if (need > 1) { var hint = document.createElement('div'); hint.className = 'qlab'; hint.textContent = 'Select ' + need + ' answers'; body.appendChild(hint); }
    var box = document.createElement('div'); box.className = 'opts'; body.appendChild(box);
    var sel = [], btns = [];
    var check = footButton(foot, 'Check', function () {
      var ok = isRight(c, sel), want = ansSet(c);
      btns.forEach(function (b, i) { b.onclick = null; if (want.indexOf(c._map[i]) >= 0) b.classList.add('right'); else if (sel.indexOf(i) >= 0) b.classList.add('wrong'); else b.classList.add('dim'); });
      feedback(foot, ok, c, ok ? '' : '<b>Answer:</b> ' + ansText(c) + '<br>');
    }, true);
    c._opts.forEach(function (o, i) {
      var b = document.createElement('button'); b.className = 'opt'; b.innerHTML = '<span class="ol">' + String.fromCharCode(65 + i) + '</span>' + esc(o);
      b.onclick = function () {
        if (need === 1) { sel = [i]; btns.forEach(function (x) { x.classList.remove('sel'); }); b.classList.add('sel'); }
        else { var k = sel.indexOf(i); if (k >= 0) { sel.splice(k, 1); b.classList.remove('sel'); } else if (sel.length < need) { sel.push(i); b.classList.add('sel'); } }
        check.disabled = sel.length !== need;
      };
      btns.push(b); box.appendChild(b);
    });
  }

  function rTF(c, body, foot) {
    var q = document.createElement('div'); q.className = 'q pop'; q.innerHTML = c.q; body.appendChild(q);
    var row = document.createElement('div'); row.className = 'tfrow'; body.appendChild(row);
    var sel = null, btns = {};
    var check = footButton(foot, 'Check', function () {
      var ok = sel === c.a;
      [true, false].forEach(function (v) { var b = btns[v]; b.onclick = null; if (v === c.a) b.classList.add('right'); else b.classList.add(sel === v ? 'wrong' : 'dim'); });
      feedback(foot, ok, c);
    }, true);
    [[true, '✔ True'], [false, '✘ False']].forEach(function (t) {
      var b = document.createElement('button'); b.className = 'opt'; b.textContent = t[1];
      b.onclick = function () { sel = t[0]; btns[true].classList.remove('sel'); btns[false].classList.remove('sel'); b.classList.add('sel'); check.disabled = false; };
      btns[t[0]] = b; row.appendChild(b);
    });
  }

  function rFill(c, body, foot) {
    var q = document.createElement('div'); q.className = 'q pop';
    q.innerHTML = esc(c.q).replace('____', '<span class="blank">&nbsp;</span>');
    body.appendChild(q);
    var blank = q.querySelector('.blank');
    var chips = document.createElement('div'); chips.className = 'chips'; body.appendChild(chips);
    var order = shuffle(c.o.map(function (_, i) { return i; })), sel = -1, els = {};
    var check = footButton(foot, 'Check', function () {
      var ok = sel === c.a;
      Object.keys(els).forEach(function (k) { els[k].onclick = null; });
      els[sel].classList.add(ok ? 'right' : 'wrong'); if (!ok) els[c.a].classList.add('right');
      blank.style.color = ok ? 'var(--good)' : 'var(--bad)'; blank.style.borderColor = ok ? 'var(--good)' : 'var(--bad)';
      feedback(foot, ok, c, ok ? '' : '<b>Answer:</b> ' + esc(c.o[c.a]) + '<br>');
    }, true);
    order.forEach(function (i) {
      var b = document.createElement('button'); b.className = 'chip'; b.textContent = c.o[i];
      b.onclick = function () { sel = i; Object.keys(els).forEach(function (k) { els[k].classList.remove('sel'); }); b.classList.add('sel'); blank.textContent = c.o[i]; check.disabled = false; };
      els[i] = b; chips.appendChild(b);
    });
  }

  function rMatch(c, body, foot) {
    var g = document.createElement('div'); g.className = 'matchgrid pop'; body.appendChild(g);
    var L = shuffle(c.p.map(function (p, i) { return i; })), R = shuffle(c.p.map(function (p, i) { return i; }));
    var selL = null, selR = null, matched = 0, mistakes = 0, lEls = {}, rEls = {};
    footButton(foot, 'Continue', null, true);
    function tryPair() {
      if (selL === null || selR === null) return;
      if (selL === selR) {
        lEls[selL].className = 'mcell l ok'; rEls[selR].className = 'mcell ok';
        lEls[selL].onclick = rEls[selR].onclick = null; matched++;
        if (matched === c.p.length) {
          var ok = mistakes <= 1;
          P.right += ok ? 1 : 0; P.wrong += ok ? 0 : 1;
          foot.className = 'pfoot ' + (ok ? 'good' : 'bad');
          foot.innerHTML = '<div class="fb-title">' + (ok ? '✔ All matched!' : '✔ Done — ' + mistakes + ' mistakes') + '</div><div class="fb-text">' +
            (ok ? 'Great memory.' : 'Review these pairs again later in Flashcards → Key terms.') + '</div>';
          var b = document.createElement('button'); b.className = 'btn'; b.textContent = 'Continue'; b.onclick = function () { P.pos++; renderCard(); };
          foot.appendChild(b);
        }
      } else {
        mistakes++;
        var a = lEls[selL], b2 = rEls[selR];
        a.classList.add('bad'); b2.classList.add('bad');
        setTimeout(function () { a.classList.remove('bad', 'sel'); b2.classList.remove('bad', 'sel'); }, 350);
      }
      selL = selR = null;
    }
    for (var row = 0; row < c.p.length; row++) {
      (function (li, ri) {
        var a = document.createElement('button'); a.className = 'mcell l'; a.textContent = c.p[li][0];
        a.onclick = function () { Object.keys(lEls).forEach(function (k) { lEls[k].classList.remove('sel'); }); a.classList.add('sel'); selL = li; tryPair(); };
        var b = document.createElement('button'); b.className = 'mcell'; b.textContent = c.p[ri][1];
        b.onclick = function () { Object.keys(rEls).forEach(function (k) { rEls[k].classList.remove('sel'); }); b.classList.add('sel'); selR = ri; tryPair(); };
        lEls[li] = a; rEls[ri] = b; g.appendChild(a); g.appendChild(b);
      })(L[row], R[row]);
    }
  }

  function rOrder(c, body, foot) {
    var q = document.createElement('div'); q.className = 'q pop'; q.innerHTML = c.q; body.appendChild(q);
    var line = document.createElement('div'); line.className = 'oline'; body.appendChild(line);
    var bank = document.createElement('div'); bank.className = 'obank'; body.appendChild(bank);
    var order = shuffle(c.parts.map(function (_, i) { return i; }));
    if (c.parts.length > 1 && order.every(function (v, i) { return v === i; })) order.reverse();
    var picked = [], done = false;
    var check = footButton(foot, 'Check', function () {
      done = true;
      var ok = picked.every(function (v, i) { return v === i; });
      Array.prototype.forEach.call(line.children, function (el, i) { el.classList.add(picked[i] === i ? 'right' : 'wrong'); });
      feedback(foot, ok, c, ok ? '' : '<b>Right order:</b><br>' + c.parts.map(function (p, i) { return (i + 1) + '. ' + esc(p); }).join('<br>') + '<br>');
    }, true);
    function draw() {
      line.innerHTML = picked.length ? '' : '<div class="ohint">Tap the pieces below in order. Tap one again to take it back.</div>';
      picked.forEach(function (v, i) {
        var b = document.createElement('button'); b.className = 'opiece in'; b.innerHTML = '<span class="ol">' + (i + 1) + '</span>' + esc(c.parts[v]);
        b.onclick = function () { if (!done) { picked.splice(i, 1); draw(); } }; line.appendChild(b);
      });
      bank.innerHTML = '';
      order.forEach(function (v) {
        if (picked.indexOf(v) >= 0) return;
        var b = document.createElement('button'); b.className = 'opiece'; b.textContent = c.parts[v];
        b.onclick = function () { if (!done) { picked.push(v); draw(); } }; bank.appendChild(b);
      });
      check.disabled = picked.length !== c.parts.length;
    }
    draw();
  }

  /* ----- exam mode: no feedback until the end ----- */
  function renderExamQ(c, body, foot) {
    var cur = P.answers[P.pos];
    var flag = document.createElement('div'); flag.className = 'qnum';
    flag.innerHTML = '<span>' + esc(unitOf(c._u).short) + '</span>';
    var fb = document.createElement('button'); fb.className = 'flagbtn' + (P.flags[P.pos] ? ' on' : ''); fb.textContent = P.flags[P.pos] ? '🚩 Flagged' : '🏳️ Flag for review';
    fb.onclick = function () { P.flags[P.pos] = !P.flags[P.pos]; renderCard(); };
    flag.appendChild(fb); body.appendChild(flag);
    var q = document.createElement('div'); q.className = 'q'; q.innerHTML = c.q.replace(/____/g, '_____'); body.appendChild(q);
    var need = multi(c) ? ansSet(c).length : 1;
    if (need > 1) { var hint = document.createElement('div'); hint.className = 'qlab'; hint.textContent = 'Select ' + need + ' answers'; body.appendChild(hint); }
    var box = document.createElement('div'); box.className = 'opts'; body.appendChild(box);
    var picked = cur || [];
    c._opts.forEach(function (o, i) {
      var b = document.createElement('button'); b.className = 'opt' + (picked.indexOf(i) >= 0 ? ' sel' : ''); b.innerHTML = '<span class="ol">' + String.fromCharCode(65 + i) + '</span>' + esc(o);
      b.onclick = function () {
        var p = (P.answers[P.pos] || []).slice(), k = p.indexOf(i);
        if (need === 1) p = [i]; else if (k >= 0) p.splice(k, 1); else if (p.length < need) p.push(i);
        P.answers[P.pos] = p.length ? p : undefined; var st = document.querySelector('.pbody').scrollTop; renderCard(); document.querySelector('.pbody').scrollTop = st;
      };
      box.appendChild(b);
    });
    var t = document.createElement('div'); t.className = 'sec-title'; t.textContent = 'Jump to question'; body.appendChild(t);
    var gn = document.createElement('div'); gn.className = 'grid-nav'; body.appendChild(gn);
    P.queue.forEach(function (_, i) {
      var b = document.createElement('button'); b.textContent = i + 1;
      if (P.answers[i] !== undefined) b.classList.add('ans'); if (P.flags[i]) b.classList.add('flg');
      if (i === P.pos) b.style.border = '2px solid #fff';
      b.onclick = function () { P.pos = i; renderCard(); };
      gn.appendChild(b);
    });
    foot.className = 'pfoot'; foot.innerHTML = '';
    var row = document.createElement('div'); row.className = 'btnrow'; foot.appendChild(row);
    var prev = document.createElement('button'); prev.className = 'btn ghost'; prev.textContent = '‹ Back'; prev.disabled = P.pos === 0;
    prev.onclick = function () { P.pos--; renderCard(); };
    var next = document.createElement('button'); next.className = 'btn';
    var last = P.pos === P.total - 1;
    next.textContent = last ? 'Submit' : 'Next ›';
    next.onclick = function () {
      if (!last) { P.pos++; renderCard(); return; }
      var un = P.total - P.answers.filter(function (a) { return a !== undefined; }).length;
      sheet('Submit exam?', un ? un + ' question(s) are unanswered. Unanswered = wrong.' : 'All questions answered. Ready to see your score?', [
        { label: 'Submit', fn: finishExam }, { label: 'Keep reviewing', ghost: true }]);
    };
    row.appendChild(prev); row.appendChild(next);
    var el = document.querySelector('.timer');
    if (el) { var left = Math.max(0, P.end - Date.now()); var m = Math.floor(left / 60000), s = Math.floor(left % 60000 / 1000); el.textContent = m + ':' + (s < 10 ? '0' : '') + s; }
  }

  /* ----- finish screens ----- */
  function confetti() {
    var colors = ['#4F8CFF', '#2ECC71', '#FFC24B', '#FF6B6B', '#A66BFF'];
    for (var i = 0; i < 40; i++) {
      var d = document.createElement('div'); d.className = 'confetti';
      d.style.left = Math.random() * 100 + 'vw'; d.style.background = colors[i % colors.length];
      d.style.animationDelay = Math.random() * .6 + 's';
      document.body.appendChild(d); setTimeout(function (x) { return function () { x.remove(); }; }(d), 3000);
    }
  }

  function resultScreen(html, buttons, backTab) {
    stopSpeak(); clearInterval(timerId);
    view = { name: 'result', backTab: backTab };
    $app.innerHTML = '';
    var w = document.createElement('div'); w.className = 'player';
    w.innerHTML = '<div class="pbody"><div class="result pop">' + html + '</div></div><div class="pfoot"></div>';
    var foot = w.querySelector('.pfoot');
    buttons.forEach(function (b, i) {
      var el = document.createElement('button'); el.className = 'btn' + (b.ghost ? ' ghost' : ''); el.textContent = b.label; el.onclick = b.fn;
      if (i) el.style.marginTop = '12px';
      foot.appendChild(el);
    });
    $app.appendChild(w);
    return w;
  }

  function finishLesson() {
    var l = P.lesson, qs = P.right + P.wrong;
    var acc = qs ? Math.round(P.right / qs * 100) : 100;
    var perfect = P.wrong === 0;
    var first = !S.done[l.id];
    var xp = (first ? 10 : 5) + (perfect ? 5 : 0);
    S.done[l.id] = { acc: Math.max(acc, S.done[l.id] ? S.done[l.id].acc : 0), perfect: perfect || !!(S.done[l.id] && S.done[l.id].perfect) };
    addXp(xp); save();
    confetti();
    var iv = l.unit === 'i1', nxt = nextLesson(iv);
    var btns = [];
    if (nxt) btns.push({ label: 'Next lesson', fn: function () { startLesson(nxt, home.scrollTo); } });
    btns.push({ label: iv ? 'Back to Interview' : 'Back to path', ghost: !!nxt, fn: function () { home(iv ? 'interview' : 'learn'); } });
    resultScreen('<div class="big">' + (perfect ? '🏆' : '🎉') + '</div><h1>Lesson complete!</h1><p style="color:var(--muted)">' + esc(l.title) + '</p>' +
      '<div class="stats"><div class="stat"><b style="color:var(--gold)">+' + xp + '</b><small>XP</small></div>' +
      '<div class="stat"><b style="color:var(--good)">' + acc + '%</b><small>Accuracy</small></div>' +
      '<div class="stat"><b style="color:#FF8A3D">🔥 ' + streakNow() + '</b><small>Streak</small></div></div>' +
      (S.daily.xp >= S.settings.goal && S.daily.xp - xp < S.settings.goal ? '<p>🎯 Daily goal reached!</p>' : ''), btns, iv ? 'interview' : 'learn');
  }

  function finishQuiz() {
    var acc = Math.round(P.right / Math.max(1, P.total) * 100);
    var bt = P.backTab || 'practice';
    if (acc >= 80) confetti();
    var t = P.title, again = P.again, after = P.after;
    resultScreen('<div class="big">' + (acc >= 85 ? '🏆' : acc >= 70 ? '💪' : '📚') + '</div><h1>' + P.right + ' / ' + P.total + '</h1><p style="color:var(--muted)">' + esc(t) + '</p>' +
      '<div class="stats"><div class="stat"><b style="color:var(--good)">' + acc + '%</b><small>Accuracy</small></div><div class="stat"><b style="color:var(--gold)">+' + P.right + '</b><small>XP</small></div></div>' +
      '<p style="color:var(--muted)">' + (acc >= 85 ? 'Strong work. Aim to stay above 85%.' : t === 'Rapid triage' ? 'Ask each time: what evidence lets me close this?' : 'Missed questions are saved in Review mistakes.') + '</p>',
      [{ label: 'Try another set', fn: again || function () { home(bt); } }, { label: 'Done', ghost: true, fn: after || function () { home(bt); } }], bt);
  }

  function finishExam() {
    clearInterval(timerId);
    if (!P || P.mode !== 'exam') return;
    var per = {}, wrongList = [];
    P.queue.forEach(function (c, i) {
      var ans = P.answers[i], ok = ans !== undefined && isRight(c, ans);
      if (ok) P.right++;
      var pu = per[c._u] || (per[c._u] = { c: 0, t: 0 }); pu.t++; if (ok) pu.c++;
      record(c._id, c._u, ok);
      if (!ok) wrongList.push({ c: c, ans: ans });
    });
    var pct = P.right / P.total, score = Math.round(pct * 100);
    var pass = score >= 80;
    S.exams.push({ d: today(), p: score, n: P.total });
    addXp(P.right); save();
    if (pass) confetti();
    var rows = Object.keys(per).sort().map(function (u) {
      var x = per[u], p = Math.round(x.c / x.t * 100);
      return '<div class="mrow" style="text-align:left"><div class="top"><span>' + unitOf(u).icon + ' ' + esc(unitOf(u).short) + '</span><span>' + x.c + '/' + x.t + ' · ' + p + '%</span></div><div class="bar"><i style="width:' + p + '%;background:' + unitOf(u).color + '"></i></div></div>';
    }).join('');
    var saved = wrongList, bt = P.backTab || 'practice';
    var w = resultScreen('<div class="big">' + (pass ? '🏅' : '📘') + '</div><div class="score-ring ' + (pass ? 'pass' : 'fail') + '">' + score + '%</div>' +
      '<p style="color:var(--muted)">' + P.right + ' of ' + P.total + ' correct · goal 80%</p>' +
      '<p>' + (pass ? 'You reached the goal. Now test yourself with a Level 3 case and a mock interview.' : 'Not yet. Work on your weakest unit below, then try again.') + '</p>' +
      '<div class="card" style="text-align:left"><h3>By unit</h3>' + rows + '</div>',
      [{ label: 'Review wrong answers (' + saved.length + ')', fn: function () { reviewList(saved, bt); } }, { label: 'Done', ghost: true, fn: function () { home(bt); } }], bt);
    P = null;
  }

  function reviewList(list, bt) {
    bt = bt || 'practice';
    view = { name: 'review', backTab: bt };
    $app.innerHTML = '';
    var top = document.createElement('div'); top.className = 'topbar';
    top.innerHTML = '<button style="font-size:22px;color:var(--muted)">‹</button><div class="brand">Review</div>';
    top.querySelector('button').onclick = function () { home(bt); };
    $app.appendChild(top);
    var sc = document.createElement('div'); sc.className = 'scroll'; $app.appendChild(sc);
    if (!list.length) sc.innerHTML = '<div class="card"><h3>Perfect! 🎉</h3><p>No wrong answers to review.</p></div>';
    list.forEach(function (it) {
      var c = it.c, d = document.createElement('div'); d.className = 'card rev';
      d.innerHTML = '<div style="font-size:15px;line-height:1.45">' + c.q + '</div><div class="ans">' +
        (it.ans !== undefined ? '<div class="r">✘ You: ' + it.ans.map(function (k) { return esc(c._opts[k]); }).join(' + ') + '</div>' : '<div class="r">✘ Not answered</div>') +
        '<div class="g">✔ ' + ansText(c) + '</div></div><div class="xp">' + xhtml(c) + '</div>';
      sc.appendChild(d);
    });
  }

  /* ================= SUB SCREENS ================= */
  function subScreen(title, backFn, viewName) {
    stopSpeak(); clearInterval(timerId);
    view = { name: viewName || 'sub', back: backFn };
    $app.innerHTML = '';
    var top = document.createElement('div'); top.className = 'topbar';
    top.innerHTML = '<button style="font-size:26px;color:var(--muted);padding:0 6px">‹</button><div class="brand">' + title + '</div>';
    top.querySelector('button').onclick = backFn;
    $app.appendChild(top);
    var sc = document.createElement('div'); sc.className = 'scroll'; $app.appendChild(sc);
    return sc;
  }

  function el(tag, cls, html) { var d = document.createElement(tag); if (cls) d.className = cls; if (html !== undefined) d.innerHTML = html; return d; }
  function title(sc, t, first) { var d = el('div', 'sec-title', t); if (first) d.style.marginTop = '0'; sc.appendChild(d); }
  function autosave(ta, fn) { ta.oninput = function () { fn(ta.value); save(); }; }

  /* ================= SOC SHIFT (alert simulator) ================= */
  var SEVC = { Critical: '#E5484D', High: '#D9622B', Medium: '#B58A12', Low: '#3B7DD8' };
  var LVL = { 1: 'Level 1 · Tier 1 basics', 2: 'Level 2 · Investigator', 3: 'Level 3 · Expert' };

  function renderShift(sc) {
    var worked = CASES.filter(function (c) { return S.cases[c.id]; });
    var avg = worked.length ? Math.round(worked.reduce(function (a, c) { return a + S.cases[c.id].best; }, 0) / worked.length) : null;
    sc.appendChild(el('div', 'card hero', '<h3>You\'re on shift</h3><p>Open an alert, read the evidence, make the call, then write the ticket, just like the real job.</p>' +
      '<div class="stats" style="margin:14px 0 0"><div class="stat"><b>' + (CASES.length - worked.length) + '</b><small>Open alerts</small></div><div class="stat"><b>' + worked.length + '</b><small>Worked</small></div><div class="stat"><b>' + (avg === null ? '–' : avg + '%') + '</b><small>Avg score</small></div></div>'));
    function rapid() {
      var it = shuffle(TRIAGE).slice(0, 10).map(function (t) { return { id: null, u: null, k: 'mc', q: esc(t[0]), o: ['Escalate', 'Close with a note'], a: t[1] ? 0 : 1, x: t[2], h: 1 }; });
      startQuiz('Rapid triage', it); P.backTab = 'shift'; P.again = rapid;
    }
    tile(sc, '⚡', 'Rapid triage', '10 quick alerts: escalate or close?', rapid);
    [1, 2, 3].forEach(function (lv) {
      title(sc, LVL[lv]);
      CASES.filter(function (c) { return c.lvl === lv; }).forEach(function (c) {
        var r = S.cases[c.id], b = el('button', 'card tile alertrow');
        b.style.borderLeftColor = SEVC[c.sev];
        b.innerHTML = '<div class="tx"><div class="arow"><span class="sev" style="background:' + SEVC[c.sev] + '">' + c.sev + '</span><span class="src">' + esc(c.src) + '</span></div><h3>' + esc(c.title) + '</h3><p>' + (r ? '✓ Worked · best ' + r.best + '%' : 'New') + '</p></div><div class="chev">›</div>';
        b.onclick = function () { openCase(c); };
        sc.appendChild(b);
      });
    });
  }

  function openCase(c) {
    var sc = subScreen('Alert', function () {
      if (!started || finished) { home('shift'); return; }
      sheet('Leave this case?', 'Your decisions so far will be lost.', [{ label: 'Keep working' }, { label: 'Leave', ghost: true, fn: function () { home('shift'); } }]);
    }, 'case');
    var opened = {}, step = 0, right = 0, started = false, finished = false;
    var head = el('div', 'card', '<div class="arow"><span class="sev" style="background:' + SEVC[c.sev] + '">' + c.sev + '</span><span class="src">' + esc(c.src) + '</span></div><h3 style="font-size:20px;margin:10px 0 8px">' + esc(c.title) + '</h3><div class="alerttxt">' + c.alert + '</div>');
    var sb = speakBtn(function () { return c.title + '. ' + c.alert; }); sb.style.marginTop = '12px'; head.appendChild(sb); autoSpeak(sb, function () { return c.title + '. ' + c.alert; });
    sc.appendChild(head);
    title(sc, 'Evidence · tap to open each one');
    c.ev.forEach(function (e, i) {
      var w = el('div', 'evid'), b = el('button', 'evh', '<span>' + esc(e[0]) + '</span><i>＋</i>'), d = el('div', 'evb hidden', e[1]);
      b.onclick = function () {
        d.classList.toggle('hidden'); var op = !d.classList.contains('hidden');
        b.querySelector('i').textContent = op ? '－' : '＋'; opened[i] = 1; w.classList.add('seen');
        if (!started) gate();
      };
      w.appendChild(b); w.appendChild(d); sc.appendChild(w);
    });
    title(sc, 'Your decisions');
    var zone = el('div'); sc.appendChild(zone);
    var go = el('button', 'btn'); zone.appendChild(go);
    function gate() {
      var left = c.ev.length - Object.keys(opened).length;
      go.disabled = left > 0; go.textContent = left ? 'Open ' + left + ' more evidence item' + (left > 1 ? 's' : '') : 'Make your call';
    }
    go.onclick = function () { started = true; go.remove(); ask(); };
    gate();

    function ask() {
      var s = c.steps[step], box = el('div', 'card dec pop');
      box.appendChild(el('div', 'qlab', 'Decision ' + (step + 1) + ' of ' + c.steps.length));
      box.appendChild(el('div', 'q', s.q));
      if (S.settings.autoRead) setTimeout(function () { speak(s.q + ' ' + s.o.join('. ')); }, 400);
      var opts = el('div', 'opts'), ids = shuffle(s.o.map(function (_, i) { return i; })), btns = [];
      ids.forEach(function (oi) {
        var b = el('button', 'opt', esc(s.o[oi]));
        b.onclick = function () {
          var ok = oi === s.a; if (ok) right++;
          btns.forEach(function (x, k) { x.onclick = null; x.classList.add(ids[k] === s.a ? 'right' : x === b ? 'wrong' : 'dim'); });
          box.appendChild(el('div', 'why ' + (ok ? 'g' : 'r'), '<b>' + (ok ? '✔ Good call.' : '✘ Not the best call.') + '</b> ' + esc(s.x)));
          var n = el('button', 'btn'); step++;
          n.textContent = step < c.steps.length ? 'Next decision' : 'Finish the case';
          n.onclick = function () { n.remove(); if (step < c.steps.length) ask(); else finish(); };
          box.appendChild(n); n.scrollIntoView({ block: 'end', behavior: 'smooth' });
        };
        btns.push(b); opts.appendChild(b);
      });
      box.appendChild(opts); zone.appendChild(box);
      box.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }

    function finish() {
      finished = true;
      var pct = Math.round(right / c.steps.length * 100), old = S.cases[c.id], xp = right * (old ? 1 : 4);
      S.cases[c.id] = { best: Math.max(pct, old ? old.best : 0), n: (old ? old.n : 0) + 1 };
      addXp(xp); save(); if (pct >= 80) confetti();
      var r = el('div', 'card pop', '<div style="text-align:center"><div style="font-size:44px">' + (pct === 100 ? '🏆' : pct >= 75 ? '💪' : '📚') + '</div><div class="score-ring ' + (pct >= 75 ? 'pass' : 'fail') + '">' + pct + '%</div><p>' + right + ' of ' + c.steps.length + ' good calls · +' + xp + ' XP</p></div><p class="remember"><b>Remember:</b> ' + esc(c.lesson) + '</p>');
      zone.appendChild(r);
      var t = el('div', 'card', '<h3>✍️ Write the ticket</h3><p>Summary, evidence, verdict, actions, next step. Then compare it with the example.</p>');
      var ta = el('textarea', 'ta'); ta.rows = 7; ta.placeholder = 'Summary: ...'; ta.value = S.tickets[c.id] || '';
      autosave(ta, function (v) { S.tickets[c.id] = v; }); t.appendChild(ta);
      var show = el('button', 'btn ghost'); show.textContent = 'Show example ticket';
      show.onclick = function () { show.remove(); t.appendChild(el('div', 'model', '<b class="ml">Example ticket</b>' + esc(c.ticket).replace(/\n/g, '<br><br>'))); };
      t.appendChild(show); zone.appendChild(t);
      var row = el('div', 'btnrow'), again = el('button', 'btn ghost'), next = el('button', 'btn');
      again.textContent = 'Retry'; again.onclick = function () { openCase(c); };
      var nx = CASES.filter(function (x) { return !S.cases[x.id]; })[0];
      next.textContent = nx ? 'Next alert' : 'Back to queue'; next.onclick = function () { if (nx) openCase(nx); else home('shift'); };
      row.appendChild(again); row.appendChild(next); zone.appendChild(row);
      r.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
  }

  /* ================= INTERVIEW ================= */
  function ivRec(i) { return S.iv[i] || (S.iv[i] = { r: 0, t: '' }); }
  function ivState(i) { return S.iv[i] ? S.iv[i].r : 0; }
  function idxOf(cat) { var o = []; IQ.forEach(function (q, i) { if (!cat || q.c === cat) o.push(i); }); return o; }

  function renderInterview(sc) {
    var ready = idxOf().filter(function (i) { return ivState(i) === 2; }).length;
    sc.appendChild(el('div', 'card hero', '<h3>Get ready for your SOC interview</h3><p>' + ready + ' of ' + IQ.length + ' answers marked ready</p><div class="bar" style="margin-top:10px"><i style="width:' + ready / IQ.length * 100 + '%"></i></div>'));
    tile(sc, '🎙️', 'Mock interview', 'Hear each question, answer out loud, then score yourself', mockSetup);
    tile(sc, '📋', 'Night-before cram sheet', 'The facts interviewers ask most, on one page', cramSheet);

    title(sc, 'Step 1 · Learn how to answer');
    var ls = lessonsOf('i1'), card = el('div', 'card listcard');
    ls.forEach(function (l, i) {
      var d = S.done[l.id], b = el('button', 'lrow', '<span class="ldot' + (d ? ' ok' : '') + '">' + (d ? '✓' : i + 1) + '</span><span class="tx">' + esc(l.title) + '</span><span class="chev">›</span>');
      b.onclick = function () { startLesson(l); }; card.appendChild(b);
    });
    sc.appendChild(card);

    title(sc, 'Step 2 · Practice real questions');
    ICATS.forEach(function (c) {
      var ids = idxOf(c[0]), rd = ids.filter(function (i) { return ivState(i) === 2; }).length;
      tile(sc, c[1], esc(c[2]), ids.length + ' questions · ' + rd + ' ready', function () { ivList(c); });
    });
  }

  function ivList(c) {
    var sc = subScreen(esc(c[2]), function () { home('interview'); }, 'ivlist');
    idxOf(c[0]).forEach(function (i) {
      var q = IQ[i], r = ivState(i), b = el('button', 'card tile');
      b.innerHTML = '<div class="tx"><h3 style="font-size:16px;line-height:1.35">' + esc(q.q) + '</h3><p>Tier ' + q.t + (q.t === 1 ? '' : '+') + ' · ' + (r === 2 ? '<span style="color:var(--good)">✓ Ready</span>' : r === 1 ? '<span style="color:var(--gold)">Needs practice</span>' : 'New') + '</p></div><div class="chev">›</div>';
      b.onclick = function () { ivOpen(i, c); }; sc.appendChild(b);
    });
  }

  function ivOpen(i, c) {
    var sc = subScreen(esc(c[2]), function () { ivList(c); }, 'ivq'), q = IQ[i];
    var h = el('div', 'card', '<div class="qlab">Tier ' + q.t + (q.t === 1 ? '' : '+') + ' question</div><div class="q" style="margin-bottom:12px">' + esc(q.q) + '</div>');
    var qb = speakBtn(function () { return q.q; }); h.appendChild(qb); sc.appendChild(h); autoSpeak(qb, function () { return q.q; });
    sc.appendChild(el('div', 'card', '<h3>Why they ask</h3><p>' + esc(q.w) + '</p><h3 style="margin-top:16px">How to answer</h3><ul class="how">' + q.h.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'));
    var me = el('div', 'card', '<h3>Your answer</h3><p>Say it out loud first, then write it in your own words. It saves by itself.</p>');
    var ta = el('textarea', 'ta'); ta.rows = 6; ta.placeholder = 'Type your answer here...'; ta.value = S.iv[i] ? S.iv[i].t : '';
    autosave(ta, function (v) { ivRec(i).t = v; }); me.appendChild(ta); sc.appendChild(me);
    var show = el('button', 'btn ghost'); show.textContent = 'Show example answer'; show.style.marginBottom = '18px';
    show.onclick = function () {
      var m = el('div', 'card model', '<b class="ml">Example answer</b><div>' + esc(q.a) + '</div>');
      var b = speakBtn(function () { return q.a; }); b.style.marginTop = '12px'; m.appendChild(b);
      if (q.c === 'beh' || q.c === 'hr') m.appendChild(el('p', '', 'This is only an example. Use your own true details, because they will ask follow-up questions.'));
      show.replaceWith(m);
    };
    sc.appendChild(show);
    var row = el('div', 'btnrow'), a = el('button', 'btn ghost'), b = el('button', 'btn');
    a.textContent = 'Needs practice'; b.textContent = 'I\'m ready';
    function mark(v) {
      var r = ivRec(i), was = r.r; r.r = v; if (v === 2 && was !== 2) addXp(3); save();
      var ids = idxOf(c[0]), n = ids[ids.indexOf(i) + 1];
      if (n !== undefined) ivOpen(n, c); else { toast('Last question in this group'); ivList(c); }
    }
    a.onclick = function () { mark(1); }; b.onclick = function () { mark(2); };
    row.appendChild(a); row.appendChild(b); sc.appendChild(row);
  }

  function mockSetup() {
    var sc = subScreen('Mock interview', function () { home('interview'); }, 'mockset');
    sc.appendChild(el('div', 'card', '<h3>How it works</h3><p>The interviewer reads a question. Answer <b>out loud</b> as if it were real. Aim for 1 to 2 minutes. Then check yourself against the key points. Nothing is recorded.</p>'));
    function pick(cat, n, maxT, minT) { return shuffle(idxOf(cat).filter(function (i) { return IQ[i].t <= (maxT || 3) && IQ[i].t >= (minT || 1); })).slice(0, n); }
    function intro() { return idxOf('hr').slice(0, 1); }
    tile(sc, '⚡', 'Quick warm-up', '4 questions · about 8 minutes', function () { mock('Quick warm-up', intro().concat(pick('basics', 1, 1), pick('logs', 1, 1), pick('scen', 1, 1))); });
    tile(sc, '🥈', 'Full Tier 1 interview', '11 questions · about 20 minutes', function () {
      mock('Full Tier 1 interview', intro().concat(pick('basics', 2, 1), pick('net', 1, 1), pick('logs', 1, 1), pick('attack', 1, 1), pick('scen', 2), pick('beh', 2), idxOf('hr').slice(-1)));
    });
    tile(sc, '🥇', 'Harder technical round', '8 questions at Tier 2 and up', function () { mock('Harder technical round', shuffle(pick('net', 1, 3, 2).concat(pick('logs', 1, 3, 2), pick('siem', 2, 3, 2), pick('attack', 2, 3, 2), pick('scen', 2, 3, 2)))); });
    tile(sc, '🚨', 'Scenarios only', '5 "walk me through it" questions', function () { mock('Scenarios', pick('scen', 5)); });
    tile(sc, '⭐', 'Behavioral & HR', '6 questions about you', function () { mock('Behavioral and HR', pick('beh', 3).concat(pick('hr', 3))); });
    if (S.mocks.length) {
      title(sc, 'Your last mock interviews');
      S.mocks.slice(-5).reverse().forEach(function (m) { sc.appendChild(el('div', 'card', '<h3>' + esc(m.n) + '<span class="badge">' + m.p + '%</span></h3><p>' + m.d + ' · ' + m.q + ' questions</p>')); });
    }
  }

  function mock(name, ids) {
    var at = 0, scores = [];
    function leave() { sheet('End the interview?', 'This mock interview won\'t be saved.', [{ label: 'Keep going' }, { label: 'End it', ghost: true, fn: function () { home('interview'); } }]); }
    function show() {
      if (at >= ids.length) return results();
      var q = IQ[ids[at]], sc = subScreen('Question ' + (at + 1) + ' of ' + ids.length, leave, 'mock'), t0 = Date.now();
      var c = el('div', 'card mockq', '<div class="iface">🧑‍💼</div><div class="q">' + esc(q.q) + '</div>');
      c.appendChild(speakBtn(function () { return q.q; })); sc.appendChild(c);
      var tm = el('div', 'bigtimer', '0:00'); sc.appendChild(tm);
      var tip = el('p', 'mocktip', 'Answer out loud now'); sc.appendChild(tip);
      timerId = setInterval(function () {
        var s = Math.floor((Date.now() - t0) / 1000); tm.textContent = Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60;
        tm.style.color = s > 150 ? 'var(--bad)' : s >= 45 ? 'var(--good)' : '';
        tip.textContent = s > 150 ? 'Time to wrap up' : s >= 45 ? 'Good length. Finish when you are ready' : 'Answer out loud now';
      }, 250);
      var b = el('button', 'btn'); b.textContent = 'I\'m done answering';
      b.onclick = function () {
        clearInterval(timerId); stopSpeak(); b.remove(); tip.textContent = 'Your time';
        sc.appendChild(el('div', 'card', '<h3>Did you cover these?</h3><ul class="how">' + q.h.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'));
        sc.appendChild(el('div', 'card model', '<b class="ml">Example answer</b><div>' + esc(q.a) + '</div>'));
        title(sc, 'Score yourself honestly');
        var row = el('div', 'btnrow rate');
        [['😬', 'Weak', 0], ['🙂', 'Okay', 1], ['💪', 'Strong', 2]].forEach(function (o) {
          var x = el('button', 'card', '<span>' + o[0] + '</span>' + o[1]);
          x.onclick = function () { scores.push(o[2]); var r = ivRec(ids[at]); if (o[2] === 2) r.r = 2; else if (o[2] === 0) r.r = 1; save(); at++; show(); };
          row.appendChild(x);
        });
        sc.appendChild(row);
      };
      sc.appendChild(b);
      setTimeout(function () { var k = document.querySelector('.mockq .speak'); if (k && speak(q.q)) k.classList.add('on'); }, 350);
    }
    function results() {
      var p = Math.round(scores.reduce(function (a, b) { return a + b; }, 0) / (ids.length * 2) * 100);
      S.mocks.push({ n: name, d: today(), p: p, q: ids.length }); S.mocks = S.mocks.slice(-30); addXp(ids.length * 2); save(); if (p >= 75) confetti();
      var weak = ids.filter(function (_, i) { return scores[i] < 2; });
      resultScreen('<div class="big">' + (p >= 75 ? '🤝' : '🎤') + '</div><h1>' + p + '%</h1><p style="color:var(--muted)">' + esc(name) + ' · your own score</p>' +
        (weak.length ? '<div class="card" style="text-align:left"><h3>Practice these again</h3><ul class="how">' + weak.map(function (i) { return '<li>' + esc(IQ[i].q) + '</li>'; }).join('') + '</ul></div>' : '<p>You rated every answer strong. Try a harder round.</p>'),
        (weak.length ? [{ label: 'Redo weak ones', fn: function () { mock(name + ' (again)', weak); } }] : []).concat([{ label: 'Done', ghost: !!weak.length, fn: function () { home('interview'); } }]), 'interview');
    }
    show();
  }

  function cramSheet() {
    var sc = subScreen('Cram sheet', function () { home('interview'); }, 'cram');
    [
      ['Triage in 6 steps', '1. Read the alert and why it fired<br>2. Who and what: user, host, importance<br>3. Gather logs around that time<br>4. Enrich IPs, hashes, domains<br>5. Decide the verdict<br>6. Act and document'],
      ['Any scenario question', '<b>Clarify → Validate → Scope → Contain → Escalate → Document</b><br>End with: "and I\'d suggest a tuning or detection improvement."'],
      ['Incident response', '<b>PICERL</b>: Preparation, Identification, Containment, Eradication, Recovery, Lessons learned<br>NIST SP 800-61 Rev. 3 (2025) now follows CSF 2.0: Govern, Identify, Protect, Detect, Respond, Recover'],
      ['Event IDs', '<b>4624</b> logon · <b>4625</b> failed · <b>4672</b> admin rights · <b>4688</b> process · <b>4698</b> task · <b>4720</b> new user · <b>4732</b> local group · <b>4740</b> lockout · <b>4769</b> service ticket · <b>7045</b> service · <b>4104</b> PowerShell · <b>1102</b> log cleared'],
      ['Logon types', '<b>2</b> keyboard · <b>3</b> network · <b>5</b> service · <b>7</b> unlock · <b>10</b> RDP'],
      ['Ports', '<b>22</b> SSH · <b>25</b> SMTP · <b>53</b> DNS · <b>80</b> HTTP · <b>88</b> Kerberos · <b>389</b> LDAP · <b>443</b> HTTPS · <b>445</b> SMB · <b>3389</b> RDP'],
      ['Alert results', '<b>TP</b> real threat · <b>FP</b> nothing bad · <b>FN</b> missed attack (worst) · <b>Benign TP</b> right alert, allowed activity'],
      ['Password attacks', '<b>Brute force</b>: many passwords, 1 user<br><b>Spraying</b>: 1 password, many users<br><b>Stuffing</b>: leaked pairs from other sites'],
      ['Email checks', '<b>SPF</b> allowed server · <b>DKIM</b> signature · <b>DMARC</b> policy<br>A pass does not mean safe.'],
      ['ATT&CK in one breath', 'Tactic = why. Technique = how. 15 Enterprise tactics. In April 2026, Defense Evasion was split into <b>Stealth</b> and <b>Defense Impairment</b>.'],
      ['One query pattern', '<pre>SecurityEvent\n| where TimeGenerated > ago(1d)\n| where EventID == 4625\n| summarize Fails=count() by IpAddress\n| where Fails > 20\n| order by Fails desc</pre>'],
      ['When you don\'t know', '"I haven\'t worked with that yet. From what I know about similar things, I\'d guess X, and I would confirm it by checking Y."'],
      ['Before the call', '☐ Reread the job posting<br>☐ 5 STAR stories ready<br>☐ 3 questions to ask them<br>☐ Test camera, sound and internet<br>☐ Water, paper, pen<br>☐ Know which shifts you can work']
    ].forEach(function (x) { sc.appendChild(el('div', 'card cram', '<h3>' + x[0] + '</h3><div>' + x[1] + '</div>')); });
  }

  /* ================= PRACTICE TAB ================= */
  function examPool() { return POOL.filter(function (p) { return p.u !== 'i1'; }); }
  function evenSample(n) {
    var out = [], per = Math.floor(n / LEARN.length);
    LEARN.forEach(function (u) { out = out.concat(shuffle(POOL.filter(function (p) { return p.u === u.id; })).slice(0, per)); });
    return shuffle(out);
  }

  function tile(parent, em, title, sub, fn, badge) {
    var b = document.createElement('button'); b.className = 'card tile';
    b.innerHTML = '<div class="em">' + em + '</div><div class="tx"><h3>' + title + (badge !== undefined ? '<span class="badge">' + badge + '</span>' : '') + '</h3><p>' + sub + '</p></div><div class="chev">›</div>';
    b.onclick = fn; parent.appendChild(b); return b;
  }

  function renderPractice(sc) {
    var t = document.createElement('div'); t.className = 'sec-title'; t.textContent = 'Practice'; t.style.marginTop = '0'; sc.appendChild(t);
    function quick() { var it = shuffle(examPool()).slice(0, 10); startQuiz('Quick 10', it); P.again = quick; }
    tile(sc, '⚡', 'Quick 10', '10 random questions with instant feedback', quick);
    tile(sc, '🩹', 'Review mistakes', 'Questions you got wrong. Get them right to clear them.', function () {
      var it = S.missed.map(function (id) { return BYID[id]; }).filter(Boolean);
      if (!it.length) { toast('No mistakes saved — nice work!'); return; }
      startQuiz('Review mistakes', shuffle(it).slice(0, 20));
    }, S.missed.length);
    tile(sc, '📝', 'SOC readiness test', '40 questions · 50 minutes · 5 from each unit. Score shown at the end.', function () {
      sheet('Start the test?', '40 questions with a 50-minute timer. No feedback until you submit. Goal: 80% or more.', [
        { label: 'Start test', fn: function () { startQuiz('SOC readiness test', evenSample(40), { exam: true, minutes: 50 }); } }, { label: 'Cancel', ghost: true }]);
    });
    var labs = POOL.filter(function (p) { return p.lab; });
    function labRun() { startQuiz('Log labs', shuffle(labs).slice(0, 10)); P.again = labRun; }
    tile(sc, '🧪', 'Log labs', labs.length + ' questions on reading real-style logs', labRun);
    var t2 = document.createElement('div'); t2.className = 'sec-title'; t2.textContent = 'Drill a unit'; sc.appendChild(t2);
    LEARN.forEach(function (u) {
      var n = POOL.filter(function (p) { return p.u === u.id; }).length;
      function drill() { startQuiz(u.short + ' drill', shuffle(POOL.filter(function (p) { return p.u === u.id; })).slice(0, 15)); P.again = drill; }
      tile(sc, u.icon, esc(u.name), n + ' questions · 15 per drill', drill);
    });
    var t3 = document.createElement('div'); t3.className = 'sec-title'; t3.textContent = 'Memorize'; sc.appendChild(t3);
    tile(sc, '🃏', 'Flashcards', 'Event IDs, ATT&CK, ports, acronyms, tools and key terms', function () { home('cards'); });
    function evQuiz() {
      var items = shuffle(window.EVENTS).slice(0, 10).map(function (p, i) {
        var others = shuffle(window.EVENTS.filter(function (x) { return x !== p; })).slice(0, 3).map(function (x) { return x[0]; });
        return { id: 'E' + i, u: null, k: 'mc', q: 'Which one is it?<br><b>' + esc(p[1]) + '</b>', o: [p[0]].concat(others), a: 0, x: p[0] + ' = ' + p[1] + '.' };
      });
      startQuiz('Event IDs', items); P.again = evQuiz;
    }
    tile(sc, '🪪', 'Event ID quiz', '10 Windows and Sysmon events and logon types', evQuiz);
    function portQuiz() {
      var items = shuffle(window.PORTS).slice(0, 10).map(function (p, i) {
        var others = shuffle(window.PORTS.filter(function (x) { return x !== p; })).slice(0, 3).map(function (x) { return x[0]; });
        return { id: 'P' + i, u: null, k: 'mc', q: 'Which port does <b>' + esc(p[1]) + '</b> use?', o: [p[0]].concat(others), a: 0, x: p[1] + ' = port ' + p[0] + '.' };
      });
      startQuiz('Port numbers', items); P.again = portQuiz;
    }
    tile(sc, '🔌', 'Port number quiz', '10 common ports you must know', portQuiz);
    function acrQuiz() {
      var items = shuffle(window.ACRONYMS).slice(0, 10).map(function (p, i) {
        var others = shuffle(window.ACRONYMS.filter(function (x) { return x !== p; })).slice(0, 3).map(function (x) { return x[1]; });
        return { id: 'A' + i, u: null, k: 'mc', q: 'What does <b>' + esc(p[0]) + '</b> stand for?', o: [p[1]].concat(others), a: 0, x: p[0] + ' = ' + p[1] + '.' };
      });
      startQuiz('Acronyms', items); P.again = acrQuiz;
    }
    tile(sc, '🔤', 'Acronym quiz', '10 acronyms you will hear in a SOC', acrQuiz);
    function toolQuiz() {
      var items = shuffle(window.TOOLS).slice(0, 10).map(function (p, i) {
        var others = shuffle(window.TOOLS.filter(function (x) { return x !== p; })).slice(0, 3).map(function (x) { return x[0]; });
        return { id: 'T' + i, u: null, k: 'mc', q: 'Which tool fits: <b>' + esc(p[1]) + '</b>?', o: [p[0]].concat(others), a: 0, x: p[0] + ': ' + p[1] + '.' };
      });
      startQuiz('Tools', items); P.again = toolQuiz;
    }
    tile(sc, '🧰', 'Tool quiz', '10 SOC tools. What does each one do?', toolQuiz);
  }

  /* ================= FLASHCARDS ================= */
  function renderCardsTab(sc) {
    var t = document.createElement('div'); t.className = 'sec-title'; t.textContent = 'Flashcard decks'; t.style.marginTop = '0'; sc.appendChild(t);
    var decks = [
      ['ev', '🪪', 'Event IDs & logon types', window.EVENTS],
      ['att', '⚔️', 'MITRE ATT&CK', window.ATTACK],
      ['acr', '🔤', 'Acronyms', window.ACRONYMS],
      ['ports', '🔌', 'Ports & protocols', window.PORTS],
      ['tools', '🧰', 'Security tools', window.TOOLS],
      ['terms', '🔑', 'Key terms', KEYTERMS]
    ];
    decks.forEach(function (d) {
      var known = Object.keys(S.known[d[0]] || {}).length;
      tile(sc, d[1], d[2], known + ' / ' + d[3].length + ' known', function () { flashDeck(d[0], d[2], d[3]); });
    });
    var p = document.createElement('div'); p.className = 'card';
    p.innerHTML = '<h3>How it works</h3><p>Tap a card to flip it. Tap "Got it" when you know it. Cards you miss come back sooner.</p>';
    sc.appendChild(p);
  }

  function flashDeck(key, name, deck) {
    S.known[key] = S.known[key] || {};
    var unknown = shuffle(deck.filter(function (c) { return !S.known[key][c[0]]; }));
    var order = unknown.length ? unknown : shuffle(deck);
    var i = 0, flipped = false;
    view = { name: 'cards', backTab: 'cards' };
    function draw() {
      stopSpeak();
      if (i >= order.length) {
        resultScreen('<div class="big">🃏</div><h1>Deck finished!</h1><p style="color:var(--muted)">' + Object.keys(S.known[key]).length + ' / ' + deck.length + ' known in ' + esc(name) + '</p>',
          [{ label: 'Go again', fn: function () { flashDeck(key, name, deck); } }, { label: 'Done', ghost: true, fn: function () { home('cards'); } }], 'cards');
        return;
      }
      var c = order[i]; flipped = false;
      $app.innerHTML = '';
      var w = document.createElement('div'); w.className = 'player';
      w.innerHTML = '<div class="ph"><button class="x">✕</button><div class="bar"><i style="width:' + (i / order.length * 100) + '%"></i></div><div style="color:var(--muted);font-size:14px">' + (i + 1) + '/' + order.length + '</div></div>' +
        '<div class="pbody"><div class="kind"><span>🃏 ' + esc(name) + '</span></div>' +
        '<div class="flash"><div class="flash-inner"><div class="face front">' + esc(c[0]) + '<small>Tap to flip</small></div><div class="face back">' + esc(c[1]) + '<small>Tap to flip back</small></div></div></div></div>' +
        '<div class="pfoot"><div class="btnrow"><button class="btn ghost again">↻ Again</button><button class="btn got">✔ Got it</button></div></div>';
      $app.appendChild(w);
      w.querySelector('.kind').appendChild(speakBtn(function () { return flipped ? c[1] : c[0]; }));
      w.querySelector('.x').onclick = function () { home('cards'); };
      var f = w.querySelector('.flash');
      f.onclick = function () { flipped = !flipped; f.classList.toggle('flipped', flipped); if (S.settings.autoRead) speak(flipped ? c[1] : c[0]); };
      w.querySelector('.again').onclick = function () { delete S.known[key][c[0]]; save(); order.splice(Math.min(order.length, i + 4), 0, c); i++; draw(); };
      w.querySelector('.got').onclick = function () { S.known[key][c[0]] = 1; save(); addXp(1); i++; draw(); };
      if (S.settings.autoRead) setTimeout(function () { speak(c[0]); }, 250);
    }
    draw();
  }

  /* ================= PROGRESS / SETTINGS ================= */
  function parts() {
    var c = 0, t = 0; Object.keys(S.stats).forEach(function (u) { c += S.stats[u].c; t += S.stats[u].t; });
    var cs = 0; CASES.forEach(function (x) { cs += S.cases[x.id] ? S.cases[x.id].best : 0; });
    var rd = IQ.filter(function (_, i) { return S.iv[i] && S.iv[i].r === 2; }).length;
    var les = LESSONS.filter(function (l) { return S.done[l.id]; }).length;
    return [
      ['🗺️', 'Lessons finished', les / LESSONS.length, 35, les + ' / ' + LESSONS.length],
      ['🚨', 'SOC Shift cases', cs / (CASES.length * 100), 25, Object.keys(S.cases).length + ' / ' + CASES.length + ' worked'],
      ['🎯', 'Question accuracy', t ? c / t * Math.min(1, t / 100) : 0, 20, t ? Math.round(c / t * 100) + '% of ' + t : 'none yet'],
      ['🎤', 'Interview answers ready', rd / IQ.length, 20, rd + ' / ' + IQ.length]
    ];
  }
  function readiness() { return Math.round(parts().reduce(function (a, p) { return a + p[2] * p[3]; }, 0)); }
  function rank(r) { return r >= 85 && S.exams.some(function (e) { return e.p >= 80; }) ? '🏆 Expert analyst' : r >= 65 ? '🥇 Tier 2 level' : r >= 40 ? '🥈 Tier 1 level' : r >= 15 ? '🥉 Junior analyst' : '🌱 Trainee'; }

  function renderMe(sc) {
    var doneN = Object.keys(S.done).length;
    var r = readiness();
    var c = document.createElement('div'); c.className = 'stats'; c.style.marginTop = '0';
    c.innerHTML = '<div class="stat"><b>🔥 ' + streakNow() + '</b><small>Day streak</small></div><div class="stat"><b>⚡ ' + S.xp + '</b><small>Total XP</small></div><div class="stat"><b>' + doneN + '/' + LESSONS.length + '</b><small>Lessons</small></div>';
    sc.appendChild(c);

    var rd = document.createElement('div'); rd.className = 'card';
    var lastExam = S.exams.length ? S.exams[S.exams.length - 1] : null;
    rd.innerHTML = '<h3>Training rank</h3><div style="font-size:22px;font-weight:800;margin:4px 0">' + rank(r) + '</div><p>' + r + '% of the training in this app' + (r >= 85 && !S.exams.some(function (e) { return e.p >= 80; }) ? '. Score 80% on the readiness test to reach Expert.' : '') + '</p>' +
      parts().map(function (p) { var w = Math.round(p[2] * 100); return '<div class="mrow"><div class="top"><span>' + p[0] + ' ' + p[1] + '</span><span>' + p[4] + '</span></div><div class="bar"><i style="width:' + w + '%"></i></div></div>'; }).join('') +
      (lastExam ? '<p>Last readiness test: <b style="color:' + (lastExam.p >= 80 ? 'var(--good)' : 'var(--bad)') + '">' + lastExam.p + '%</b> on ' + lastExam.d + '</p>' : '');
    sc.appendChild(rd);

    var m = document.createElement('div'); m.className = 'card'; m.innerHTML = '<h3>Unit mastery</h3>';
    UNITS.forEach(function (u) {
      var st = S.stats[u.id] || { c: 0, t: 0 }, p = st.t ? Math.round(st.c / st.t * 100) : 0;
      var ls = lessonsOf(u.id), dn = ls.filter(function (l) { return S.done[l.id]; }).length;
      m.innerHTML += '<div class="mrow"><div class="top"><span>' + u.icon + ' ' + esc(u.short) + '</span><span>' + (st.t ? p + '%' : 'no answers yet') + ' · ' + dn + '/' + ls.length + ' lessons</span></div><div class="bar"><i style="width:' + p + '%;background:' + u.color + '"></i></div></div>';
    });
    sc.appendChild(m);

    var info = document.createElement('div'); info.className = 'card';
    info.innerHTML = '<h3>Beyond this app</h3><p>The app teaches the thinking. Employers also want proof of hands-on work:<br><br>• Build a small home lab with <b>Wazuh</b> or <b>Splunk</b> and <b>Sysmon</b><br>• Practice on TryHackMe, LetsDefend or CyberDefenders<br>• Write up 3 cases as short reports for your portfolio<br>• CompTIA <b>Security+</b> appears in many entry-level SOC postings</p>';
    sc.appendChild(info);

    var st = document.createElement('div'); st.className = 'card'; st.innerHTML = '<h3>Settings</h3>';
    function row(lab, sub, ctl) { var d = document.createElement('div'); d.className = 'set'; d.innerHTML = '<div class="lab">' + lab + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; d.appendChild(ctl); st.appendChild(d); }
    var sw = document.createElement('button'); sw.className = 'switch' + (S.settings.autoRead ? ' on' : '');
    sw.onclick = function () { S.settings.autoRead = !S.settings.autoRead; save(); sw.classList.toggle('on', S.settings.autoRead); };
    row('Auto read aloud', 'On by default. Reads cards, alerts and questions as they open', sw);
    var rg = document.createElement('div'); rg.style.display = 'flex'; rg.style.alignItems = 'center'; rg.style.gap = '8px';
    rg.innerHTML = '<input type="range" min="0.5" max="1.6" step="0.1" value="' + S.settings.rate + '"><span style="min-width:34px;color:var(--muted)">' + S.settings.rate.toFixed(1) + 'x</span>';
    var inp = rg.querySelector('input'), lbl = rg.querySelector('span');
    inp.oninput = function () { S.settings.rate = parseFloat(inp.value); lbl.textContent = S.settings.rate.toFixed(1) + 'x'; save(); };
    inp.onchange = function () { speak('This is how fast I will read.'); };
    row('Speech speed', null, rg);
    function seg(opts, val, fn) {
      var d = document.createElement('div'); d.className = 'seg';
      opts.forEach(function (o) { var b = document.createElement('button'); b.textContent = o[1]; if (o[0] === val) b.className = 'on'; b.onclick = function () { fn(o[0]); home('me'); }; d.appendChild(b); });
      return d;
    }
    row('Daily goal', null, seg([[20, '20'], [30, '30'], [50, '50'], [80, '80']], S.settings.goal, function (v) { S.settings.goal = v; save(); }));
    var rs = document.createElement('button'); rs.className = 'speak'; rs.textContent = 'Reset'; rs.style.color = 'var(--bad)';
    rs.onclick = function () { sheet('Reset all progress?', 'This deletes your XP, streak, lessons, and stats. It cannot be undone.', [{ label: 'Cancel' }, { label: 'Reset everything', ghost: true, fn: function () { localStorage.removeItem(KEY); load(); home('learn'); toast('Progress reset'); } }]); };
    row('Reset progress', null, rs);
    sc.appendChild(st);
  }

  /* ---------- image zoom ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.tagName === 'IMG' && t.closest('.q, .stem, .xp')) {
      var z = document.createElement('div'); z.className = 'zoom';
      z.innerHTML = '<div class="zhint">Pinch or scroll to read · tap ✕ to close</div><button class="zx">✕</button><div class="zwrap"><img src="' + t.getAttribute('src') + '"></div>';
      z.querySelector('.zx').onclick = function () { z.remove(); };
      var im = z.querySelector('img'), big = false;
      im.onclick = function () { big = !big; im.style.width = big ? '200%' : '100%'; };
      document.body.appendChild(z);
    }
  });

  /* ---------- boot ---------- */
  load();
  home('learn');
})();
