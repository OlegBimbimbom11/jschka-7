import { FULFILLMENT_STAGES, TRANSACTION_TYPES } from "./constants.js";

export function normalizeName(text) {
  return String(text || "").trim().toLowerCase();
}

export function readId(text) {
  const clean = String(text || "").trim();
  if (clean === "") return null;
  const num = Number(clean);
  return Number.isInteger(num) ? num : null;
}

export function readPrice(text) {
  const clean = String(text || "").replace(/\s/g, "").replace(",", ".");
  if (clean === "") return null;
  const num = Number(clean);
  if (!Number.isFinite(num) || num < 0) return NaN;
  return num;
}

export function readAmount(text) {
  const clean = String(text || "").trim();
  if (!/^[1-9][0-9]*$/.test(clean)) return null;
  const num = Number(clean);
  return Number.isSafeInteger(num) ? num : null;
}

export function isValidProfile(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    typeof value.name === "string" &&
    typeof value.email === "string"
  );
}

export function isValidCartPosition(position, goods = null) {
  const okShape =
    position !== null &&
    typeof position === "object" &&
    Number.isInteger(position.productId) &&
    Number.isInteger(position.quantity) &&
    position.quantity > 0;
  if (!okShape) return false;
  if (Array.isArray(goods)) {
    return goods.some((g) => g.id === position.productId);
  }
  return true;
}

export function isValidOrder(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    Number.isInteger(value.id) &&
    typeof value.userEmail === "string" &&
    Array.isArray(value.items) &&
    typeof value.total === "number"
  );
}

export function isValidTransaction(tx) {
  return (
    tx !== null &&
    typeof tx === "object" &&
    Number.isInteger(tx.id) &&
    tx.id > 0 &&
    typeof tx.createdAt === "string" &&
    TRANSACTION_TYPES.includes(tx.type) &&
    Number.isSafeInteger(tx.amount) &&
    tx.amount > 0 &&
    Number.isSafeInteger(tx.interest) &&
    tx.interest >= 0 &&
    (tx.orderId === null || Number.isInteger(tx.orderId)) &&
    Number.isSafeInteger(tx.debitAfter) &&
    tx.debitAfter >= 0 &&
    Number.isSafeInteger(tx.debtAfter) &&
    tx.debtAfter >= 0
  );
}

export function isValidBank(value) {
  if (value === null || typeof value !== "object" || typeof value.userEmail !== "string") {
    return false;
  }
  if (!Number.isSafeInteger(value.debitBalance) || value.debitBalance < 0) return false;
  if (!Number.isSafeInteger(value.creditLimit) || value.creditLimit <= 0) return false;
  if (
    !Number.isSafeInteger(value.creditDebt) ||
    value.creditDebt < 0 ||
    value.creditDebt > value.creditLimit
  ) {
    return false;
  }
  if (!Array.isArray(value.transactions)) return false;
  return value.transactions.every(isValidTransaction);
}

export function isValidProduct(product) {
  return (
    product !== null &&
    typeof product === "object" &&
    Number.isSafeInteger(product.id) &&
    product.id > 0 &&
    typeof product.name === "string" &&
    product.name.trim().length >= 2 &&
    typeof product.category === "string" &&
    Number.isSafeInteger(product.price) &&
    product.price > 0 &&
    typeof product.isArchived === "boolean"
  );
}

export function isValidCatalog(value) {
  if (
    value === null ||
    typeof value !== "object" ||
    !Array.isArray(value.products) ||
    !Array.isArray(value.categories) ||
    !Number.isSafeInteger(value.nextProductId)
  ) {
    return false;
  }
  const seenNames = {};
  for (const name of value.categories) {
    const key = normalizeName(name);
    if (typeof name !== "string" || name.trim().length < 2 || seenNames[key]) return false;
    seenNames[key] = true;
  }
  const seenIds = {};
  let maxId = 0;
  for (const product of value.products) {
    if (
      !isValidProduct(product) ||
      seenIds[product.id] ||
      !value.categories.includes(product.category)
    ) {
      return false;
    }
    seenIds[product.id] = true;
    if (product.id > maxId) maxId = product.id;
  }
  return value.nextProductId > maxId;
}

export function isValidOrderAdmin(list) {
  if (!Array.isArray(list)) return false;
  const seen = {};
  for (const record of list) {
    if (
      record === null ||
      typeof record !== "object" ||
      !Number.isInteger(record.orderId) ||
      !FULFILLMENT_STAGES.includes(record.fulfillmentStatus) ||
      seen[record.orderId]
    ) {
      return false;
    }
    seen[record.orderId] = true;
  }
  return true;
}
