// Frontend labels mirror the backend transition policy. Authorization remains server-side.
export function nextOrderAction(status, role, detailed = true) {
  const floor = role === "RESTAURANT_ADMIN" || role === "WAITER";
  const kitchen = role === "RESTAURANT_ADMIN" || role === "KITCHEN";
  if (status === "PENDING" && floor)
    return { target: "PLACED", label: "Approve order" };
  if (!detailed) {
    // Only for legacy in-progress orders restored from before the setting changed.
    if (floor && ["PLACED", "PREPARING", "READY"].includes(status))
      return { target: "SERVED", label: "Complete order" };
    return null;
  }
  if (status === "PLACED" && kitchen)
    return { target: "PREPARING", label: "Start cooking" };
  if (status === "PREPARING" && role === "KITCHEN")
    return { target: "READY", label: "Mark ready" };
  if ((status === "PREPARING" || status === "READY") && floor)
    return { target: "SERVED", label: "Serve" };
  return null;
}

export function statusText(status, detailed = true) {
  if (!detailed && status === "SERVED") return "Completed";
  if (!detailed && ["PLACED", "PREPARING", "READY"].includes(status))
    return "Open";
  return (
    {
      PENDING: "Awaiting approval",
      PLACED: "Approved",
      PREPARING: "Cooking",
      READY: "Ready to serve",
      SERVED: "Served",
      CANCELLED: "Cancelled",
    }[status] || status
  );
}
