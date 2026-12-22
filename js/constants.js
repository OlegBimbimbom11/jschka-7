export const STORAGE_KEYS = {
  PROFILE: "os_profile",
  CART: "os_cart",
  ORDERS: "os_orders",
  BANK: "os_bank",
  CATALOG: "os_catalog",
  ORDER_ADMIN: "os_order_admin",
};

export const PAYMENT_METHODS = ["Debit", "Credit"];
export const ORDER_STATUS = "DEMO_CREATED";
export const FULFILLMENT_STAGES = ["NEW", "PROCESSING", "SHIPPED", "COMPLETED"];
export const TRANSACTION_TYPES = [
  "TOP_UP",
  "CREDIT_TO_DEBIT",
  "DEBIT_TO_CREDIT",
  "PAYMENT_DEBIT",
  "PAYMENT_CREDIT",
];

export const START_CATEGORIES = ["Электроника", "Одежда", "Дом"];
export const START_NEXT_ID = 10;
export const TOP_LIMIT = 5;

export const BANK_CONFIG = {
  START_DEBIT: 10000,
  CREDIT_LIMIT: 30000,
  INTEREST_PERCENT: 10,
};

export const GOOGLE_CLIENT_ID =
  "938559387227-v6n2htkm2ct3fppcl591gtjv3ssmjird.apps.googleusercontent.com";
