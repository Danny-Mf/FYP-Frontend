export const ROLE_NAMES = {
  admin: "Owner",
  manager: "Manager",
  stock_keeper: "Stock keeper",
  cashier: "Cashier",
  system_admin: "System administrator",
};

export type Role = keyof typeof ROLE_NAMES;
