import React from "react";
/** Optional common state messages; placement is controlled by each design. */
export default function GuestStatus({ vm }) {
  const { session, query, notice, clearNotice, tab, go } = vm;
  return (
    <div className="guest-feedback" aria-live="polite">
      {notice && (
        <div className="notice" role="status">
          {notice}
          <button type="button" className="light" onClick={clearNotice}>
            Dismiss
          </button>
        </div>
      )}
      {vm.bill && (
        <div className="notice">
          This visit has an issued bill. Keep the receipt or start a new visit.
          <button
            type="button"
            className="light"
            onClick={async () => {
              const result = await query.refetch();
              if (result.isSuccess && result.data?.tableAvailable)
                vm.startNewVisit();
              else vm.notify("Table is not available yet. Ask staff.");
            }}
          >
            Start a new order
          </button>
        </div>
      )}
      {session.error && <p role="alert">{session.error}</p>}
      {session.recovering &&
        (session.recoveryError ? (
          <div>
            <p role="alert">
              Could not check your previous order. Retry before placing a new
              order.
            </p>
            <button onClick={session.retryRecovery}>
              Retry order recovery
            </button>
          </div>
        ) : (
          <p role="status">Checking your previous order…</p>
        ))}
      {query?.error && (
        <p role="alert">
          Menu could not refresh.{" "}
          <button className="light" onClick={() => query.refetch()}>
            Retry
          </button>
        </p>
      )}
      {session.pending && tab !== "payment" && (
        <button className="light full" onClick={() => go("payment")}>
          View submitted order
        </button>
      )}
    </div>
  );
}
