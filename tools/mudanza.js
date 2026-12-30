(function () {
  var OLD = 'revancha-mu.vercel.app', HOME = 'https://bola-futbol.vercel.app', MARK = '#mudanza=', BOOKS = [['revancha-liga', 'bola-futbol'], ['revancha.v1', 'bola-futbol.v1']];
  var parse = function (text) { try { return JSON.parse(text) || null; } catch (e) { return null; } };
  var steps = function (key, book) {
    if (!book) return -1;
    if (key == 'bola-futbol') return (book.level || 1) * 1e6 + (book.step || 0) * 1e4 + (book.won || 0) * 100 + ((book.potrero || {}).played || 0) + ((book.pixel || {}).played || 0);
    return (book.season || 0) * 1e6 + ((book.car || {}).d || 0) * 1e4 + ((book.car || {}).fx || 0) * 100 + (book.form || []).length + (book.onb ? 1 : 0);
  };
  if (location.hostname == OLD) {
    var bag = {};
    try { BOOKS.forEach(function (pair) { var text = localStorage.getItem(pair[1]) || localStorage.getItem(pair[0]); if (text) bag[pair[1]] = text; }); } catch (e) { bag = {}; }
    location.replace(HOME + location.pathname + location.search + (Object.keys(bag).length ? MARK + encodeURIComponent(JSON.stringify(bag)) : location.hash));
    return;
  }
  if (location.hash.indexOf(MARK) != 0) return;
  try {
    var got = document.referrer.indexOf('https://' + OLD) == 0 ? parse(decodeURIComponent(location.hash.slice(MARK.length))) : null;
    if (got) BOOKS.forEach(function (pair) {
      var key = pair[1], came = parse(got[key]), text = localStorage.getItem(key), here = parse(text); if (!came || steps(key, came) <= steps(key, here)) return;
      if (here && here.red) came.red = here.red; if (text) localStorage.setItem(key + '.antes', text); localStorage.setItem(key, JSON.stringify(came));
    });
  } catch (e) { got = null; }
  history.replaceState(null, '', location.pathname + location.search);
})();
