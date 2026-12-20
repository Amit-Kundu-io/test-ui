import React from "react";
import ThemeShell from "../../themes/ThemeShell";
import ThemeMenu from "../../themes/ThemeMenu";
import { guestTheme } from "../../themes/theme";
import Cart from "../../Cart";
import Payment from "../../Payment";
import GuestStatus from "../shared/GuestStatus";
export default function LegacyDesign({ vm }) {
  const {
    menu,
    tab,
    go,
    cart,
    adjust,
    count,
    total,
    session,
    bill,
    requests,
    notify,
    blocked,
    disabled,
    submit,
  } = vm;
  return (
    <ThemeShell
      theme={guestTheme(menu)}
      {...{ menu, tab, go, count, total, session, bill, requests, notify }}
    >
      <GuestStatus vm={vm} />
      {tab === "home" && <ThemeMenu {...{ menu, cart, adjust, disabled }} />}
      {tab === "cart" && (
        <Cart
          {...{ menu, cart, adjust, blocked, submit }}
          busy={session.busy}
          onMenu={() => go("home")}
        />
      )}
      {tab === "payment" && (
        <Payment {...{ menu, session }} onMenu={() => go("home")} />
      )}
    </ThemeShell>
  );
}
