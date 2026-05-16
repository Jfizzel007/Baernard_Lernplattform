import { Suspense } from "react";
import ConversationClient from "./ConversationClient";

export const dynamic = "force-dynamic";

export default function ConversationPage() {
  return (
    <Suspense fallback={null}>
      <ConversationClient />
    </Suspense>
  );
}
