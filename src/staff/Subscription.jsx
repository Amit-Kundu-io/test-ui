import React, { useState, useEffect } from "react";
import { expiry } from "./expiry";
export function Subscription({ data, compact=false }) {
  const [now, update] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => update(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);
  const { text, urgent } = expiry(data.subscriptionValidUntil, now);
  const plan = data.plan ? data.plan[0] + data.plan.slice(1).toLowerCase() : "Unassigned";
  const summary = <span style={{textTransform:"none", letterSpacing:"normal", fontWeight:urgent?750:500}}>
    <strong>{plan}</strong> · {text}</span>;
  if (compact) return <span style={{display:"block"}}>{summary}</span>;
  return <article className="subscription-summary"><div><h3>Restaurant subscription</h3>
    <p>{summary}</p>
    {data.subscriptionValidUntil && <small>Local expiry time · {new Date(data.subscriptionValidUntil).toLocaleString("en-IN")}</small>}
    {urgent && <p>Contact your platform administrator to renew.</p>}
  </div></article>;
}
