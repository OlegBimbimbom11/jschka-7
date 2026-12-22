import { STORAGE_KEYS } from "./constants.js";
import { saveToStorage } from "./storage.js";
import { isValidOrderAdmin } from "./validators.js";

export const state = {
  goods: [],
  categories: [],
  nextProductId: 10,
  catalogBroken: false,
  catalogLoaded: false,
  cart: [],
  profile: null,
  orders: [],
  ordersBroken: false,
  bank: null,
  bankBroken: false,
  orderAdmin: [],
  orderAdminBroken: false,
  session: {
    isLoggedIn: false,
    isAdmin: false,
    selectedId: null,
    editingCategory: null,
    currentCategory: "Все товары",
    priceOrder: "",
    searchText: "",
    minPrice: null,
    maxPrice: null,
  },
};

export function getState() {
  return state;
}

export function commitOrderAdmin(nextOrderAdmin) {
  if (!isValidOrderAdmin(nextOrderAdmin)) {
    return "Некорректные данные стадий заказов. Данные не изменены.";
  }
  if (!saveToStorage(STORAGE_KEYS.ORDER_ADMIN, nextOrderAdmin)) {
    return "Не удалось сохранить стадию. Данные не изменены.";
  }
  state.orderAdmin = nextOrderAdmin;
  return "";
}
