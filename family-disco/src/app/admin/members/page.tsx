import { Members } from '@/components/admin/Members';
import { getSession } from '@/lib/data';
export default async function P() { const { profile } = await getSession(); return <Members me={profile!.id} />; }
