import { AdminTable } from '@/components/admin/AdminTable';
import { VOTES } from '@/components/admin/configs';
export default function P() { return <><AdminTable cfg={VOTES} title="Catégories de vote" /><p className="muted">Décochez « Vote ouvert » pour clôturer une catégorie : les résultats sont alors dévoilés dans la cérémonie des Disco Awards.</p></>; }
