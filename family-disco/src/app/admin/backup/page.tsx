export default function P() {
  return (
    <section className="adm-sec card"><h2>Sauvegarde</h2>
      <p>Télécharge un fichier JSON contenant tous les contenus (soirées, membres, médias, votes, quiz, souvenirs…) ainsi que des liens valables 24 h vers les photos et vidéos.</p>
      <a className="btn primary" href="/api/admin/backup" download>Télécharger la sauvegarde</a>
      <p className="muted" style={{ marginTop: 12 }}>Conservez ce fichier en lieu sûr : il contient des données personnelles de la famille.</p>
    </section>
  );
}
