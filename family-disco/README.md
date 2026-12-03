# AB NOVA — Family Disco Club

Site familial privé (Next.js 15 · React 19 · Supabase · GSAP · Three.js). Dossier **autonome** du dépôt `atelier-alain-bourgeon` : le site de l'atelier à la racine n'est pas touché.

## Ce qui est fait

Intro cinématographique (boule à facettes Three.js, faisceau, porte, traveling, bouton « Entrer dans la légende », bouton « Passer », son **uniquement** si l'utilisateur coche la case) · Dancefloor 3D (8 dalles, version tactile à plat sur mobile) · Dock flottant avec icônes SVG · Machine à remonter le temps (pochettes/vinyles, filtres année/thème/participant, album) · Casting (flipcards 3D) · Musée des déguisements (Bento, Coverflow, Tunnel, Plein écran, Polaroids + lightbox + votes) · Cinéma (rideaux, lecteur, volume, plein écran, favoris, « Les meilleurs moments », miniatures personnalisées) · Dossiers (enveloppes, tampon, « au hasard », accord obligatoire) · Photobooth (import, caméra, cadres 70/80/90, accessoires, textes, enregistrement/partage) · Quiz (chrono, score calculé côté base, classement, confettis, sons facultatifs) · Disco Awards (votes, podium animé) · Boîte à souvenirs (boîte 3D, dépôt, souvenir au hasard) · Prochaines fêtes (invitation animée, compte à rebours, présence, vote de thème, idées de déguisements, playlist collaborative) · Jukebox (YouTube/Spotify/Deezer uniquement, jamais d'autolecture) · Mode allégé automatique + manuel, `prefers-reduced-motion` respecté.

**Administration** (`/admin`, réservée au rôle `admin`, contrôlée côté serveur + RLS) : soirées (+ participants), import multiple photos/vidéos (miniatures automatiques), métadonnées, couverture/portrait, miniature vidéo personnalisée, membres du casting, quiz, catégories de vote (ouvrir/clôturer), fêtes + thèmes + modération, jukebox, textes du site, comptes (invitation e-mail, rôle, droit de dépôt, retrait d'accès), demandes de retrait, sauvegarde JSON.

**Aucun contenu familial n'est inventé** : tout part vide, avec des états vides qui renvoient vers l'admin.

## Mise en route

1. **Supabase** : créer un projet, exécuter `supabase/migrations/001_init.sql` (SQL Editor).
2. *Authentication → Providers → Email* : **désactiver « Allow new users to sign up »**. (Défense en profondeur : le trigger ne crée un profil que pour les comptes invités, donc un inconnu n'aurait de toute façon aucun accès.)
3. *Authentication → Email Templates* : remplacer le lien des modèles **Invite user** et **Reset password** par  
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite` (invitation) et  
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery` (réinitialisation).  
   *Authentication → URL Configuration* : Site URL = URL du site.
4. Variables d'environnement (`.env.example`) : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (serveur uniquement), `NEXT_PUBLIC_SITE_URL`.
5. **Premier administrateur** : Dashboard → Authentication → Users → *Invite user* (votre e-mail), ouvrir le lien, choisir le mot de passe, puis en SQL :  
   `update public.profiles set role = 'admin', can_upload = true where email = 'vous@exemple.fr';`
6. `npm install && npm run dev`.
7. **Vercel** : nouveau projet, *Root Directory* = `family-disco`.

## Sécurité

- Accès uniquement sur invitation ; middleware = redirection vers `/login` sans session valide.
- Toutes les tables ont la RLS ; stockage `media` **privé**, URL signées d'1 h générées côté serveur ; dépôt membre limité à `u/<son-id>/…`.
- `noindex` (en-tête, meta, robots.txt) : confort, **pas** une protection.
- Retrait sur demande : bouton « Demander le retrait » → file dans `/admin/removals` (masquer ou supprimer définitivement).
- Le score du quiz est calculé par la fonction SQL `submit_quiz`. Limite assumée : les bonnes réponses sont lisibles par un membre qui inspecte le réseau.

## Limites connues

- Fichiers : 50 Mo max (limite du plan gratuit Supabase). Photos redimensionnées côté navigateur (originaux conservés).
- Sauvegarde = JSON + liens temporaires (24 h) vers les fichiers, pas une archive ZIP.
- Lecture/pause/volume du jukebox pilotables pour YouTube uniquement ; Spotify/Deezer utilisent leurs propres commandes.
- L'ambiance sonore de l'intro et les effets du quiz sont synthétisés (WebAudio) : aucun morceau protégé n'est embarqué.
- `npm audit` signale PostCSS via Next 15 (traitement de CSS non fiable au build) : sans impact ici, le CSS est le nôtre.
