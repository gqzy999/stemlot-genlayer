import "@fontsource-variable/playfair-display";
import "@fontsource-variable/dm-sans";
import "./market.css";
import { flower } from "./florals";
import {
  $,
  sample,
  read,
  me,
  connect,
  safe,
  send,
  setup,
  status,
  receipts,
  switchNetwork,
  disconnect,
  esc,
  short,
} from "./ledger";
const names = ["Roses", "Tulips", "Lilies"];
const dollars = (n) => "$" + (n / 100).toFixed(2);
const allowed = (mask) => names.filter((_, i) => mask[i] === "1").join(" or ");
const button = () =>
  !me.address
    ? "Connect Wallet"
    : me.network === 61999
      ? short(me.address)
      : "Switch network";
let lot = sample.record,
  online = false,
  quote = null,
  session = "",
  generation = 0,
  draft = "",
  count = 1,
  passport = false;
const mine = () => lot.orders.find((o) => o.buyer === me.address);
function modal(title, html) {
  $("body").innerHTML = `<h2>${title}</h2>${html}`;
  if (!$("sheet").open) $("sheet").showModal();
}
function display() {
  $("badge").textContent =
    lot.state === "COMPLETE"
      ? "Collected"
      : lot.state === "OPEN"
        ? "Taking orders"
        : "Pickup time";
  $("name").textContent = lot.name;
  $("strap").textContent =
    dollars(lot.cents) +
    " per bunch  ·  " +
    lot.seats +
    " buyers  ·  " +
    (lot.left ? "Opening stock below" : "One variety per order");
  $("flowers").innerHTML = lot.stock
    .map(
      (n, i) =>
        `<section class=bloom>${flower(i)}<b>${names[i]}</b><small>${n} bunches${lot.left ? " · " + lot.left[i] + " left" : ""}</small></section>`,
    )
    .join("");
  refresh();
}
async function restore() {
  const token = session;
  if (
    !online ||
    !me.address ||
    me.address === lot.owner ||
    lot.state !== "OPEN" ||
    mine()
  )
    return;
  const value = await read("quotation", lot.key, me.address);
  if (session !== token) return;
  if (value) {
    quote = value;
    count = value.qty;
    draft = value.note;
    refresh();
  }
}
function refresh() {
  const token = lot.key + "|" + me.address;
  if (token !== session) {
    session = token;
    quote = null;
    draft = "";
    count = 1;
    if (!me.busy) safe(restore)();
  }
  const host = lot.owner === me.address;
  $("wallet").innerHTML =
    `<span>${host ? "Grower" : mine() ? "Buyer" : "Market pass"}</span><i>${button()} ›</i>`;
  $("identity").hidden = !passport || !me.address;
  $("identity").innerHTML =
    `${esc(me.mode)} · ${me.address}<br>${me.network === 61999 ? "Stable Studionet 61999 · " + me.balance + " GEN" : "Network " + me.network + " <button id=network>Switch</button>"}<button id=off>Disconnect</button>`;
  $("off").onclick = () => {
    passport = false;
    disconnect();
  };
  if ($("network")) $("network").onclick = safe(switchNetwork);
  if ($("publish")) {
    $("publish").textContent =
      me.address && me.network === 61999
        ? "List with " + short(me.address)
        : button();
    $("publish").disabled = me.busy;
  }
  const paper = $("paper"),
    order = mine(),
    open = lot.state === "OPEN";
  let html = `<div class=label>Batch ${lot.key.split("/")[1]} · ${lot.orders.length}/${lot.seats} orders</div>`;
  const disabled = me.busy || !online ? "disabled" : "";
  if (open && !host && !order) {
    html += quote
      ? `<h2>Check your order</h2><div class=line>Approved options<b>${allowed(quote.mask)}</b></div><p>“${esc(quote.note)}”</p><div class=line>${count} bunches <b>${dollars(count * lot.cents)}</b></div><p class=fine>Confirm only if the interpretation is correct. The order cannot be changed once signed.</p><button class=go id=confirm ${disabled}>Confirm order</button><button id=revise class=neutral>Change note</button>`
      : `<h2>Order slip</h2><label>Number of bunches<input id=qty type=number min=1 max="${Math.max(...lot.stock)}" value="${count}"></label><label>Acceptable substitutes · English<textarea id=note maxlength=180 placeholder="Roses or tulips are both fine. No lilies.">${esc(draft)}</textarea></label><div class=line>Due at pickup<b id=due>${dollars(count * lot.cents)}</b></div><p class=fine id=warning></p><button class=go id=quote ${disabled}>${me.address && me.network === 61999 ? "Interpret my note" : button()}</button><button id=recover class=neutral>Retrieve existing quote</button>`;
  } else {
    html += `<h2>${open ? "Order book" : lot.state === "COMPLETE" ? "Batch complete" : "Pickup list"}</h2>`;
    if (open)
      html +=
        "<p>" +
        (host ? "Share the stall with buyers. " : "Order confirmed. ") +
        "The batch clears automatically after " +
        (lot.seats - lot.orders.length) +
        " more confirmed order(s).</p>";
    html += lot.orders
      .map(
        (o, i) =>
          `<div class=order><i style="background:${["#ef685e", "#eead16", "#c0cd89"][o.choice] || "#aaaea0"}"></i><div><small>${short(o.buyer)} ${o.buyer === me.address ? " · YOU" : ""}</small><b>${o.qty} × ${open ? allowed(o.mask) : names[o.choice] || "Unfilled"}</b><small>${o.status || "Confirmed"}</small></div><strong>${open ? "—" : dollars(o.cost)}</strong></div>`,
      )
      .join("");
    if (!open) {
      const sum = lot.orders.reduce((n, o) => n + o.cost, 0);
      html += `<div class=line>Allocated value <span class=price>${dollars(sum)}</span></div><p class=fine>${lot.orders.filter((o) => o.choice !== 3).length} complete orders. Payment and physical handover take place at the stall.</p>`;
      if (order?.status === "RESERVED")
        html += `<button class=go id=collect ${disabled}>I received my flowers</button>`;
      html += "<button id=print class=neutral>Download packing list ↓</button>";
    }
  }
  paper.innerHTML = html;
  if ($("qty")) {
    $("qty").oninput = (e) => {
      count = Number(e.target.value);
      $("due").textContent = dollars(count * lot.cents);
    };
    $("note").oninput = (e) => (draft = e.target.value);
    $("recover").onclick = safe(async () => {
      if (!me.address) return connect();
      await restore();
      if (!quote) status("No active quotation for this account.");
    });
    $("quote").onclick = safe(async () => {
      if (!me.address) return connect();
      if (
        !Number.isInteger(count) ||
        count < 1 ||
        count > Math.max(...lot.stock) ||
        !/^[ -~]{4,180}$/.test(draft.trim())
      )
        return ($("warning").textContent =
          "Choose an available whole quantity and describe acceptable varieties in plain English.");
      await send(
        "Interpret " + count + " bunches · " + draft,
        "quote",
        [lot.key, count, draft.trim()],
        lot.key,
      );
    });
  }
  if ($("confirm")) {
    $("confirm").onclick = safe(() =>
      send(
        "Commit " + quote.qty + " bunches · " + allowed(quote.mask),
        "confirm",
        [lot.key, quote.qty, quote.mask, quote.note],
        lot.key,
      ),
    );
    $("revise").onclick = () => {
      quote = null;
      refresh();
    };
  }
  if ($("collect"))
    $("collect").onclick = safe(() =>
      send(
        "Acknowledge physical collection of " + order.qty + " bunches",
        "collect",
        [lot.key],
        lot.key,
      ),
    );
  if ($("print"))
    $("print").onclick = () => {
      const rows = lot.orders.map((o) =>
        [
          o.buyer,
          names[o.choice] || "Unfilled",
          o.choice === 3 ? 0 : o.qty,
          (o.cost / 100).toFixed(2),
          o.status,
        ].join(","),
      );
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([["Buyer,Variety,Bunches,USD,Status", ...rows].join("\r\n")], {
          type: "text/csv",
        }),
      );
      a.download = "stemlot-packing.csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
}
async function load(key = location.hash.slice(1) || lot.key) {
  const seq = ++generation;
  online = false;
  $("sync").textContent = "Reading batch…";
  refresh();
  try {
    const r = await read("inspect_record", key);
    if (seq !== generation) throw Error("Recheck this batch.");
    lot = r;
    online = true;
    quote = null;
    history.replaceState(null, "", "#" + key);
    $("sync").textContent = "● latest-final";
    display();
    await restore();
  } catch (e) {
    if (seq === generation) {
      online = false;
      $("sync").textContent = "Read unavailable";
      refresh();
    }
    throw e;
  }
}
$("wallet").onclick = safe(() => {
  if (!me.address) return connect();
  passport = !passport;
  refresh();
});
$("open").onclick = () => {
  modal(
    "List a harvest",
    `<form id=listing><label>Stall name<input required id=stall maxlength=40 placeholder="Friday market"></label><div class=fields>${names.map((n, i) => `<label>${n}<input type=number id=s${i} min=0 max=99 value=4 required></label>`).join("")}</div><label>USD per bunch<input id=price type=number min=0.01 max=500 step=0.01 value=8.75 required></label><label>Orders to clear<select id=limit><option>2</option><option>3</option><option>4</option></select></label><p>Price and stock are fixed until the batch fills. Allow one order per buyer. You cannot buy from your own stall.</p><button id=publish class=go></button></form>`,
  );
  $("listing").onsubmit = safe(async (e) => {
    e.preventDefault();
    if (!me.address) return connect();
    if (me.network !== 61999) return switchNetwork();
    const n = crypto.getRandomValues(new Uint32Array(1))[0],
      name = $("stall").value.trim(),
      stock = [0, 1, 2].map((i) => Number($("s" + i).value));
    if (!name || !stock.some(Boolean))
      return status("A name and some stock are required.");
    const args = [
      n,
      name,
      ...stock,
      Math.round(Number($("price").value) * 100),
      Number($("limit").value),
    ];
    $("sheet").close();
    await send(
      "Open a stall · " + name,
      "list_lot",
      args,
      me.address + "/" + n,
    );
  });
  refresh();
};
$("history").onclick = () =>
  modal(
    "Trade record",
    `Grower<p>${lot.owner}</p>${lot.orders.map((o, i) => `<div class=line>Order ${i + 1} · ${o.buyer}</div><p>“${esc(o.note)}”</p><b>${allowed(o.mask)} · ${o.qty} bunches</b><p>${o.status ? o.status + " · " + (names[o.choice] || "no stock") : "Awaiting the batch"}</p>`).join("")}<p>${receipts(lot.key)}</p>Contract · ${sample.address}`,
  );
