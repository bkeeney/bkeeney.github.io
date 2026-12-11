(function () {
  var form = document.getElementById('contact-form');
  if (!form) return;
  var status = document.getElementById('contact-status');
  var button = form.querySelector('button[type=submit]');

  function say(msg, bad) {
    status.textContent = msg;
    status.className = 'formstatus' + (bad ? ' bad' : '');
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var endpoint = form.getAttribute('data-endpoint');
    if (!endpoint) { say('The contact form is not set up yet.', true); return; }

    var data = {
      name: form.elements.name.value,
      email: form.elements.email.value,
      message: form.elements.message.value,
      website: form.elements.website.value
    };
    button.disabled = true;
    say('Sending...');

    // text/plain keeps this a "simple" request, so Apps Script needs no CORS preflight.
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(data)
    })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res.ok) throw new Error(res.error || 'failed');
        form.reset();
        say('Thanks, I’ll get back to you soon.');
      })
      .catch(function () {
        say('Sorry, that didn’t send. Please try again in a bit.', true);
      })
      .then(function () { button.disabled = false; });
  });
})();
