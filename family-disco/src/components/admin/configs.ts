import type { TableConfig } from './AdminTable';

const people = { table: 'people', value: 'id', label: 'first_name' } as const;
export const DECADES: [string, string][] = [['70s', 'Années 70'], ['80s', 'Années 80'], ['90s', 'Années 90'], ['autre', 'Autre']];

export const EVENTS: TableConfig = { table: 'events', singular: 'une soirée', order: ['event_date', false], fields: [
  { key: 'title', label: 'Nom de la soirée', type: 'text', required: true }, { key: 'event_date', label: 'Date', type: 'date', required: true },
  { key: 'theme', label: 'Thème', type: 'text' }, { key: 'location', label: 'Lieu', type: 'text', list: false },
  { key: 'description', label: 'Courte description', type: 'textarea', list: false },
  { key: 'playlist_url', label: 'Playlist de la soirée (YouTube / Spotify / Deezer)', type: 'url', embed: true, list: false },
  { key: 'participants', label: 'Participants', type: 'multi', list: false, choice: people, join: { table: 'event_participants', self: 'event_id', other: 'person_id' } },
] };

export const PEOPLE: TableConfig = { table: 'people', singular: 'un membre', order: ['sort', true], fields: [
  { key: 'first_name', label: 'Prénom', type: 'text', required: true }, { key: 'nickname', label: 'Surnom humoristique', type: 'text' },
  { key: 'signature_costume', label: 'Déguisement emblématique', type: 'text' }, { key: 'anecdote', label: 'Anecdote', type: 'textarea', list: false },
  { key: 'sort', label: 'Ordre d’affichage', type: 'number', list: false },
  { key: 'profile_id', label: 'Compte du site (facultatif)', type: 'select', list: false, choice: { table: 'profiles', value: 'id', label: 'email' } },
] };

export const MEDIA: TableConfig = { table: 'media', singular: 'un média', media: true, canCreate: false, order: ['created_at', false], fields: [
  { key: 'title', label: 'Titre', type: 'text' }, { key: 'kind', label: 'Type', type: 'select', options: [['photo', 'Photo'], ['video', 'Vidéo']], list: true },
  { key: 'event_id', label: 'Soirée', type: 'select', choice: { table: 'events', value: 'id', label: 'title' } },
  { key: 'caption', label: 'Légende', type: 'textarea', list: false },
  { key: 'costume_label', label: 'Déguisement (apparaît dans le musée)', type: 'text', help: 'Laisser vide pour ne pas exposer la photo dans le musée des déguisements.' },
  { key: 'dossier_category', label: 'Catégorie « Dossiers compromettants »', type: 'select', list: false, options: [['fous-rires', 'Fous rires'], ['choregraphies', 'Chorégraphies improbables'], ['poses', 'Poses légendaires'], ['deguisements-inattendus', 'Déguisements inattendus'], ['moments-cultes', 'Moments cultes']] },
  { key: 'consent_confirmed', label: 'Accord des personnes visibles confirmé (obligatoire pour les Dossiers)', type: 'checkbox', list: false },
  { key: 'removed', label: 'Retiré (masqué pour les membres)', type: 'checkbox' },
  { key: 'people', label: 'Personnes présentes', type: 'multi', list: false, choice: people, join: { table: 'media_people', self: 'media_id', other: 'person_id' } },
] };

export const QUIZ: TableConfig = { table: 'quiz_questions', singular: 'une question', fields: [
  { key: 'prompt', label: 'Question', type: 'textarea', required: true },
  { key: 'options', label: 'Réponses possibles (une par ligne, 2 à 4)', type: 'lines', required: true },
  { key: 'answer_index', label: 'N° de la bonne réponse (1 = première ligne)', type: 'index1' },
  { key: 'media_id', label: 'Photo associée (facultatif)', type: 'select', list: false, choice: { table: 'media', value: 'id', label: 'title', filter: ['kind', 'photo'] } },
] };

export const VOTES: TableConfig = { table: 'vote_categories', singular: 'une catégorie', order: ['sort', true], defaults: { is_open: true }, fields: [
  { key: 'label', label: 'Nom de la catégorie', type: 'text', required: true },
  { key: 'scope', label: 'Où apparaît-elle ?', type: 'select', required: true, options: [['costume', 'Musée des déguisements'], ['award', 'Disco Awards']] },
  { key: 'target', label: 'On vote pour…', type: 'select', required: true, options: [['media', 'Une photo'], ['person', 'Une personne']], help: 'Disco Awards : « personne » pour Roi du dancefloor, Reine du disco… « photo » pour Meilleur déguisement.' },
  { key: 'is_open', label: 'Vote ouvert (décocher pour clôturer et dévoiler les résultats)', type: 'checkbox' },
  { key: 'sort', label: 'Ordre', type: 'number', list: false },
] };

export const PARTIES: TableConfig = { table: 'parties', singular: 'une fête', order: ['starts_at', false], fields: [
  { key: 'title', label: 'Nom', type: 'text', required: true }, { key: 'starts_at', label: 'Date et heure', type: 'datetime', required: true },
  { key: 'location', label: 'Lieu', type: 'text' }, { key: 'theme', label: 'Thème retenu (facultatif)', type: 'text' },
  { key: 'info', label: 'Informations pratiques', type: 'textarea', list: false },
] };
export const THEME_OPTIONS: TableConfig = { table: 'party_theme_options', singular: 'un thème proposé', fields: [
  { key: 'label', label: 'Thème', type: 'text', required: true }, { key: 'party_id', label: 'Fête', type: 'select', required: true, choice: { table: 'parties', value: 'id', label: 'title' } },
] };
export const PARTY_TRACKS: TableConfig = { table: 'party_tracks', singular: 'un morceau', canCreate: false, canEdit: false, fields: [
  { key: 'title', label: 'Titre', type: 'text' }, { key: 'url', label: 'Lien', type: 'url' }, { key: 'party_id', label: 'Fête', type: 'select', choice: { table: 'parties', value: 'id', label: 'title' } },
] };
export const PARTY_IDEAS: TableConfig = { table: 'party_ideas', singular: 'une idée', canCreate: false, canEdit: false, fields: [
  { key: 'body', label: 'Idée de déguisement', type: 'text' }, { key: 'party_id', label: 'Fête', type: 'select', choice: { table: 'parties', value: 'id', label: 'title' } },
] };
export const TRACKS: TableConfig = { table: 'tracks', singular: 'un titre', fields: [
  { key: 'title', label: 'Titre', type: 'text', required: true }, { key: 'artist', label: 'Artiste', type: 'text' },
  { key: 'decade', label: 'Décennie', type: 'select', options: DECADES, required: true },
  { key: 'url', label: 'Lien YouTube / Spotify / Deezer', type: 'url', required: true, embed: true, list: false },
  { key: 'event_id', label: 'Playlist de la soirée (facultatif)', type: 'select', choice: { table: 'events', value: 'id', label: 'title' } },
] };