$("rules").onclick = () =>
  modal(
    "How it clears",
    "Every validator interprets your note independently. Confirm only the varieties you accept. Each order gets one whole variety or nothing. Once all seats fill, the contract tries every feasible allocation. It maximizes complete orders, then bunches sold. Ties favour earlier confirmations and finally roses, tulips and lilies in that order. Each buyer confirms receipt at pickup. No payment moves here.",
  );
$("copy").onclick = safe(async () => {
  await navigator.clipboard.writeText(
    location.href.split("#")[0] + "#" + lot.key,
  );
  status("Stall link copied.");
});
async function stalls(skip = 0) {
  modal("Market directory", "<section id=cards>Checking the market…</section>");
  const el = $("cards");
  try {
    const rows = await read("recent", skip);
    el.innerHTML =
      rows
        .map(
          (l) =>
            `<button>${esc(l.name)} · ${l.state}<br>${short(l.owner)} · ${dollars(l.cents)} / bunch</button>`,
        )
        .join("") || "No listings.";
    Array.from(el.children).forEach(
      (b, i) =>
        (b.onclick = safe(() => {
          $("sheet").close();
          return load(rows[i].key);
        })),
    );
    for (const [text, n] of [
      ["Next", skip + 8],
      ["Previous", skip - 8],
    ])
      if (n >= 0 && (n < skip || rows.length === 8)) {
        const b = document.createElement("button");
        b.textContent = text;
        b.onclick = () => stalls(n);
        el.append(b);
      }
  } catch {
    el.textContent = "Directory unavailable. Reopen to retry.";
  }
}
$("markets").onclick = () => stalls();
setup(refresh, load);
display();
safe(load)();
window.onhashchange = () => safe(load)();
