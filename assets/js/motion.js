/* Movements that depend on scrolling: band beside an entry, bars of the statistics, latest station while
 * travelling, stamp at the end of a journey, lists and quotes of a recap. */
(function () {
  if (!canMove()) return;
  var DURATION = 800; // as in _sass/_motion.scss

  /** "50 Tage, 20 Orte" counts up to 50, "344.267" keeps its point on the way */
  function countUp(element) {
    var text = element.textContent;
    var digits = (text.match(/\d[\d.]*/) || ['0'])[0];
    var number = Number(digits.replace(/\./g, ''));
    var start = performance.now();
    // Keeps its final width, otherwise the line would break while the number grows
    element.style.cssText = 'white-space: nowrap; text-align: right; flex-shrink: 0; width: ' + element.getBoundingClientRect().width + 'px';
    (function step(now) {
      var share = Math.min(1, Math.max(0, now - start) / DURATION);
      element.textContent = share < 1 ? text.replace(digits, Math.round(number * (1 - Math.pow(1 - share, 3))).toLocaleString('de-DE')) : text;
      if (share < 1) requestAnimationFrame(step);
      else element.style.cssText = '';
    })(start);
  }

  /**
   * The band beside an entry is filled down to a line that stays near the top, away from the text one is reading:
   * a fifth of the screen below the bar. The end of an entry never gets up there, so on the last screen the line
   * moves down to the bottom, hardly at first and most of the way at the very end.
   */
  function initReading(entry) {
    var stations = entry.querySelectorAll('.station');
    var bar = document.querySelector('.topbar');
    var waiting = false;

    function update() {
      waiting = false;
      var height = window.innerHeight;
      var rest = document.documentElement.scrollHeight - height;
      var ramp = Math.min(height, rest);
      var end = ramp > 0 ? Math.min(1, Math.max(0, 1 - (rest - window.scrollY) / ramp)) : 1;
      var top = bar.offsetHeight + height * 0.2;
      var line = top + (height - top) * Math.pow(end, 3);
      var band = entry.getBoundingClientRect();
      var start = band.top + parseFloat(getComputedStyle(entry, '::after').top);
      entry.style.setProperty('--read', Math.min(1, Math.max(0, (line - start) / (band.bottom - start))).toFixed(4));
      stations.forEach(function (station) {
        var box = station.getBoundingClientRect();
        station.classList.toggle('is-reached', box.top + box.height / 2 <= line);
      });
    }

    function request() {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(update);
    }

    entry.classList.add('is-reading');
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    new ResizeObserver(request).observe(entry); // photos that load later
  }

  var entry = document.querySelector('.day-entry .entry-content');
  if (entry) initReading(entry);

  /** While travelling the latest station pulses: in the list of days, on the start page and on the page of the day */
  function initPulse() {
    var stations = [
      document.querySelector('[data-live="true"] .day-groups[data-order="desc"] .day-group:first-child h3'),
      document.querySelector('[data-live="true"] .latest-entries .stop__ring'),
      document.querySelector('.day-end[data-live="true"]') && document.querySelector('.day-line__stop--here b')
    ].filter(Boolean);
    onceVisible(stations, function (station) { station.classList.add('is-pulsing'); });
  }
  // After site.js has checked whether the journey is still going on
  document.addEventListener('DOMContentLoaded', initPulse);

  var bars = document.querySelectorAll('.bar');
  bars.forEach(function (bar) { bar.classList.add('is-waiting'); });
  // Not before the font is there, the width of the text depends on it
  document.fonts.ready.then(function () {
    onceVisible(bars, function (bar) {
      bar.classList.replace('is-waiting', 'is-moving');
      countUp(bar.querySelector('.bar__value'));
    });
  });

  /** Things of a recap arrive one by one, but only when they come into view, so nothing moves that is being read */
  function initRecap(recap) {
    var parts = recap.querySelectorAll('.entry-content > blockquote, .entry-content > ul:not(.bars)');
    parts.forEach(function (part) { part.classList.add('is-waiting'); });
    onceVisible(parts, function (part) { part.classList.replace('is-waiting', 'is-moving'); });
    recap.querySelectorAll('.entry-content > ul:not(.bars)').forEach(function (list) {
      Array.prototype.forEach.call(list.children, function (item, i) { item.style.setProperty('--nr', i); });
    });
    document.fonts.ready.then(function () { onceVisible(recap.querySelectorAll('.recap__stub dd'), countUp); });
  }

  var recap = document.querySelector('.recap');
  if (recap) initRecap(recap);

  var stamps = document.querySelectorAll('.stamp');
  stamps.forEach(function (stamp) { stamp.classList.add('is-waiting'); });
  onceVisible(stamps, function (stamp) { stamp.classList.replace('is-waiting', 'is-moving'); });
})();
