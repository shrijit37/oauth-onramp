import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { guideBySlug, guides } from "@/data/guides";
import { GuideView } from "@/components/guide-view";

export function generateStaticParams() {
  return guides.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const guide = guideBySlug.get(slug);
  if (!guide) return { title: "Guide not found" };
  return {
    title: `${guide.app.name} OAuth setup`,
    description: guide.summary.text,
  };
}

export default async function GuidePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const guide = guideBySlug.get(slug);
  if (!guide) notFound();
  return (
    <div className="pb-10">
      <GuideView guide={guide} />
    </div>
  );
}
