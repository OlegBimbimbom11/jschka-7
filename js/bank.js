import { BANK_CONFIG, ORDER_STATUS, PAYMENT_METHODS, STORAGE_KEYS } from "./constants.js";
import { saveToStorage } from "./storage.js";
import { getState } from "./store.js";
import { isValidBank } from "./validators.js";

export const TX_LABELS = {
  TOP_UP: "пополнение Debit",
  CREDIT_TO_DEBIT: "перевод Credit → Debit",
  DEBIT_TO_CREDIT: "погашение Debit → Credit",
  PAYMENT_DEBIT: "оплата заказа с Debit",
  PAYMENT_CREDIT: "оплата заказа в кредит",
};

function calculateInterest(amount) {
  return Math.round((amount * BANK_CONFIG.INTEREST_PERCENT) / 100);
}

export function getAvailableCredit(bank) {
  return bank.creditLimit - bank.creditDebt;
}

function commitBank(nextBank) {
  if (!isValidBank(nextBank)) return "Операция нарушает ограничения счетов. Счета не изменены.";
  if (!saveToStorage(STORAGE_KEYS.BANK, nextBank)) return "Не удалось сохранить банковское состояние. Счета не изменены.";
  getState().bank = nextBank;
  return "";
}

function checkBankReady(out) {
  const s = getState();
  out.showLogin = false;
  if (!s.session.isLoggedIn || !s.profile) {
    out.showLogin = true;
    return "Для банковских операций выполните учебный вход.";
  }
  if (s.bankBroken) return "Банковские данные повреждены: операции отключены, чтобы не потерять счета.";
  if (!s.bank || s.bank.userEmail !== s.profile.email) return "Банковские счета недоступны для этого профиля.";
  return "";
}

export function prepareBank(out = {}) {
  const s = getState();
  if (s.bankBroken || !s.profile) return "";
  if (s.bank !== null) {
    if (s.bank.userEmail !== s.profile.email) {
      s.bankBroken = true;
      return "Банковские счета принадлежат другому email. Они не изменены; банковские операции отключены.";
    }
    return "";
  }
  const startBank = {
    userEmail: s.profile.email,
    debitBalance: BANK_CONFIG.START_DEBIT,
    creditLimit: BANK_CONFIG.CREDIT_LIMIT,
    creditDebt: 0,
    transactions: [],
  };
  if (!saveToStorage(STORAGE_KEYS.BANK, startBank)) {
    out.warning = "Не удалось создать банковские счета в браузере.";
  }
  s.bank = startBank;
  return "";
}

export function isOrderPaid(orderId) {
  const { bank } = getState();
  if (!bank) return false;
  return bank.transactions.some(
    (tx) => (tx.type === "PAYMENT_DEBIT" || tx.type === "PAYMENT_CREDIT") && tx.orderId === orderId
  );
}

export function handleTopUp(amount, out = {}) {
  const err = checkBankReady(out);
  if (err) return err;
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return "Введите целое положительное число рублей, например 500 или 2500.";
  }
  const { bank } = getState();
  const nextDebit = bank.debitBalance + amount;
  if (!Number.isSafeInteger(nextDebit)) return "Слишком большая сумма.";
  const tx = {
    id: bank.transactions.length + 1,
    createdAt: new Date().toISOString(),
    type: "TOP_UP",
    amount,
    interest: 0,
    orderId: null,
    debitAfter: nextDebit,
    debtAfter: bank.creditDebt,
  };
  return commitBank({ ...bank, debitBalance: nextDebit, transactions: bank.transactions.concat([tx]) });
}

