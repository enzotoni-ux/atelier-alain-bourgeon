(function () {
  var an = document.getElementById('an');
  if (an) an.textContent = new Date().getFullYear();

  var form = document.getElementById('form');
  var err = document.getElementById('err');
  if (!form) return;

  // Adresse de réception des demandes. FICTIVE : à remplacer par la vraie.
  var DEST = 'contact@exemple.fr';

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(form);
    var nom = (d.get('nom') || '').trim();
    var tel = (d.get('tel') || '').trim();
    var msg = (d.get('msg') || '').trim();
    var digits = tel.replace(/\D/g, '');

    if (!nom || digits.length < 9 || !msg) {
      err.hidden = false;
      err.textContent = !nom ? 'Indiquez votre nom.'
        : digits.length < 9 ? 'Indiquez un numéro de téléphone valide.'
        : 'Décrivez brièvement votre besoin.';
      return;
    }
    err.hidden = true;

    var subject = 'Demande de devis – ' + d.get('besoin');
    var body = 'Nom : ' + nom + '\nTéléphone : ' + tel + '\nVille : ' + (d.get('ville') || '') +
      '\nBesoin : ' + d.get('besoin') + '\n\n' + msg;
    // Ouvre le client mail de l'utilisateur. Pas de serveur : voir README pour brancher un vrai envoi.
    window.location.href = 'mailto:' + DEST + '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
  });
})();
