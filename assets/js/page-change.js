/*
 * Movement between two pages (view transitions across documents), one of these kinds:
 * - forward, back: along the line of a journey (days, cities), the line travels on by one station
 * - open, close: a ticket is torn off, the coloured part becomes the head of the journey, and back again;
 *   between a journey and its recap the head just stays
 * - day-open, day-close: the mark of a day in a list grows into its station on the line, and back again
 * - page: anything else on wide screens, only the mark in the bar moves to the other part of the site
 * This file only gives the parts their names, the movement itself is in _sass/_motion.scss. It has to run before the
 * first paint, so it is not deferred. Browsers without the feature change pages as always.
 */
(function () {
  if (!('onpagereveal' in window) || !window.navigation) return;
  var named = [];

  function name(element, property, value) {
    if (!element) return;
    element.style.setProperty(property, value);
    named.push([element, property]);
  }

  function clear() {
    named.forEach(function (entry) { entry[0].style.removeProperty(entry[1]); });
    named = [];
    document.querySelectorAll('.is-torn').forEach(function (ticket) { ticket.classList.remove('is-torn'); });
  }

  function path(url) {
    return url ? new URL(url, location.href).pathname : '';
  }

  function folder(url) {
    return path(url).replace(/[^/]*$/, '');
  }

  function inView(element) {
    var box = element.getBoundingClientRect();
    return box.height > 0 && box.bottom > 0 && box.top < innerHeight;
  }

  /** 1 when the other page is the next station of this one, -1 for the one before, otherwise 0 */
  function stepTo(url) {
    var next = document.querySelector('.day-line [rel="next"]');
    var previous = document.querySelector('.day-line [rel="prev"]');
    if (next && path(next.href) === path(url)) return 1;
    return previous && path(previous.href) === path(url) ? -1 : 0;
  }

  /** Stations keep their number on both pages, so the browser moves them; first is the number of the left one */
  function nameLine(first) {
    var line = document.querySelector('.day-line');
    if (!inView(line)) return;
    name(line, '--move-line', 'line');
    Array.prototype.forEach.call(line.children, function (stop, i) {
      name(stop, '--move', 'stop-' + (first + i));
      name(stop, '--move-ring', 'ring-' + (first + i));
    });
  }

  /** The coloured part of a ticket, on the page of the journey it is the head */
  function nameHead(head) {
    name(head, '--move', 'ticket');
    name(head.querySelector('h1, h2, h3'), '--move', 'ticket-name');
    name(document.documentElement, '--ticket', getComputedStyle(head).backgroundColor);
  }

  function nameTicket(url) {
    var link = Array.prototype.find.call(document.querySelectorAll('.travel-ticket a.card-target'), function (a) {
      return path(a.href) === path(url) && inView(a.closest('.travel-ticket'));
    });
    if (!link || !link.offsetParent) return false;
    var ticket = link.closest('.travel-ticket');
    ticket.classList.add('is-torn');
    nameHead(ticket.querySelector('.travel-ticket__main'));
    name(ticket.querySelector('.travel-ticket__stub'), '--move', 'stub');
    return true;
  }

  function nameJourney() {
    var head = document.querySelector('.journey-head');
    if (!head || !inView(head)) return false;
    nameHead(head);
    return true;
  }

  /** A day or place in a list, by the address of its page */
  function nameRow(url) {
    var row = rowTo(url);
    if (!row || !inView(row)) return false;
    name(row, '--move-here', 'here');
    return true;
  }

  function rowTo(url) {
    var link = Array.prototype.find.call(document.querySelectorAll('#main-content .stop > a, #main-content .day-row > a'), function (a) {
      return path(a.href) === path(url);
    });
    return link && link.parentNode;
  }

  /** The large station on the page of a day or place */
  function nameStation() {
    var station = document.querySelector('.day-line__stop--here');
    if (!station || !inView(station)) return false;
    name(station, '--move-ring', 'here');
    // The neighbours only so that they stay in front of the line
    name(station.previousElementSibling, '--move-ring', 'neighbour-1');
    name(station.nextElementSibling, '--move-ring', 'neighbour-2');
    name(station.parentNode, '--move-line', 'line');
    return true;
  }

  function nameBar() {
    name(document.querySelector('.topbar'), '--move', 'topbar');
    name(document.querySelector('.topnav'), '--move-mark', 'mark');
  }

  /** Names the parts of the page one leaves, returns the kind of movement or nothing */
  function leave(url) {
    var step = stepTo(url);
    nameBar();
    if (step) {
      nameLine(1);
      return step > 0 ? 'forward' : 'back';
    }
    if (rowTo(url)) {
      if (nameRow(url)) return 'day-open';
    } else if (document.querySelector('.day-line')) {
      if (nameStation()) return 'day-close';
    } else if (nameTicket(url)) {
      return 'open';
    } else if (nameJourney()) {
      return 'close';
    }
    return 'page';
  }

  /** The same for the page that comes, false when it does not have the parts for it */
  function arrive(kind, url) {
    nameBar();
    if (kind === 'forward' || kind === 'back') {
      nameLine(kind === 'forward' ? 2 : 0);
      return true;
    }
    if (kind === 'open') return nameJourney();
    if (kind === 'close') return nameTicket(url) || (folder(url) === folder(location.href) && nameJourney());
    if (kind === 'day-open') return nameStation();
    if (kind === 'day-close') return nameRow(url);
    return document.querySelector('.topnav').getClientRects().length > 0;
  }

  // The kind is decided by the page one leaves, the next page has to know it
  function remember(kind) {
    try { sessionStorage.setItem('page-change', kind); } catch (e) { /* storage blocked: pages change at once */ }
  }

  function recall() {
    try { return sessionStorage.getItem('page-change'); } catch (e) { return null; }
  }

  function finish(transition) {
    transition.ready.catch(function () {}); // skipped, that is fine
    transition.finished.catch(function () {}).then(clear);
  }

  window.addEventListener('pageswap', function (event) {
    if (!event.viewTransition) return;
    var to = event.activation && event.activation.entry;
    clear();
    if (to && to.url) remember(leave(to.url));
    else event.viewTransition.skipTransition();
    finish(event.viewTransition);
  });

  window.addEventListener('pagereveal', function (event) {
    clear(); // the browser may have kept this page as it was
    if (!event.viewTransition) return;
    var from = navigation.activation && navigation.activation.from;
    var kind = recall();
    // The page one leaves can only guess where it leads, so at least the mark in the bar moves
    if (kind && from && from.url && !arrive(kind, from.url)) kind = arrive('page') && 'page';
    if (kind && from && from.url) event.viewTransition.types.add(kind);
    else event.viewTransition.skipTransition();
    finish(event.viewTransition);
  });
})();
