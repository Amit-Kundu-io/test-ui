/** Build first, then node scripts/create-design-preview.mjs [destination]. */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createServer } from "vite";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { DESIGNS } from "../src/guest/designs/registry.js";
const noop = () => {};
const sample = [
  [
    "1",
    "Tandoori paneer",
    "Charred cottage cheese, peppers and mint chutney.",
    "Small plates",
    245,
    "VEG",
  ],
  [
    "2",
    "Crispy lotus stem",
    "Chilli, sesame and a tangy house glaze.",
    "Small plates",
    195,
    "VEG",
  ],
  [
    "3",
    "Butter chicken",
    "Smoky chicken in a silky tomato and butter sauce.",
    "Mains",
    345,
    "NON_VEG",
  ],
  [
    "4",
    "Mushroom biryani",
    "Fragrant basmati, mushrooms and caramelised onion.",
    "Mains",
    295,
    "VEG",
  ],
  [
    "5",
    "Masala chai",
    "Slow-brewed tea with ginger and cardamom.",
    "Drinks",
    85,
    "VEG",
  ],
  [
    "6",
    "Rose lime cooler",
    "Fresh lime, rose and chilled soda.",
    "Drinks",
    135,
    "VEG",
  ],
];
const menu = {
  restaurantId: "sample",
  tableName: "Table 2",
  currency: "INR",
  loyaltyEnabled: true,
  loyaltySpendPerPoint: 100,
  requireOrderCode: false,
  showFoodStatus: true,
  categories: ["Small plates", "Mains", "Drinks"].map((name) => ({
    id: name,
    name,
  })),
  items: sample.map(([id, name, description, categoryId, price, diet]) => ({
    id,
    name,
    description,
    categoryId,
    price,
    diet,
    available: true,
  })),
};
const quote = {
  items: [
    { name: sample[0][1], quantity: 1, unitPrice: 245 },
    { name: sample[2][1], quantity: 1, unitPrice: 345 },
  ],
  subtotal: 590,
};
const order = { ...quote, id: "order-a", status: "SERVED" };
const session = {
  pending: false,
  active: true,
  busy: false,
  feed: {
    live: true,
    data: {
      orders: [order],
      summary: { estimatedTotal: 619.5, currency: "INR" },
      requests: [],
      bill: null,
    },
  },
  send: noop,
  save: noop,
  claim: noop,
};
const bill = {
  billNumber: "B-2026-002",
  currency: "INR",
  items: quote.items.map((x) => ({ ...x, amount: x.unitPrice * x.quantity })),
  subtotal: 590,
  tax: 29.5,
  total: 619.5,
  balanceDue: 0,
  paid: true,
  loyaltyEarned: 6,
};
const vm = {
  tab: "home",
  cart: { 4: 1, 5: 2 },
  count: 3,
  total: 465,
  session,
  go: noop,
  adjust: noop,
  submit: noop,
  notify: noop,
  clearNotice: noop,
  callWaiter: noop,
  callWater: noop,
  canRequestWater: true,
  query: {},
  requests: [],
};
const assets = await readdir("dist/assets");
const cssFor = async (prefix) =>
  (
    await Promise.all(
      assets
        .filter((f) => f.startsWith(prefix + "-") && f.endsWith(".css"))
        .map((f) => readFile("dist/assets/" + f, "utf8")),
    )
  ).join("\n");
const commonCss = (await cssFor("index")) + (await cssFor("base"));
const names = {
  CUSTOM_CAFE: "Morning Brew Café",
  CUSTOM_ROYAL: "The Saffron Palace",
  CUSTOM_STREET: "Spice Street",
};
const vite = await createServer({
  server: { middlewareMode: true, ws: false, hmr: false },
  appType: "custom",
  logLevel: "error",
});
const screens = {},
  styles = {};
