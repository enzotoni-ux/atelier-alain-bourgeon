import { AdminTable } from '@/components/admin/AdminTable';
import { TRACKS } from '@/components/admin/configs';
export default function P() { return <><AdminTable cfg={TRACKS} title="Titres du jukebox" /><p className="muted">N’ajoutez que des contenus musicaux autorisés : liens officiels YouTube, Spotify ou Deezer. Aucun fichier audio n’est hébergé ici.</p></>; }
