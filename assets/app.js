/* Nudge Learn site behaviour. No third-party scripts, no cookies, no tracking.
   All user text is written with textContent, never innerHTML. */
(function () {
  'use strict';

  var CONFIG = {
    // Pilot sign-ups are sent to this inbox by FormSubmit (formsubmit.co).
    // The first sign-up triggers a one-time activation email to this address.
    signupEndpoint: 'https://formsubmit.co/ajax/christopher@blackrosedigital.com',
    contactEmail: 'christopher@blackrosedigital.com',
    requestTimeoutMs: 15000,
    minSecondsBetweenSubmits: 30
  };

  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  /* Progress bars: widths come from data-w so the page needs no inline styles (strict CSP). */
  function initMeters() {
    $all('.meter i[data-w]').forEach(function (bar) {
      var w = Math.max(0, Math.min(100, parseInt(bar.getAttribute('data-w'), 10) || 0));
      bar.style.width = w + '%';
    });
  }

  /* Hero demo: the hint ladder. */
  function initDemo() {
    var form = $('#demo-form');
    if (!form) return;
    var log = $('#demo-log');
    var input = $('#demo-answer');
    var hintBtn = $('#demo-hint');
    var hints = [
      'Start by getting 2x on its own. What could you do to both sides to cancel the − 7?',
      'Adding 7 to both sides gives 2x = 18. What does 2x mean?',
      'x is being multiplied by 2. Which operation undoes that? Do it to both sides.'
    ];
    var used = 0;
    var solved = false;

    function say(cls, text, label) {
      var b = el('div', 'bubble ' + cls);
      if (label) b.appendChild(el('b', null, label));
      b.appendChild(document.createTextNode(text));
      log.appendChild(b);
      b.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    function parseAnswer(raw) {
      var s = String(raw || '').toLowerCase().replace(/\s+/g, '').replace(/^x=/, '');
      if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
      return parseFloat(s);
    }

    hintBtn.addEventListener('click', function () {
      if (solved || used >= hints.length) return;
      say('hint', hints[used], 'Hint ' + (used + 1) + ' of 3');
      used += 1;
      if (used >= hints.length) {
        hintBtn.disabled = true;
        hintBtn.textContent = 'No more hints: try it now';
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (solved) return;
      var raw = input.value.trim();
      if (!raw) { input.focus(); return; }
      say('student', raw.slice(0, 12));
      var n = parseAnswer(raw);
      if (n === null) {
        say('bad', 'I need a number for x, like x = 4. Have another go.');
      } else if (n === 9) {
        solved = true;
        say('good', 'Spot on: x = 9. Check it: 2 × 9 − 7 = 11.');
        say('tutor-says', used === 0 ? 'And with no hints. That one is secure on your Nudge Map.' : 'You got there with ' + used + (used === 1 ? ' hint' : ' hints') + '. Next time, try one fewer.');
        input.disabled = true;
        hintBtn.disabled = true;
        form.querySelector('button[type="submit"]').disabled = true;
      } else if (n === 18) {
        say('bad', 'Nearly. You found 2x = 18, but the question asks for x, not 2x. What is one lot of x?');
      } else if (n === 2) {
        say('bad', 'Not quite. Did you take 7 away instead of adding it? The − 7 is cancelled by + 7.');
      } else {
        say('bad', 'Not quite. Put your answer back in: 2 × ' + n + ' − 7 doesn’t make 11. Want a hint?');
      }
      input.value = '';
    });
  }

  /* Study mode tabs, following the WAI-ARIA tabs pattern. */
  function initTabs() {
    var tabs = $all('[role="tab"]');
    if (!tabs.length) return;
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === 'Home') next = tabs[0];
        if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
  }

  function initLearn() {
    var box = $('#learn-choice');
    if (!box) return;
    var out = $('#learn-feedback');
    $all('button', box).forEach(function (b) {
      b.addEventListener('click', function () {
        $all('button', box).forEach(function (x) { x.classList.remove('is-right', 'is-wrong'); });
        var right = b.getAttribute('data-right') === 'true';
        b.classList.add(right ? 'is-right' : 'is-wrong');
        out.textContent = right
          ? 'Yes. Taking 5 from both sides keeps it balanced and leaves 3x = 15.'
          : 'Not quite. Whatever you do has to happen to both sides, or it stops being balanced.';
      });
    });
  }

  function initExamTimer() {
    var display = $('#exam-timer');
    if (!display) return;
    var start = $('#exam-start');
    var reset = $('#exam-reset');
    var total = 90 * 60;
    var left = total;
    var handle = null;
    function render() {
      var h = Math.floor(left / 3600), m = Math.floor((left % 3600) / 60), s = left % 60;
      display.textContent = [h, m, s].map(function (v) { return String(v).padStart(2, '0'); }).join(':');
    }
    function stop() { clearInterval(handle); handle = null; start.textContent = left < total ? 'Resume' : 'Start the clock'; }
    start.addEventListener('click', function () {
      if (handle) { stop(); return; }
      start.textContent = 'Pause';
      handle = setInterval(function () {
        left = Math.max(0, left - 1);
        render();
        if (left === 0) { stop(); display.textContent = 'Time’s up'; }
      }, 1000);
    });
    reset.addEventListener('click', function () { stop(); left = total; render(); start.textContent = 'Start the clock'; });
    render();
  }

  /* Snap a question: the photo is previewed locally only and never leaves the device. */
  function initSnap() {
    var file = $('#snap-file');
    if (!file) return;
    var out = $('#snap-out');
    var lastUrl = null;
    var allowed = ['image/png', 'image/jpeg', 'image/webp'];
    file.addEventListener('change', function () {
      out.textContent = '';
      if (lastUrl) { URL.revokeObjectURL(lastUrl); lastUrl = null; }
      var f = file.files && file.files[0];
      if (!f) return;
      if (allowed.indexOf(f.type) === -1) {
        out.appendChild(el('p', 'status fail', 'That file isn’t a photo. Choose a PNG, JPEG or WebP image.'));
        file.value = '';
        return;
      }
      if (f.size > 8 * 1024 * 1024) {
        out.appendChild(el('p', 'status fail', 'That photo is over 8 MB. Choose a smaller one.'));
        file.value = '';
        return;
      }
      lastUrl = URL.createObjectURL(f);
      var img = el('img');
      img.src = lastUrl;
      img.alt = 'Your photo of the question';
      img.className = 'snap-preview';
      out.appendChild(img);
      var b1 = el('div', 'bubble tutor-says', 'Got it. Before I help, what do you already know about this question? Tell me the first step you’d try.');
      var b2 = el('div', 'bubble hint');
      b2.appendChild(el('b', null, 'How it works in the real tutor'));
      b2.appendChild(document.createTextNode('The tutor reads the question, then guides you with up to three hints instead of giving the answer.'));
      out.appendChild(b1);
      out.appendChild(b2);
    });
  }

  /* Nudge Map: Maths units by year. States are sample data for the demo. */
  var UNITS = {
    7: [['Place value', 'secure'], ['Algebra notation', 'secure'], ['Fractions', 'growing'], ['Angles', 'secure'], ['Ratio', 'growing']],
    8: [['Negative numbers', 'secure'], ['Sequences', 'growing'], ['Area and volume', 'revisit'], ['Percentages', 'growing']],
    9: [['Linear equations', 'secure'], ['Expanding brackets', 'revisit'], ['Pythagoras', 'growing'], ['Probability', ''], ['Graphs', '']],
    10: [['Simultaneous equations', ''], ['Trigonometry', ''], ['Statistics', ''], ['Quadratics', '']],
    11: [['Vectors', ''], ['Circle theorems', ''], ['Revision and mocks', '']]
  };
  var STATE_TEXT = { secure: 'Secure: you’ve shown you can do this without hints.', growing: 'Growing: getting there. A little more practice will make it secure.', revisit: 'Revisit: this one needs another look before it’s solid.', '': 'Not started yet.' };
  var NEXT = { secure: 'Keep it fresh with a quick review in a few weeks.', growing: 'Try 10 practice questions with no more than one hint each.', revisit: 'Start with the short lesson, then print a worksheet on it.', '': 'Opens when your class reaches this unit.' };

  function initMap() {
    var detail = $('#map-detail');
    if (!detail) return;
    var all = [];
    Object.keys(UNITS).forEach(function (year) {
      var holder = $('.stones[data-year="' + year + '"]');
      if (!holder) return;
      UNITS[year].forEach(function (u) {
        var b = el('button', 'stone', u[0]);
        b.type = 'button';
        b.setAttribute('data-state', u[1]);
        b.setAttribute('aria-pressed', 'false');
        b.setAttribute('aria-label', u[0] + ', Year ' + year + ', ' + (u[1] || 'not started'));
        b.addEventListener('click', function () {
          all.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
          b.setAttribute('aria-pressed', 'true');
          detail.textContent = '';
          detail.appendChild(el('h3', null, u[0]));
          detail.appendChild(el('p', 'small muted', 'Maths, Year ' + year));
          detail.appendChild(el('p', null, STATE_TEXT[u[1]]));
          detail.appendChild(el('p', null, 'Next step: ' + NEXT[u[1]]));
        });
        holder.appendChild(b);
        all.push(b);
      });
    });
  }

  /* Pilot sign-up form. */
  function initSignup() {
    var form = $('#pilot-form');
    if (!form) return;
    var status = $('#pf-status');
    var submit = $('#pf-submit');
    var lastSubmit = 0;
    var EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;

    function setError(input, errEl, msg) {
      errEl.textContent = msg || '';
      if (msg) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid');
    }
    function showStatus(kind, text, withMail) {
      status.textContent = '';
      var p = el('p', 'status ' + kind, text);
      if (withMail) {
        p.appendChild(document.createTextNode(' '));
        var a = el('a', null, CONFIG.contactEmail);
        a.href = 'mailto:' + CONFIG.contactEmail + '?subject=' + encodeURIComponent('Nudge Learn pilot');
        p.appendChild(a);
        p.appendChild(document.createTextNode('.'));
      }
      status.appendChild(p);
    }

    function validate() {
      var ok = true;
      var name = $('#pf-name'), email = $('#pf-email'), consent = $('#pf-consent');
      var n = name.value.trim(), m = email.value.trim();
      if (n.length < 2) { setError(name, $('#pf-name-err'), 'Enter your name.'); ok = false; } else setError(name, $('#pf-name-err'));
      if (!EMAIL_RE.test(m)) { setError(email, $('#pf-email-err'), 'Enter an email address like name@example.com.'); ok = false; } else setError(email, $('#pf-email-err'));
      if (!consent.checked) { setError(consent, $('#pf-consent-err'), 'Tick this box to confirm you’re the parent or carer.'); ok = false; } else setError(consent, $('#pf-consent-err'));
      if (!ok) {
        var first = form.querySelector('[aria-invalid="true"]');
        if (first) first.focus();
      }
      return ok;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      status.textContent = '';
      if (!validate()) return;
      // Spam trap: real people never fill the hidden field.
      if ($('#pf-website').value) { showStatus('ok', 'Thanks. We’ll be in touch about the pilot soon.'); form.reset(); return; }
      var now = Date.now();
      if (now - lastSubmit < CONFIG.minSecondsBetweenSubmits * 1000) {
        showStatus('fail', 'You’ve just applied. Wait a moment before sending again.');
        return;
      }
      lastSubmit = now;

      var payload = {
        name: $('#pf-name').value.trim().slice(0, 80),
        email: $('#pf-email').value.trim().slice(0, 120),
        year_group: $('#pf-year').value,
        subject: $('#pf-subject').value,
        consent: 'Parent or carer confirmed',
        _subject: 'New Nudge Learn pilot application',
        _template: 'table',
        _honey: ''
      };

      submit.disabled = true;
      submit.textContent = 'Sending…';
      var controller = ('AbortController' in window) ? new AbortController() : null;
      var timer = setTimeout(function () { if (controller) controller.abort(); }, CONFIG.requestTimeoutMs);

      fetch(CONFIG.signupEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload),
        credentials: 'omit',
        referrerPolicy: 'strict-origin-when-cross-origin',
        signal: controller ? controller.signal : undefined
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok || data.success === 'false' || data.success === false) throw new Error('rejected');
        });
      }).then(function () {
        showStatus('ok', 'Thanks, your application is in. We’ll email you about the pilot soon.');
        form.reset();
      }).catch(function () {
        lastSubmit = 0;
        showStatus('fail', 'Your application didn’t send. Check your connection and try again, or email us at', true);
      }).then(function () {
        clearTimeout(timer);
        submit.disabled = false;
        submit.textContent = 'Apply for a place';
      });
    });
  }

  function init() {
    initMeters();
    initDemo();
    initTabs();
    initLearn();
    initExamTimer();
    initSnap();
    initMap();
    initSignup();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
