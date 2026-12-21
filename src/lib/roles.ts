export const ROLE_NAMES = {
  admin: "Admin",
  manager: "Manager",
  stock_keeper: "Stock keeper",
  cashier: "Cashier",
};

export type Role = keyof typeof ROLE_NAMES;
