import { FULFILLMENT_STAGES, ORDER_STATUS } from "./constants.js";
import { TX_LABELS } from "./bank.js";
import { STAGE_LABELS } from "./admin.js";

const q = (selector) => document.querySelector(selector);

export const elements = {
  productList: q("#catalog"),
  totalLabel: q("#counter"),
  filterMessage: q("#filter-message"),
  categoryButtons: q("#category-buttons"),
  btnCheapFirst: q("#btn-asc"),
  btnExpensiveFirst: q("#btn-desc"),
  searchInput: q("#search-input"),
  minInput: q("#min-price"),
  maxInput: q("#max-price"),
  btnApply: q("#btn-apply"),
  btnReset: q("#btn-reset"),
  detailsIdInput: q("#details-id"),
  btnDetails: q("#btn-details"),
  detailsInfo: q("#details-info"),
  btnAdd: q("#btn-add"),
  detailsMessage: q("#details-message"),
  cartList: q("#cart-list"),
  cartSummary: q("#cart-summary"),
  cartIdInput: q("#cart-id"),
  btnMinus: q("#btn-minus"),
  btnPlus: q("#btn-plus"),
  btnRemove: q("#btn-remove"),
  btnClear: q("#btn-clear"),
  cartMessage: q("#cart-message"),
  btnCheckout: q("#btn-checkout"),
  btnGoLogin: q("#btn-go-login"),
  checkoutMessage: q("#checkout-message"),
  checkoutForm: q("#checkout-form"),
  checkoutItems: q("#checkout-items"),
  checkoutTotal: q("#checkout-total"),
  recipientInput: q("#recipient-name"),
  addressInput: q("#delivery-address"),
  btnBack: q("#btn-back"),
  navUserStatus: q("#nav-user-status"),
  navCatalog: q("#nav-catalog"),
  navCart: q("#nav-cart"),
  navAccount: q("#nav-account"),
  navBank: q("#nav-bank"),
  navHistory: q("#nav-history"),
  guestBox: q("#guest-box"),
  userBox: q("#user-box"),
  registerForm: q("#register-form"),
  regNameInput: q("#reg-name"),
  regEmailInput: q("#reg-email"),
  registerMessage: q("#register-message"),
  loginForm: q("#login-form"),
  loginEmailInput: q("#login-email"),
  loginMessage: q("#login-message"),
  googleBtnContainer: q("#google-btn-container"),
  googleMessage: q("#google-message"),
  userInfo: q("#user-info"),
  userOrdersCount: q("#user-orders-count"),
  btnLogout: q("#btn-logout"),
  btnAdminToggle: q("#btn-admin-toggle"),
  adminModeMessage: q("#admin-mode-message"),
  storageMessage: q("#storage-message"),
  bankGuestNote: q("#bank-guest-note"),
  btnBankLogin: q("#btn-bank-login"),
  debitBalanceLabel: q("#debit-balance"),
  creditInfo: q("#credit-info"),
  bankOrders: q("#bank-orders"),
  bankHistory: q("#bank-history"),
  historyMessage: q("#history-message"),
  historyList: q("#history-list"),
  topupForm: q("#topup-form"),
  topupInput: q("#topup-amount"),
  topupMessage: q("#topup-message"),
  borrowForm: q("#borrow-form"),
  borrowInput: q("#borrow-amount"),
  borrowMessage: q("#borrow-message"),
  repayForm: q("#repay-form"),
  repayInput: q("#repay-amount"),
  repayMessage: q("#repay-message"),
  adminProductsCount: q("#admin-products-count"),
  adminProductsTable: q("#admin-products-table"),
  adminProductsMessage: q("#admin-products-message"),
  productForm: q("#product-form"),
  productIdInput: q("#product-id"),
  productNameInput: q("#product-name"),
  productCategorySelect: q("#product-category"),
  productPriceInput: q("#product-price"),
  btnProductReset: q("#btn-product-reset"),
  adminCategoriesList: q("#admin-categories-list"),
  adminCategoriesMessage: q("#admin-categories-message"),
  categoryForm: q("#category-form"),
  categoryFormTitle: q("#category-form-title"),
  categoryNameInput: q("#category-name"),
  btnCategorySave: q("#btn-category-save"),
  btnCategoryCancel: q("#btn-category-cancel"),
  orderPaidFilter: q("#order-paid-filter"),
  orderStageFilter: q("#order-stage-filter"),
  adminOrdersMessage: q("#admin-orders-message"),
  adminOrdersList: q("#admin-orders-list"),
  analyticsMessage: q("#analytics-message"),
  analyticsSummary: q("#analytics-summary"),
  analyticsTop: q("#analytics-top"),
  sections: {
    catalog: q("#section-catalog"),
    cart: q("#section-cart"),
    account: q("#section-account"),
    bank: q("#section-bank"),
    history: q("#section-history"),
    adminProducts: q("#section-admin-products"),
    adminCategories: q("#section-admin-categories"),
    adminOrders: q("#section-admin-orders"),
    adminAnalytics: q("#section-admin-analytics"),
  },
  navButtons: {
    catalog: q("#nav-catalog"),
    cart: q("#nav-cart"),
    account: q("#nav-account"),
    bank: q("#nav-bank"),
    history: q("#nav-history"),
    adminProducts: q("#nav-admin-products"),
    adminCategories: q("#nav-admin-categories"),
    adminOrders: q("#nav-admin-orders"),
    adminAnalytics: q("#nav-admin-analytics"),
  },
};

