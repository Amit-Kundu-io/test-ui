import React from "react";
import { useQuery } from "@tanstack/react-query";
import { ReceiptView } from "./Receipt";
export default function BillPage({
  sessionId,
  tenant,
  call,
  onHistory,
  onTables,
}) {
  const q = useQuery({
    queryKey: ["bill-view", tenant, sessionId],
    queryFn: () =>
      call("/staff/sessions/" + encodeURIComponent(sessionId) + "/bill"),
    staleTime: 60000,
    retry: false,
  });
  return (
    <section>
      <div className="row">
        <button className="light" onClick={onHistory}>
          Bill history
        </button>
        <button className="light" onClick={onTables}>
          Tables
        </button>
      </div>
      {q.isPending ? (
        <p>Loading bill…</p>
      ) : q.isError ? (
        <p role="alert">
          {q.error.message} <button onClick={() => q.refetch()}>Retry</button>
        </p>
      ) : (
        <ReceiptView tenant={tenant} call={call} bill={q.data} />
      )}
    </section>
  );
}
