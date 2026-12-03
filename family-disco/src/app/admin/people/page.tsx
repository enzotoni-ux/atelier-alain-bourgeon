import { AdminTable } from '@/components/admin/AdminTable';
import { PEOPLE } from '@/components/admin/configs';
export default function P() { return <AdminTable cfg={PEOPLE} title="Membres du casting" />; }
