import BrandSplash from "./components/BrandSplash";
import React, { lazy, Suspense } from "react";
import { useGuestController } from "./guest/core/useGuestController";
import { saveBrand } from "./components/brandStore";
import { resolveDesign } from "./guest/designs/registry";

// Module-level cache keeps component identity stable while cart/session state changes.
const components = new Map();
function designComponent(id) {
  const design = resolveDesign(id);
  if (!components.has(design.id)) components.set(design.id, lazy(design.load));
  return components.get(design.id);
}
class DesignBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed)
      return (
        <main role="alert">
          <h2>Could not open this design</h2>
          <p>Your saved order and cart have not been cleared.</p>
          <button onClick={() => window.location.reload()}>Reload menu</button>
        </main>
      );
    return this.props.children;
  }
}
export default function Guest({ qr }) {
  const vm = useGuestController(qr);
  const { logoUrl, restaurantName } = vm.menu || {};
  const loaded = Boolean(vm.menu);
  React.useEffect(() => {
    if (loaded) {
      document.title = restaurantName?.trim() || "Beloxresto";
      saveBrand(qr, { logoUrl, restaurantName });
    }
  }, [qr, loaded, logoUrl, restaurantName]);
  if (!vm.menu && !vm.query.error) return <BrandSplash qr={qr} />;
  if (!vm.menu)
    return (
      <main>
        <h2>Menu unavailable</h2>
        <p role="alert">{vm.query.error.message}</p>
        <button onClick={() => vm.query.refetch()}>Try again</button>
      </main>
    );
  const Design = designComponent(vm.menu.themeStyle);
  return (
    <DesignBoundary key={vm.menu.restaurantId + ":" + vm.menu.themeStyle}>
      <Suspense fallback={<BrandSplash qr={qr} menu={vm.menu} />}>
        <Design vm={vm} />
      </Suspense>
    </DesignBoundary>
  );
}
