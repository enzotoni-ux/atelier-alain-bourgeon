import { Photobooth, type Creation } from '@/components/Photobooth';
import { PageHead } from '@/components/ui';
import { getMedia, getSession, getTexts } from '@/lib/data';

export default async function PhotoboothPage() {
  const [{ profile }, t, media] = await Promise.all([getSession(), getTexts(), getMedia({ sources: ['photobooth'], limit: 60 })]);
  const creations: Creation[] = media.map((m) => ({ id: m.id, url: m.thumbUrl, title: m.title, mine: m.created_by === profile!.id, shared: m.shared }));
  return (
    <div className="page">
      <PageHead kicker="Photomaton" title="Le photobooth disco" intro={t['photobooth.intro']} />
      <Photobooth uid={profile!.id} canSave={!!profile?.can_upload || profile?.role === 'admin'} creations={creations} />
    </div>
  );
}
