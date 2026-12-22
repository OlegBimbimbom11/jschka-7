import { START_CATEGORIES, START_NEXT_ID, STORAGE_KEYS, TOP_LIMIT } from "./constants.js";
import { readFromStorage, saveToStorage } from "./storage.js";
import { isValidCatalog, normalizeName } from "./validators.js";
import { getState } from "./store.js";

function commitCatalog(nextCatalog) {
  if (!isValidCatalog(nextCatalog)) {
    return "Изменение нарушает целостность каталога. Данные не изменены.";
  }
  if (!saveToStorage(STORAGE_KEYS.CATALOG, nextCatalog)) {
    return "Не удалось сохранить каталог. Данные не изменены.";
  }
  const s = getState();
  s.goods = nextCatalog.products;
  s.categories = nextCatalog.categories;
  s.nextProductId = nextCatalog.nextProductId;
  return "";
}

export async function loadCatalog(out = {}) {
  const s = getState();
  const saved = readFromStorage(STORAGE_KEYS.CATALOG);
  if (saved.status === "ok" && isValidCatalog(saved.value)) {
    s.goods = saved.value.products;
    s.categories = saved.value.categories;
    s.nextProductId = saved.value.nextProductId;
    s.catalogLoaded = true;
    return "";
  }
  if (saved.status !== "empty") {
    s.catalogBroken = true;
    s.catalogLoaded = false;
    return "Сохранённый каталог повреждён. Каталог отключён, данные не изменены.";
  }
  try {
    const response = await fetch("./products.json");
    if (!response.ok) return `Ошибка HTTP: ${response.status}`;
    const data = await response.json();
    if (!Array.isArray(data.goods)) return "В products.json нет массива goods";
    const startCatalog = {
      products: data.goods.map((g) => ({
        id: g.id,
        name: g.name,
        category: g.category,
        price: g.price,
        isArchived: false,
      })),
      categories: START_CATEGORIES.slice(),
      nextProductId: START_NEXT_ID,
    };
    if (!isValidCatalog(startCatalog)) return "Начальный каталог из products.json некорректен.";
    if (!saveToStorage(STORAGE_KEYS.CATALOG, startCatalog)) {
      out.storageWarning = "Не удалось сохранить каталог в браузере.";
    }
    s.goods = startCatalog.products;
    s.categories = startCatalog.categories;
    s.nextProductId = startCatalog.nextProductId;
    s.catalogLoaded = true;
    return "";
  } catch (err) {
    return "Не удалось загрузить каталог товаров.";
  }
}

export function findGood(id) {
  return getState().goods.find((g) => g.id === id) || null;
}

export function getFilteredGoods() {
  const s = getState();
  const { currentCategory, searchText, minPrice, maxPrice } = s.session;
  return s.goods.filter((item) => {
    if (item.isArchived) return false;
    if (currentCategory !== "Все товары" && item.category !== currentCategory) return false;
    if (searchText && !item.name.toLowerCase().includes(searchText)) return false;
    if (minPrice !== null && item.price < minPrice) return false;
    if (maxPrice !== null && item.price > maxPrice) return false;
    return true;
  });
}

export function sortByPrice(items) {
  const { priceOrder } = getState().session;
  const copy = items.slice();
  if (priceOrder === "asc") copy.sort((a, b) => a.price - b.price);
  if (priceOrder === "desc") copy.sort((a, b) => b.price - a.price);
  return copy;
}

export function countGoodsByState() {
  let active = 0;
  let archived = 0;
  for (const g of getState().goods) {
    if (g.isArchived) archived += 1;
    else active += 1;
  }
  return { active, archived };
}

export function countProductsInCategory(name) {
  return getState().goods.filter((g) => g.category === name).length;
}

export function saveProduct({ idText, name, category, price }, out = {}) {
  const s = getState();
  if (s.catalogBroken || !s.catalogLoaded) return "Каталог недоступен или повреждён: изменения отключены.";
  const trimmedName = String(name || "").trim();
  if (trimmedName.length < 2) return "Название: не менее 2 символов.";
  if (!s.categories.includes(category)) return "Выберите существующую категорию.";
  if (!Number.isSafeInteger(price) || price <= 0) return "Цена: целое положительное число рублей, например 1200.";

  let products;
  let nextProductId = s.nextProductId;
  let editing = null;
  if (idText !== "") {
    const id = Number(idText);
    editing = findGood(id);
    if (!editing) return `Товар с ID «${idText}» не найден. Данные не изменены.`;
  }

  if (!editing) {
    const newGood = { id: nextProductId, name: trimmedName, category, price, isArchived: false };
    products = s.goods.concat([newGood]);
    nextProductId += 1;
    out.addedId = newGood.id;
    out.name = trimmedName;
  } else {
    out.editedId = editing.id;
    out.oldPrice = editing.price;
    out.priceChanged = editing.price !== price;
    out.name = trimmedName;
    products = s.goods.map((good) =>
      good.id === editing.id ? { ...good, name: trimmedName, category, price } : good
    );
  }
  return commitCatalog({ products, categories: s.categories, nextProductId });
}

