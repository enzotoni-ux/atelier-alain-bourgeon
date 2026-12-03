export type Profile = { id: string; email: string | null; display_name: string | null; role: 'admin' | 'member'; can_upload: boolean };
export type Person = { id: string; first_name: string; nickname: string | null; signature_costume: string | null; anecdote: string | null; portrait_media_id: string | null; sort: number };
export type Event = { id: string; title: string; event_date: string; theme: string | null; description: string | null; location: string | null; cover_media_id: string | null; playlist_url: string | null };
export type Media = {
  id: string; kind: 'photo' | 'video'; source: 'album' | 'photobooth' | 'memory'; event_id: string | null;
  path: string; display_path: string | null; thumb_path: string | null; title: string | null; caption: string | null;
  costume_label: string | null; dossier_category: string | null; consent_confirmed: boolean; shared: boolean; removed: boolean;
  created_by: string | null; created_at: string;
  // ajoutés côté serveur
  url?: string; displayUrl?: string; thumbUrl?: string; people?: string[];
};
export type VoteCategory = { id: string; scope: 'costume' | 'award'; target: 'media' | 'person'; label: string; is_open: boolean; sort: number };
export type Party = { id: string; title: string; starts_at: string; location: string | null; theme: string | null; info: string | null };
export type Track = { id: string; title: string; artist: string | null; decade: '70s' | '80s' | '90s' | 'autre'; url: string; event_id: string | null };
export type Memory = { id: string; author_id: string | null; kind: 'souvenir' | 'anecdote' | 'message'; body: string; media_id: string | null; created_at: string };
export type QuizQuestion = { id: string; prompt: string; media_id: string | null; options: string[]; answer_index: number };

export const DOSSIER_CATEGORIES: Record<string, string> = {
  'fous-rires': 'Les plus gros fous rires',
  choregraphies: 'Les chorégraphies improbables',
  poses: 'Les poses légendaires',
  'deguisements-inattendus': 'Les déguisements inattendus',
  'moments-cultes': 'Les moments cultes',
};