export function formatPrice(price) {
  return Number(price).toLocaleString("ru-RU") + " ₽";
}

export function setMessage(element, text, isError) {
  if (!element) return;
  element.textContent = text;
  element.classList.toggle("error", Boolean(isError && text !== ""));
  element.classList.toggle("ok", Boolean(!isError && text !== ""));
}

export function showSection(name, { isLoggedIn, isAdmin }) {
  let target = name;
  if ((target === "history" || target === "bank") && !isLoggedIn) target = "account";
  if (target.startsWith("admin") && !isAdmin) target = "account";
  for (const key of Object.keys(elements.sections)) {
    elements.sections[key].hidden = key !== target;
    elements.navButtons[key].classList.toggle("active", key === target);
  }
}

export function renderCategoryButtons(categories, currentCategory, onSelect) {
  const safeCategory = currentCategory !== "Все товары" && !categories.includes(currentCategory) ? "Все товары" : currentCategory;
  elements.categoryButtons.textContent = "";
  for (const name of ["Все товары"].concat(categories)) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = name;
    btn.classList.toggle("active", name === safeCategory);
    btn.addEventListener("click", () => onSelect(name));
    elements.categoryButtons.appendChild(btn);
  }
}

export function renderCategorySelect(categories) {
  const prev = elements.productCategorySelect.value;
  elements.productCategorySelect.textContent = "";
  for (const cat of categories) {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    elements.productCategorySelect.appendChild(opt);
  }
  if (categories.includes(prev)) elements.productCategorySelect.value = prev;
}

export function renderCatalog(items, priceOrder) {
  elements.btnCheapFirst.classList.toggle("active", priceOrder === "asc");
  elements.btnExpensiveFirst.classList.toggle("active", priceOrder === "desc");
  elements.productList.textContent = items.length
    ? items.map((i) => `ID ${i.id} | ${i.name} | ${i.category} | ${formatPrice(i.price)}`).join("\n")
    : "Товары не найдены";
  elements.totalLabel.textContent = `Найдено: ${items.length}`;
}

export function renderDetails(good) {
  elements.detailsInfo.textContent = good
    ? `ID ${good.id} | ${good.name} | ${good.category} | ${formatPrice(good.price)}`
    : "Товар не выбран";
}

export function renderCart(cart, findGood) {
  let text = "";
  let units = 0;
  let total = 0;
  for (const pos of cart) {
    const good = findGood(pos.productId);
    if (!good) continue;
    const cost = good.price * pos.quantity;
    text += `ID ${good.id} | ${good.name} | ${formatPrice(good.price)} × ${pos.quantity} = ${formatPrice(cost)}${good.isArchived ? " — недоступен (архив)" : ""}\n`;
    units += pos.quantity;
    total += cost;
  }
  elements.cartList.textContent = cart.length ? text : "Корзина пуста";
  elements.cartSummary.textContent = `Позиций: ${cart.length} | Единиц: ${units} | ИТОГО: ${formatPrice(total)}`;
  elements.navCart.textContent = `Корзина (${units})`;
}

export function renderHistory(orders, isLoggedIn, bankBroken, isOrderPaid, onPay) {
  elements.historyList.textContent = "";
  if (!isLoggedIn) return;
  if (!orders.length) {
    elements.historyList.textContent = "Заказов пока нет";
    return;
  }
  for (const order of orders) {
    const paid = isOrderPaid(order.id);
    const status = bankBroken ? "статус оплаты неизвестен" : paid ? "DEMO_PAID" : ORDER_STATUS;
    const block = document.createElement("div");
    block.className = "order";
    block.textContent = `Заказ №${order.id}\nИтого: ${formatPrice(order.total)}\nОплата: ${order.paymentMethod}\nСтатус: ${status}`;
    if (!bankBroken && !paid) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = "Оплатить";
      btn.addEventListener("click", () => onPay(order.id));
      block.appendChild(btn);
    }
    elements.historyList.appendChild(block);
  }
}

