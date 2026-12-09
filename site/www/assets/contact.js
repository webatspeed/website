// Hand-written, not build output. Contact details are assembled here at runtime, so the
// served HTML contains no user@host.tld string for an address harvester to regex out of it.
// The anchors ship empty and this fills in both href and text.
//
// Each anchor is paired with a <noscript> carrying the same detail in "(at)" form. That keeps
// the Impressum readable with scripting off — § 5 DDG wants the address constantly available,
// not conditional on JS — while still not matching the pattern harvesters look for.
(function () {
  var user = ['torsten', 'krohn'].join('.');
  var host = ['webatspeed', 'com'].join('.');
  var digits = ['+49', '30', '86323207'];

  // Assembled rather than written, so the literal never appears in this file either.
  var address = user + String.fromCharCode(64) + host;

  Array.prototype.forEach.call(document.querySelectorAll('a[data-contact]'), function (link) {
    if (link.getAttribute('data-contact') === 'phone') {
      link.href = 'tel:' + digits.join('');
      link.textContent = digits.join(' ');
      return;
    }
    link.href = 'mailto:' + address;
    // The footer prints the masked form; body copy prints the address itself.
    link.textContent = link.hasAttribute('data-mask') ? user + ' (at) ' + host : address;
  });
})();
