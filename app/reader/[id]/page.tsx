import { ReaderView } from "./ReaderView";

export const dynamic = "force-dynamic";

export default async function ReaderTextPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ReaderView id={id} />;
}