export function renderBank({ isLoggedIn, bankBroken, bank, profile, orders, isOrderPaid, availableCredit }) {
  const ready = isLoggedIn && !bankBroken && bank && profile && bank.userEmail === profile.email;
  elements.bankGuestNote.hidden = ready;
  if (!ready) {
    elements.debitBalanceLabel.textContent = "Баланс: —";
    elements.creditInfo.textContent = "Кредитный лимит: —";
    elements.bankOrders.textContent = "";
    elements.bankHistory.textContent = "";
    return;
  }
  elements.debitBalanceLabel.textContent = `Баланс: ${formatPrice(bank.debitBalance)}`;
  elements.creditInfo.textContent = `Кредитный лимит: ${formatPrice(bank.creditLimit)}\nЗадолженность: ${formatPrice(bank.creditDebt)}\nДоступный кредит: ${formatPrice(availableCredit)}`;
  elements.bankOrders.textContent = orders.length
    ? orders.map((o) => `№${o.id} ${isOrderPaid(o.id) ? "DEMO_PAID" : ORDER_STATUS}`).join(" • ")
    : "Заказов пока нет";
  elements.bankHistory.textContent = bank.transactions.length
    ? bank.transactions
        .slice()
        .reverse()
        .map((tx) => `№${tx.id} • ${TX_LABELS[tx.type] || tx.type} • ${formatPrice(tx.amount)}`)
        .join("\n")
    : "Операций пока нет";
}

export function renderAdminProducts(goods, counts, { onEdit, onToggleArchive, onDelete }) {
  elements.adminProductsCount.textContent = `Активных: ${counts.active} | Архивных: ${counts.archived}`;
  elements.adminProductsTable.textContent = "";
  const table = document.createElement("table");
  for (const g of goods) {
    const tr = document.createElement("tr");
    tr.className = g.isArchived ? "row-archived" : "";
    for (const val of [g.id, g.name, g.category, formatPrice(g.price), g.isArchived ? "архив" : "активен"]) {
      const td = document.createElement("td");
      td.textContent = String(val);
      tr.appendChild(td);
    }
    const tdAct = document.createElement("td");
    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.textContent = "Изменить";
    editBtn.addEventListener("click", () => onEdit(g.id));
    const archBtn = document.createElement("button");
    archBtn.type = "button";
    archBtn.textContent = g.isArchived ? "Восстановить" : "В архив";
    archBtn.addEventListener("click", () => onToggleArchive(g.id, !g.isArchived));
    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.textContent = "Удалить";
    delBtn.addEventListener("click", () => onDelete(g.id));
    tdAct.append(editBtn, archBtn, delBtn);
    tr.appendChild(tdAct);
    table.appendChild(tr);
  }
  elements.adminProductsTable.appendChild(table);
}

export function renderAdminCategories(categories, countFn, { onRename, onDelete }) {
  elements.adminCategoriesList.textContent = "";
  for (const name of categories) {
    const row = document.createElement("div");
    row.className = "category-row";
    row.textContent = `${name} — товаров: ${countFn(name)} `;
    const rBtn = document.createElement("button");
    rBtn.type = "button";
    rBtn.textContent = "Переименовать";
    rBtn.addEventListener("click", () => onRename(name));
    const dBtn = document.createElement("button");
    dBtn.type = "button";
    dBtn.textContent = "Удалить";
    dBtn.addEventListener("click", () => onDelete(name));
    row.append(rBtn, dBtn);
    elements.adminCategoriesList.appendChild(row);
  }
}

export function renderAdminOrders(orders, { isOrderPaid, getFulfillment, onChangeStage }) {
  elements.adminOrdersList.textContent = "";
  if (!orders.length) {
    elements.adminOrdersList.textContent = "Заказов не найдено";
    return;
  }
  for (const order of orders) {
    const stage = getFulfillment(order.id);
    const block = document.createElement("div");
    block.className = "order";
    block.textContent = `Заказ №${order.id} | ${order.userEmail} | ${formatPrice(order.total)} | ${isOrderPaid(order.id) ? "DEMO_PAID" : ORDER_STATUS} | ${stage} (${STAGE_LABELS[stage]})`;
    const sel = document.createElement("select");
    for (const st of FULFILLMENT_STAGES) {
      const opt = document.createElement("option");
      opt.value = st;
      opt.textContent = st;
      sel.appendChild(opt);
    }
    sel.value = stage;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Сменить стадию";
    btn.addEventListener("click", () => onChangeStage(order.id, sel.value));
    block.append(sel, btn);
    elements.adminOrdersList.appendChild(block);
  }
}

export function renderAnalytics(stats, top) {
  elements.analyticsSummary.textContent = `Товаров: активных ${stats.active}, архивных ${stats.archived}\nВсего заказов: ${stats.total}\nОплаченных: ${stats.paid} | Неоплаченных: ${stats.unpaid}\nСумма продаж: ${formatPrice(stats.sales)}\nСредний чек: ${formatPrice(stats.average)}\nПродано единиц: ${stats.units}`;
  elements.analyticsTop.textContent = top.length
    ? top.map((r, i) => `${i + 1}. ID ${r.productId} | ${r.name} | ${r.quantity} шт.`).join("\n")
    : "Продаж пока нет";
}
