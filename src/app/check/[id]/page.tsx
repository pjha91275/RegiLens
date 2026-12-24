import { notFound } from "next/navigation";
import { RegiLensApp } from "@/components/RegiLensApp";
import { getCheckById } from "@/lib/history-store";
import { formatRelativeTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function SavedCheckPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const doc = await getCheckById(id);

  if (!doc) {
    notFound();
  }

  const banner = doc.resultsTruncated
    ? `Saved report from ${formatRelativeTime(doc.createdAt)} (showing first ${doc.results.length} of ${doc.summary.totalLines} lines stored in MongoDB Atlas).`
    : `Saved report from ${formatRelativeTime(doc.createdAt)} · Loaded from MongoDB Atlas.`;

  return (
    <RegiLensApp
      initialInput={doc.rawInputPreview}
      initialBatch={{
        id: doc.id,
        persisted: true,
        checkedAt: doc.createdAt,
        summary: doc.summary,
        results: doc.results,
      }}
      readOnlyBanner={banner}
    />
  );
}
