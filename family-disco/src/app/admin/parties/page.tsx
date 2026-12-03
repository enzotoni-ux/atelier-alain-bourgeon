import { AdminTable } from '@/components/admin/AdminTable';
import { PARTIES, PARTY_IDEAS, PARTY_TRACKS, THEME_OPTIONS } from '@/components/admin/configs';
export default function P() { return <><AdminTable cfg={PARTIES} title="Prochaines fêtes" /><AdminTable cfg={THEME_OPTIONS} title="Thèmes proposés au vote" /><AdminTable cfg={PARTY_IDEAS} title="Suggestions de déguisements (modération)" /><AdminTable cfg={PARTY_TRACKS} title="Playlist collaborative (modération)" /></>; }
