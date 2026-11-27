// Registered now (before saa-kit.js loads) so this page's own gate message runs before the
// kit's shared Next lock; the check itself is set up on DOMContentLoaded below.
document.addEventListener('click', function (e) { if (window.__mc2Gate) { window.__mc2Gate(e); } }, true);

// Slide deck: every .page is one slide (13 in total). The footer Back / Next buttons move
// between slides and the progress bars + "n / 13" counter are built from the slide count.
// In-memory state only.
document.addEventListener('DOMContentLoaded', function () {
  var pages = Array.prototype.slice.call(document.querySelectorAll('.page'));
  var backBtn = document.getElementById('deck-back');
  var nextBtn = document.getElementById('deck-next');
  var restartBtn = document.getElementById('deck-restart');
  var dotsWrap = document.getElementById('deck-dots');
  var count = document.getElementById('deck-count');
  var total = pages.length;
  var current = 0;

  pages.forEach(function () {
    var dot = document.createElement('span');
    dot.className = 'progress-dot';
    dotsWrap.appendChild(dot);
  });
  var dots = dotsWrap.querySelectorAll('.progress-dot');

  function showPage(index) {
    current = Math.max(0, Math.min(total - 1, index));
    pages.forEach(function (page, i) {
      page.hidden = i !== current;
      page.classList.toggle('active', i === current);
    });
    dots.forEach(function (dot, i) {
      dot.classList.toggle('done', i < current);
      dot.classList.toggle('active', i === current);
    });
    count.textContent = (current + 1) + ' / ' + total;
    backBtn.classList.toggle('is-hidden', current === 0);
    backBtn.disabled = current === 0;
    var last = current === total - 1;
    nextBtn.hidden = last;
    restartBtn.hidden = !last;
  }

  backBtn.addEventListener('click', function () { showPage(current - 1); });
  nextBtn.addEventListener('click', function () { showPage(current + 1); });
  // Start over: a clean reload clears every answer and every finished activity
  restartBtn.addEventListener('click', function () { window.__mc2Leaving = true; location.reload(); });

  showPage(0);
});

// Slide 10: choose one arena (radio cards). The choice is shown again on slides 11 and 12.
document.addEventListener('DOMContentLoaded', function () {
  var choices = Array.prototype.slice.call(document.querySelectorAll('.mc2-choice'));
  var names = [document.getElementById('mc2-arena-name'), document.getElementById('mc2-arena-name-2')];
  window.__mc2Arena = '';
  choices.forEach(function (c) {
    c.addEventListener('click', function () {
      choices.forEach(function (o) { o.classList.remove('selected'); o.setAttribute('aria-checked', 'false'); });
      c.classList.add('selected');
      c.setAttribute('aria-checked', 'true');
      window.__mc2Arena = c.getAttribute('data-arena');
      names.forEach(function (n) { if (n) { n.textContent = window.__mc2Arena; } });
    });
  });
});

// Gates for the slides that are not kits (10 and 11). Each gate is a .saa-kit-style line, so
// Next locks and looks locked the same way as on the kit screens. Next shows the gate's short
// message until the task is done.
document.addEventListener('DOMContentLoaded', function () {
  var gates = Array.prototype.slice.call(document.querySelectorAll('.ga-gate'));
  function val(id) { var e = document.getElementById(id); return e ? e.value.trim() : ''; }
  function words(s) { return s.split(/\s+/).filter(function (w) { return /\w/.test(w); }).length; }
  function ok(g) {
    var kind = g.getAttribute('data-gate');
    if (kind === 'arena') { return !!window.__mc2Arena; }
    if (kind === 'reason') { return words(val('mc2-why')) >= 5 && words(val('mc2-judge')) >= 5; }
    return true;
  }
  function refresh() {
    gates.forEach(function (g) {
      var d = ok(g);
      if (d !== g.classList.contains('is-done')) {
        g.classList.toggle('is-done', d);
        if (d) { g.removeAttribute('data-saa-locked'); } else { g.setAttribute('data-saa-locked', ''); }
        if (d) { g.textContent = ''; try { g.dispatchEvent(new CustomEvent('saa:done', { bubbles: true })); } catch (e) {} }
      }
    });
  }
  document.addEventListener('input', refresh);
  document.addEventListener('click', function () { setTimeout(refresh, 0); });
  // runs before the kit's own Next lock (registered at the top of this file)
  window.__mc2Gate = function (e) {
    var b = e.target.closest && e.target.closest('#deck-next');
    if (!b) { return; }
    refresh();
    var g = gates.filter(function (x) { return !x.classList.contains('is-done') && x.offsetParent !== null; })[0];
    if (!g) { return; }
    e.preventDefault(); e.stopImmediatePropagation();
    g.textContent = g.getAttribute('data-msg');
    g.classList.remove('ga-shake'); void g.offsetWidth; g.classList.add('ga-shake');
    var f = g.closest('.page').querySelector('textarea:placeholder-shown, textarea, .mc2-choice');
    if (f && g.getAttribute('data-gate') !== 'arena') { try { f.focus({ preventScroll: false }); } catch (x) { f.focus(); } }
  };
  refresh();

  // last slide: when the last question is right, say that the reading is finished
  var last = document.querySelector('.mc2-last');
  if (last) {
    last.addEventListener('saa:done', function () {
      var w = last.querySelector('.saa-k-why');
      if (w && w.textContent.indexOf('You have finished') < 0) { w.textContent = w.textContent + ' You have finished this reading. Well done.'; }
    });
  }

  // typed work is lost on a refresh: ask first
  window.addEventListener('beforeunload', function (e) {
    if (window.__mc2Leaving) { return; }
    var typed = Array.prototype.some.call(document.querySelectorAll('textarea'), function (t) { return t.value.trim(); });
    if (typed) { e.preventDefault(); e.returnValue = ''; }
  });
});

// start screen: the "one task, three paths" picture above the title (the overlay is built by the layer)
document.addEventListener('DOMContentLoaded', function () {
  setTimeout(function () {
    var mid = document.querySelector('#saa-start .saa-mid');
    if (!mid || mid.querySelector('.ga5-start-hero')) { return; }
    var img = document.createElement('img');
    img.className = 'ga5-start-hero';
    img.src = 'assets/hero-judge-arena.svg';
    img.alt = 'One task splits into three paths: AI may help, help then check closely, do not use AI.';
    mid.insertBefore(img, mid.firstChild);
  }, 0);
});

// pictures under the left-hand text: the layer splits each slide into .saa-lead / .saa-work,
// then the picture is moved under the slide's own text (no words are added)
document.addEventListener('DOMContentLoaded', function () {
  function moveFigs() {
    document.querySelectorAll('.ga5-lead-fig').forEach(function (fig) {
      var page = fig.closest('.page');
      var lead = page && page.querySelector('.saa-lead');
      if (lead && fig.parentNode !== lead) { lead.appendChild(fig); }
    });
  }
  moveFigs();
  setTimeout(moveFigs, 60);
  setTimeout(moveFigs, 400);
});