export function handleBorrow(amount, out = {}) {
  const err = checkBankReady(out);
  if (err) return err;
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return "Введите целое положительное число рублей, например 500 или 2500.";
  }
  const { bank } = getState();
  const interest = calculateInterest(amount);
  const growth = amount + interest;
  const available = getAvailableCredit(bank);
  if (growth > available) return "Недостаточно доступного кредита.";
  const nextDebit = bank.debitBalance + amount;
  if (!Number.isSafeInteger(nextDebit)) return "Слишком большая сумма.";
  const tx = {
    id: bank.transactions.length + 1,
    createdAt: new Date().toISOString(),
    type: "CREDIT_TO_DEBIT",
    amount,
    interest,
    orderId: null,
    debitAfter: nextDebit,
    debtAfter: bank.creditDebt + growth,
  };
  return commitBank({
    ...bank,
    debitBalance: nextDebit,
    creditDebt: bank.creditDebt + growth,
    transactions: bank.transactions.concat([tx]),
  });
}

export function handleRepay(amount, out = {}) {
  const err = checkBankReady(out);
  if (err) return err;
  const { bank } = getState();
  if (bank.creditDebt === 0) return "Долга нет: погашение недоступно.";
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return "Введите целое положительное число рублей, например 500 или 2500.";
  }
  if (amount > bank.creditDebt) return "Сумма больше долга.";
  if (amount > bank.debitBalance) return "Недостаточно средств на Debit.";
  const nextDebit = bank.debitBalance - amount;
  const nextDebt = bank.creditDebt - amount;
  const tx = {
    id: bank.transactions.length + 1,
    createdAt: new Date().toISOString(),
    type: "DEBIT_TO_CREDIT",
    amount,
    interest: 0,
    orderId: null,
    debitAfter: nextDebit,
    debtAfter: nextDebt,
  };
  return commitBank({
    ...bank,
    debitBalance: nextDebit,
    creditDebt: nextDebt,
    transactions: bank.transactions.concat([tx]),
  });
}

export function payOrder(orderId, out = {}) {
  const err = checkBankReady(out);
  if (err) return err;
  const s = getState();
  const order = s.orders.find((o) => o.id === orderId);
  if (!order || order.userEmail !== s.profile.email) return "Заказ не найден или принадлежит другому профилю.";
  if (isOrderPaid(order.id)) return `Заказ №${order.id} уже оплачен. Повторная оплата невозможна.`;
  if (!PAYMENT_METHODS.includes(order.paymentMethod)) return `У заказа №${order.id} недопустимый способ оплаты.`;

  const { bank } = s;
  let nextBank;
  if (order.paymentMethod === "Debit") {
    if (order.total > bank.debitBalance) {
      return `Недостаточно средств на Debit: нужно ${order.total} ₽, на счёте ${bank.debitBalance} ₽. Заказ остаётся ${ORDER_STATUS}.`;
    }
    const nextDebit = bank.debitBalance - order.total;
    const tx = {
      id: bank.transactions.length + 1,
      createdAt: new Date().toISOString(),
      type: "PAYMENT_DEBIT",
      amount: order.total,
      interest: 0,
      orderId: order.id,
      debitAfter: nextDebit,
      debtAfter: bank.creditDebt,
    };
    nextBank = { ...bank, debitBalance: nextDebit, transactions: bank.transactions.concat([tx]) };
  } else {
    const interest = calculateInterest(order.total);
    const growth = order.total + interest;
    const available = getAvailableCredit(bank);
    if (growth > available) {
      return `Недостаточно доступного кредита: нужно ${growth} ₽, доступно ${available} ₽. Заказ остаётся ${ORDER_STATUS}.`;
    }
    const nextDebt = bank.creditDebt + growth;
    const tx = {
      id: bank.transactions.length + 1,
      createdAt: new Date().toISOString(),
      type: "PAYMENT_CREDIT",
      amount: order.total,
      interest,
      orderId: order.id,
      debitAfter: bank.debitBalance,
      debtAfter: nextDebt,
    };
    nextBank = { ...bank, creditDebt: nextDebt, transactions: bank.transactions.concat([tx]) };
  }
  return commitBank(nextBank);
}
