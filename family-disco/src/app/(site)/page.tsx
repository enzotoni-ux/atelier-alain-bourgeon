import { Dancefloor } from '@/components/Dancefloor';
import { Intro } from '@/components/Intro';
import { getTexts } from '@/lib/data';

export default async function Home() {
  const t = await getTexts();
  return (
    <div className="page">
      <Intro title={t['intro.title']} tagline={t['intro.tagline']} cta={t['intro.cta']} />
      <Dancefloor subtitle={t['home.subtitle']} />
    </div>
  );
}
