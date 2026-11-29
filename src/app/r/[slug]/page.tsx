import PublicRifaPage from '@/app/page';

interface Props {
  params: {
    slug: string;
  };
}

export default function RifaBySlugPage({ params }: Props) {
  return <PublicRifaPage params={params} />;
}
