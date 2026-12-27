const el = (id) => document.getElementById(id);
const money = (n) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
let catalog,
  cart = new Map(),
  pending,
  busy = false;
const storage = () =>
  "adi-pos-order:" + catalog.cashierId + ":" + catalog.branchId;
const notice = (message) => {
  el("notice").textContent = message;
};
function view(id) {
  for (const name of ["login", "counter", "receipt"])
    el(name).hidden = name !== id;
  el("logout").hidden = id === "login";
}
async function api(path, data) {
  const res = await fetch(
    "/api/pos/v1/" + path,
    data === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        },
  );
  const result = await res.json();
  if (!res.ok) {
    if (res.status === 401) {
      view("login");
      el("branch").textContent = "";
    }
    throw Object.assign(new Error(result.error || "Permintaan ditolak."), {
      status: res.status,
    });
  }
  return result;
}
function button(text, click) {
  const node = document.createElement("button");
  node.textContent = text;
  node.onclick = click;
  return node;
}
function row(text, action) {
  const node = document.createElement("div");
  node.className = "row";
  const label = document.createElement("span");
  label.textContent = text;
  node.append(label, action);
  return node;
}
function render() {
  const productRows = catalog.products.map((p) => {
    const limit = Math.min(999, p.stock ?? 999);
    const count = cart.get(p.id)?.qty || 0;
    const add = button("Tambah " + p.name, () => {
      if (pending || busy) return;
      if (count >= limit) return;
      cart.set(p.id, {
        productId: p.id,
        name: p.name,
        price: p.price,
        qty: count + 1,
      });
      render();
    });
    add.disabled = Boolean(pending || busy || count >= limit);
    const stock = p.stock == null ? "" : " · Stok " + p.stock;
    return row(p.name + " · " + money(p.price) + stock, add);
  });
  el("products").replaceChildren(
    ...(productRows.length ? productRows : ["Katalog cabang masih kosong."]),
  );
  const items = [...cart.values()];
  el("cart").replaceChildren(
    ...items.map((i) => {
      const remove = button("Kurangi", () => {
        if (--i.qty === 0) cart.delete(i.productId);
        render();
      });
      remove.disabled = Boolean(pending || busy);
      return row(
        i.name + " × " + i.qty + " · " + money(i.qty * i.price),
        remove,
      );
    }),
  );
  el("total").textContent = money(
    items.reduce((sum, i) => sum + i.qty * i.price, 0),
  );
  el("pay").textContent = pending ? "Periksa pembayaran" : "Terima tunai";
  el("pay").disabled = !items.length || busy;
  el("refresh").disabled = Boolean(pending || busy);
  el("logout").disabled = busy;
}
function showReceipt(sale) {
  const lines = [
    sale.branch,
    sale.cashier,
    "POS-" + sale.id,
    new Date(sale.paid_at).toLocaleString("id-ID"),
    ...sale.items.map(
      (i) => i.name + " × " + i.qty + " · " + money(i.qty * i.price),
    ),
    "Total dibayar " + money(sale.total),
  ];
  el("slip").replaceChildren(
    ...lines.map((text) => {
      const p = document.createElement("p");
      p.textContent = text;
      return p;
    }),
  );
  notice("");
  view("receipt");
}
async function load() {
  const updated = await api("catalog");
  catalog = updated;
  el("branch").textContent = catalog.branch;
  pending = JSON.parse(sessionStorage.getItem(storage()) || "null");
  cart = new Map((pending?.items || []).map((i) => [i.productId, i]));
  el("recent").replaceChildren(
    ...(catalog.recent.length
      ? catalog.recent.map((s) =>
          row(
            new Date(s.paid_at).toLocaleString("id-ID") +
              " · " +
              money(s.total),
            button("Buka nota", async () => {
              try {
                showReceipt(await api("sales?id=" + encodeURIComponent(s.id)));
              } catch (error) {
                notice(error.message);
              }
            }),
          ),
        )
      : ["Belum ada nota."]),
  );
  view("counter");
  render();
  if (pending)
    notice("Ada pembayaran yang perlu diperiksa. Gunakan Periksa pembayaran.");
}
el("login").onsubmit = async (event) => {
  event.preventDefault();
  const form = event.target;
  try {
    await api("login", Object.fromEntries(new FormData(form)));
    form.reset();
    notice("");
    await load();
  } catch (error) {
    notice(error.message);
  }
};
el("pay").onclick = async () => {
  if (busy) return;
  busy = true;
  try {
    pending ??= { id: crypto.randomUUID(), items: [...cart.values()] };
    sessionStorage.setItem(storage(), JSON.stringify(pending));
    render();
    const sale = await api("sales", {
      id: pending.id,
      items: pending.items.map(({ productId, qty, price }) => ({
        productId,
        qty,
        price,
      })),
    });
    showReceipt(sale);
    sessionStorage.removeItem(storage());
    pending = null;
    cart.clear();
  } catch (error) {
    if ([400, 409].includes(error.status)) {
      sessionStorage.removeItem(storage());
      pending = null;
    }
    notice(error.message);
  } finally {
    busy = false;
    render();
  }
};
el("refresh").onclick = el("next").onclick = () => {
  notice("");
  load().catch((e) => notice(e.message));
};
el("print").onclick = () => window.print();
el("logout").onclick = async () => {
  try {
    await api("logout", {});
    view("login");
    el("branch").textContent = "";
    notice("");
  } catch (e) {
    notice(e.message);
  }
};
load().catch((e) => {
  view("login");
  if (e.status !== 401) notice(e.message);
});
