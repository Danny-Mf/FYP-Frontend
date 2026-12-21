import "server-only";
import type { Role } from "./roles";
import { getAsUser } from "./session";

export type Branch = {
  id: number;
  name: string;
  location: string | null;
  is_active: boolean;
};

export type StaffMember = {
  id: number;
  full_name: string;
  email: string;
  role: Role;
  branch_id: number | null;
  is_active: boolean;
  must_change_password: boolean;
};

export const getBranches = () => getAsUser<Branch[]>("/branches");
export const getStaff = () => getAsUser<StaffMember[]>("/staff");
