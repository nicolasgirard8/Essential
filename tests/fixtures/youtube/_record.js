// Enregistre l'affichage calculé d'un élément AU MOMENT où le parseur le rencontre,
// c'est-à-dire avant tout script de la page et avant le premier rendu.
window.__first = window.__first || {};
window.__record = function (key, selector) {
  var el = document.querySelector(selector);
  window.__first[key] = el ? getComputedStyle(el).display : 'absent';
};
