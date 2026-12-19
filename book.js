(function () {
  var isFile = location.protocol === 'file:';

  // Form page
  var form = document.querySelector('.book-form');
  if (form) {
    // Preselect the service from ?service=...
    var wanted = new URLSearchParams(location.search).get('service');
    var radios = form.querySelectorAll('input[name="service"]');
    var matched = false;
    radios.forEach(function (r) { if (wanted && r.value === wanted) { r.checked = true; matched = true; } });
    if (!matched && radios[0]) radios[0].checked = true;

    var note = document.createElement('p');
    note.setAttribute('role', 'alert');
    note.style.cssText = 'margin:14px 0 0;font-weight:700;color:#a12;';
    form.appendChild(note);

    form.addEventListener('submit', function (e) {
      try {
        sessionStorage.setItem('kemi-booking', JSON.stringify({
          name: form.elements.fullName.value,
          email: form.elements.email.value
        }));
      } catch (err) {}
      e.preventDefault();
      var done = function () { location.href = isFile ? 'thank-you/index.html' : '/book/thank-you/'; };
      var to = form.getAttribute('data-email');
      if (isFile || !to) { done(); return; }
      if (form.elements['bot-field'] && form.elements['bot-field'].value) { done(); return; }

      var data = {};
      new FormData(form).forEach(function (v, k) {
        if (k === 'bot-field' || k === 'form-name') return;
        data[k] = data[k] ? data[k] + ', ' + v : v;
      });
      data._subject = 'New Clarity Session booking: ' + (data.fullName || '');
      data._template = 'table';
      data._captcha = 'false';
      data._replyto = data.email || '';

      var btn = form.querySelector('button[type="submit"]');
      var label = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
      note.textContent = '';

      fetch('https://formsubmit.co/ajax/' + encodeURIComponent(to), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(data)
      }).then(function (r) { if (!r.ok) throw new Error('send failed'); done(); })
        .catch(function () {
          if (btn) { btn.disabled = false; btn.textContent = label; }
          note.textContent = 'Sorry, that did not send. Please try again, or email ' + to + ' directly.';
        });
    });
  }

  // Thank-you page: pre-fill the calendar with the name and email just entered
  var link = document.getElementById('cal-link');
  var frame = document.getElementById('cal-frame');
  if (link) {
    var data = {};
    try { data = JSON.parse(sessionStorage.getItem('kemi-booking') || '{}'); } catch (err) {}
    var url;
    try { url = new URL(link.href); } catch (err) { url = null; }
    if (url) {
      var host = url.hostname.replace(/^www\./, '');
      if (/(^|\.)(calendly\.com|cal\.com|savvycal\.com|tidycal\.com)$/.test(host)) {
        if (data.name) url.searchParams.set('name', data.name);
        if (data.email) url.searchParams.set('email', data.email);
      }
      link.href = url.href;
      if (frame) {
        var f = new URL(url.href);
        if (/calendly\.com$/.test(host)) { f.searchParams.set('embed_domain', location.hostname || 'localhost'); f.searchParams.set('embed_type', 'Inline'); }
        frame.src = f.href;
      }
    }
  }
})();
