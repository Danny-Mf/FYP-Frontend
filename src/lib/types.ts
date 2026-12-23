/** Shapes of the backend's answers that several pages use. */

export type Category = { id: number; name: string; alert_days: number | null; storage_type: string; is_active: boolean; product_count: number };

export type Product = {
  id: number; code: string; code_is_generated: boolean; name: string; brand: string | null;
  category_id: number; category_name: string; unit: string; pack_size: string | null;
  selling_price: number; vat_applicable: boolean; is_perishable: boolean; min_stock: number;
  shelf_min: number; default_cell_id: number | null; default_cell_code: string | null;
  is_active: boolean; stock: number; stock_status: "out" | "low" | "ok"; latest_cost: number | null;
};

export type Supplier = {
  id: number; name: string; contact_person: string | null; phone: string | null; email: string | null;
  tin: string | null; accepts_returns: boolean; min_return_days: number; lead_time_days: number;
  notes: string | null; is_active: boolean; product_ids: number[]; total_bought: number; deliveries: number;
};

export type CellOption = { id: number; code: string; zone_name: string; is_sales_floor: boolean; is_prime: boolean; is_active: boolean; capacity: number | null; quantity: number };

export type Location = { cell_id: number; cell_code: string; zone_name: string; is_sales_floor: boolean; quantity: number };

export type Batch = {
  id: number; branch_id: number; branch_name: string; product_id: number; product_code: string; product_name: string;
  is_perishable: boolean; unit: string; qty_received: number; qty_remaining: number; cost_price: number;
  selling_price: number; received_date: string; mfg_date: string | null; expiry_date: string | null;
  days_left: number | null; status: string; acceptance: "accepted" | "pending" | "rejected";
  supplier_id: number | null; supplier_name: string | null; supplier_lot: string | null;
  delivery_id: number | null; delivery_note: string | null; received_by_name: string; created_at: string;
  removal_confirmed_at: string | null; value_at_cost: number; locations: Location[]; can_correct: boolean;
};

export type PriceChange = {
  id: number; product_id: number; product_name: string; old_price: number; new_price: number;
  effective_from: string; status: string; reason: string | null; requested_by_name: string;
  decided_by_name: string | null; applied_at: string | null; created_at: string;
};

export type Page<T> = { items: T[]; total: number };