export function setArchived(id, archive) {
  const s = getState();
  if (s.catalogBroken || !s.catalogLoaded) return "Каталог недоступен или повреждён: изменения отключены.";
  const target = findGood(id);
  if (!target) return `Товар с ID ${id} не найден. Данные не изменены.`;
  if (target.isArchived === archive) return archive ? "Товар уже в архиве." : "Товар уже активен.";
  const products = s.goods.map((good) => (good.id === id ? { ...good, isArchived: archive } : good));
  return commitCatalog({ products, categories: s.categories, nextProductId: s.nextProductId });
}

export function deleteProduct(id, confirmDelete) {
  const s = getState();
  if (s.catalogBroken || !s.catalogLoaded) return "Каталог недоступен или повреждён: изменения отключены.";
  const target = findGood(id);
  if (!target) return `Товар с ID ${id} не найден. Данные не изменены.`;
  if (s.ordersBroken) return "История заказов повреждена: проверить использование товара нельзя. Удаление отклонено.";
  const inCart = s.cart.some((pos) => pos.productId === id);
  const inOrders = s.orders.some((order) => order.items.some((item) => item.productId === id));
  if (inCart || inOrders) return `Товар ID ${id} есть в корзине или в заказах. Удаление отклонено: перенесите его в архив.`;
  if (!confirmDelete) return "Удаление отменено.";
  const products = s.goods.filter((good) => good.id !== id);
  return commitCatalog({ products, categories: s.categories, nextProductId: s.nextProductId });
}

export function saveCategory({ name, editingCategory = null }, out = {}) {
  const s = getState();
  if (s.catalogBroken || !s.catalogLoaded) return "Каталог недоступен или повреждён: изменения отключены.";
  const cleanName = String(name || "").trim();
  if (cleanName.length < 2) return "Название категории: не менее 2 символов.";
  for (const cat of s.categories) {
    if (normalizeName(cat) === normalizeName(cleanName) && cat !== editingCategory) {
      return "Такая категория уже есть (регистр и пробелы по краям не учитываются).";
    }
  }
  let newCategories;
  let products = s.goods;
  if (!editingCategory) {
    newCategories = s.categories.concat([cleanName]);
    out.message = `Категория «${cleanName}» добавлена.`;
  } else {
    newCategories = s.categories.map((item) => (item === editingCategory ? cleanName : item));
    products = s.goods.map((good) => (good.category === editingCategory ? { ...good, category: cleanName } : good));
    out.message = `Категория «${editingCategory}» переименована в «${cleanName}».`;
    out.oldName = editingCategory;
    out.newName = cleanName;
  }
  return commitCatalog({ products, categories: newCategories, nextProductId: s.nextProductId });
}

export function deleteCategory(name) {
  const s = getState();
  if (s.catalogBroken || !s.catalogLoaded) return "Каталог недоступен или повреждён: изменения отключены.";
  if (!s.categories.includes(name)) return "Категория не найдена. Данные не изменены.";
  const count = countProductsInCategory(name);
  if (count > 0) return `Удаление отклонено: в категории «${name}» товаров: ${count} (включая архивные).`;
  const newCategories = s.categories.filter((item) => item !== name);
  return commitCatalog({ products: s.goods, categories: newCategories, nextProductId: s.nextProductId });
}

export function getTopProducts(paidOrderIds) {
  const s = getState();
  const seen = {};
  const groups = {};
  for (const order of s.orders) {
    if (seen[order.id]) continue;
    seen[order.id] = true;
    if (!paidOrderIds.has(order.id)) continue;
    for (const item of order.items) {
      if (!groups[item.productId]) {
        groups[item.productId] = { productId: item.productId, name: item.name, quantity: 0 };
      }
      groups[item.productId].quantity += item.quantity;
    }
  }
  return Object.values(groups)
    .sort((a, b) => (b.quantity !== a.quantity ? b.quantity - a.quantity : a.productId - b.productId))
    .slice(0, TOP_LIMIT);
}