try {
  for (const design of DESIGNS.filter((d) => Object.hasOwn(names, d.id))) {
    const folder = {
      CUSTOM_CAFE: "cafe",
      CUSTOM_ROYAL: "royal",
      CUSTOM_STREET: "street",
    }[design.id];
    const { default: Design } = await vite.ssrLoadModule(
      "/src/guest/designs/" + folder + "/index.jsx",
    );
    const render = (tab, visit = session, extra = {}) =>
      renderToStaticMarkup(
        React.createElement(Design, {
          vm: {
            ...vm,
            menu: {
              ...menu,
              restaurantName: names[design.id],
              themeStyle: design.id,
            },
            tab,
            session: visit,
            ...extra,
          },
        }),
      );
    screens[design.id] = {
      home: render("home"),
      cart: render("cart"),
      payment: render("payment"),
      pending: render(
        "payment",
        {
          ...session,
          active: false,
          pending: true,
          visit: { state: "PENDING", quote },
          pendingQuery: {},
        },
        { canRequestWater: false, cart: {}, count: 0, total: 0, blocked: true },
      ),
      receipt: render(
        "payment",
        { ...session, feed: { data: { bill } } },
        { canRequestWater: false, cart: {}, count: 0, total: 0 },
      ),
    };
    styles[design.id] = commonCss + (await cssFor(folder));
  }
} finally {
  await vite.close();
}
const data = JSON.stringify({ screens, styles }).replaceAll("<", "\\u003c");
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Restova custom applications</title><style>
*{box-sizing:border-box}body{font:15px system-ui,sans-serif;background:#e9eeeb;color:#173329;margin:0}header{padding:18px 24px;background:#fff;border-bottom:1px solid #d2ddda;display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between}h1{margin:0;font-size:22px}p{margin:5px 0;color:#54635b;font-size:13px}label{display:flex;flex-direction:column;gap:5px;font-size:12px;font-weight:600}select,button{background:#fff;color:#21392e;border:1px solid #b7c8be;border-radius:8px;padding:9px 12px;font:inherit}button[aria-pressed=true]{background:#155b49;color:#fff;border-color:#155b49}.controls{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}.frame-wrap{padding:20px;display:flex;justify-content:center}iframe{border:1px solid #bccdc4;border-radius:18px;width:100%;height:calc(100vh - 155px);min-height:520px;background:white;box-shadow:0 12px 35px #203e2b18}iframe.mobile{max-width:390px}button:focus-visible,select:focus-visible{outline:3px solid #ad883f;outline-offset:2px}@media(max-width:600px){header{padding:12px}.frame-wrap{padding:8px}iframe{height:72vh;min-height:420px;border-radius:10px}}
</style></head><body><header><div><h1>Restova — independent restaurant apps</h1><p>Offline sample data. Choose a design and screen. Ordering controls in this preview do not send real requests.</p></div><div class="controls"><label>Restaurant design<select id="design">${DESIGNS.filter(
  (d) => Object.hasOwn(names, d.id),
)
  .map((d) => `<option value="${d.id}">${d.label}</option>`)
  .join(
    "",
  )}</select></label><label>Screen<select id="screen"><option value="home">Menu</option><option value="cart">Cart</option><option value="payment">Payment</option><option value="pending">Pending order</option><option value="receipt">Receipt</option></select></label><button id="mobile" aria-pressed="true">Mobile</button><button id="desktop" aria-pressed="false">Desktop</button></div></header><main class="frame-wrap"><iframe title="Selected restaurant preview" id="frame" class="mobile" sandbox></iframe></main><script id="preview-data" type="application/json">${data}</script><script>
const d=JSON.parse(document.getElementById("preview-data").textContent),design=document.getElementById("design"),screen=document.getElementById("screen"),frame=document.getElementById("frame"),mobile=document.getElementById("mobile"),desktop=document.getElementById("desktop");
function draw(){frame.srcdoc='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>'+d.styles[design.value]+'</style></head><body>'+d.screens[design.value][screen.value]+'</body></html>'}design.onchange=screen.onchange=draw;function size(isMobile){frame.classList.toggle("mobile",isMobile);mobile.setAttribute("aria-pressed",isMobile);desktop.setAttribute("aria-pressed",!isMobile)}mobile.onclick=()=>size(true);desktop.onclick=()=>size(false);draw();</script></body></html>`;
await writeFile(
  resolve(process.argv[2] || "../Restova-Custom-Design-Preview.html"),
  html,
);
console.log(
  "Generated 15 snapshots from the actual independent React designs.",
);
