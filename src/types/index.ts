export interface AuthUser {
  id: number;
  username: string;
  fullName: string;
  roleName: string;
  permissions: string[];
  /** True when signed in with a temporary/initial password and must choose a
   * permanent one before using the POS (Pending Activation / Password Reset). */
  mustChangePassword: boolean;
}

export interface Role {
  id: number;
  name: string;
}

export interface UserRecord {
  id: number;
  username: string;
  fullName: string;
  roleId: number;
  roleName: string;
  isActive: boolean;
  /** One of: 'set' (Active), 'pending' (Pending Activation),
   * 'reset' (Password Reset Required). */
  passwordState: string;
  permissions: string[];
}

export interface SettingsMap {
  [key: string]: string;
}

export interface CartItem {
  productId: number;
  name: string;
  price: number;
  qty: number;
  discount: number;
  /** Cost price snapshot at the time the item was added. */
  costPrice: number;
  /** Tax rate (%) from the product's tax profile, 0 when none. */
  taxRate: number;
}

/** A non-cash payment line (card / customer credit). */
export interface PaymentLine {
  method: "card" | "credit";
  amount: number;
  reference?: string | null;
  customerId?: number | null;
}

export interface CustomerLite {
  id: number;
  name: string;
  phone: string | null;
  balance: number;
}

/** Result of a committed sale (from the `create_sale` command). */
export interface SaleResult {
  saleId: number;
  saleNo: string;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  paidAmount: number;
  changeGiven: number;
}

/** A row from the sales history (`list_sales` command). */
export interface SaleRecord {
  id: number;
  saleNo: string;
  createdAt: string;
  userName: string | null;
  customerName: string | null;
  itemCount: number;
  total: number;
  paidAmount: number;
  status: "completed" | "voided" | "held" | "cancelled";
  voidReason: string | null;
  refundedAmount: number;
}

/** One invoice line offered for refund (`get_sale_for_refund`). */
export interface RefundableItem {
  saleItemId: number;
  name: string;
  qty: number;
  refundedQty: number;
  price: number;
  discount: number;
  /** Tax rate (%) applied to this line, 0 when none. */
  taxRate: number;
}

/** A completed sale prepared for full or partial refund. */
export interface RefundableSale {
  saleId: number;
  saleNo: string;
  total: number;
  refundedAmount: number;
  fullyRefunded: boolean;
  items: RefundableItem[];
}

/** A cash register session (shift). */
export interface SaleSession {
  id: number;
  userName: string | null;
  openedAt: string;
  closedAt: string | null;
  openingCash: number;
  closingCash: number | null;
  expectedCash: number | null;
  variance: number | null;
  status: "open" | "closed";
  salesCount: number;
  salesTotal: number;
  cashPaid: number;
  changeGiven: number;
}

/** Result of holding a sale (`hold_sale` command). */
export interface HoldSaleResult {
  saleId: number;
  saleNo: string;
  total: number;
  itemCount: number;
}

/** A single line of a resumed held sale. */
export interface ResumeSaleItem {
  productId: number;
  name: string;
  qty: number;
  price: number;
  costPrice: number;
  discount: number;
  /** Tax rate (%) applied to this line, 0 when none. */
  taxRate: number;
}

/** Held cart returned by `resume_sale`. */
export interface ResumeSaleRecord {
  saleId: number;
  saleNo: string;
  customerId: number | null;
  subtotal: number;
  discount: number;
  tax: number;
  total: number;
  items: ResumeSaleItem[];
}

/** A sale line item as returned on a receipt. */
export interface SaleReceiptItem {
  name: string;
  qty: number;
  price: number;
  discount: number;
  subtotal: number;
  taxRate: number;
}

/** A payment method/amount line as returned on a receipt. */
export interface SaleReceiptPayment {
  method: string;
  amount: number;
  reference: string | null;
}

/** Everything needed to render a sale's receipt (`get_sale_receipt`). */
export interface SaleReceipt {
  storeName: string;
  storeAddress: string;
  storePhone: string;
  storeTaxId: string;
  receiptHeader: string;
  receiptFooter: string;
  /** Store logo as a data URL (empty when unset). */
  receiptLogo: string;
  receiptLogoPos: string;
  receiptFormat: string;
  saleId: number;
  saleNo: string;
  createdAt: string;
  status: string;
  customerName: string | null;
  userName: string | null;
  subtotal: number;
  itemDiscount: number;
  orderDiscount: number;
  tax: number;
  total: number;
  paidAmount: number;
  changeGiven: number;
  items: SaleReceiptItem[];
  payments: SaleReceiptPayment[];
}

export interface Currency {
  id: number;
  code: string;
  name: string;
  symbol: string;
  rate: number;
  is_base: number;
}

/** One entry of the backups table (`list_backups`). */
export interface BackupInfo {
  id: number;
  path: string;
  sizeBytes: number;
  kind: string;
  createdAt: string;
}

export interface Category {
  id: number;
  name: string;
  parentId?: number | null;
  productCount?: number;
}

export interface Product {
  id: number;
  barcode: string | null;
  name: string;
  description: string | null;
  category_id: number | null;
  cost_price: number;
  sell_price: number;
  tax_profile_id: number | null;
  /** Tax rate (%) from the product's tax profile, 0 when none. */
  tax_rate: number | null;
  unit: string;
  stock_qty: number;
  reorder_level: number;
  image_path: string | null;
  is_active: number;
  is_quick: number;
}

export interface TaxProfile {
  id: number;
  name: string;
  rate: number;
  is_default: number;
}

export interface Customer {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  address: string | null;
  balance: number;
  notes: string | null;
  created_at: string;
}

/** Sale row shown in the customer detail view. */
export interface CustomerSaleRow {
  id: number;
  sale_no: string;
  created_at: string;
  /** Net of any refunds issued against this invoice. */
  net_total: number;
  paid_amount: number;
  status: string;
}

/** Ledger entry (charge / payment / reversal) for the customer detail view. */
export interface CustomerLedgerRow {
  id: number;
  type: string;
  amount: number;
  balance_after: number;
  notes: string | null;
  created_at: string;
}

export interface SidebarNavItem {
  to: string;
  label: string;
  icon: string;
}

export interface SidebarNavSection {
  label?: string;
  items: SidebarNavItem[];
}

export interface DashboardSeriesPoint {
  label: string;
  revenue: number;
  orders: number;
}

export interface DashboardRecentSale {
  id: number;
  saleNo: string;
  customer: string;
  itemCount: number;
  total: number;
  status: "paid" | "refunded" | "voided";
}

export interface DashboardKpis {
  revenue: number;
  orders: number;
  avgTicket: number;
  monthRevenue: number;
  todayTaxes: number;
  yesterdayRevenue: number;
  yesterdayOrders: number;
  lastMonthRevenue: number;
  taxRate: number;
  hourly: DashboardSeriesPoint[];
  daily: DashboardSeriesPoint[];
  monthly: DashboardSeriesPoint[];
  recentSales: DashboardRecentSale[];
}

export interface SalesSummary {
  revenue: number;
  orders: number;
  avgTicket: number;
  grossProfit: number;
  expensesTotal: number;
  netPosition: number;
  taxesTotal: number;
  withdrawalsTotal: number;
  cashBalance: number;
}

export interface TrendPoint {
  bucket: string;
  revenue: number;
  orders: number;
}

export interface TopProductRow {
  productId: number;
  name: string;
  category: string | null;
  qty: number;
  revenue: number;
  profit: number;
}

export interface CategorySalesRow {
  category: string;
  qty: number;
  revenue: number;
  profit: number;
}

export interface SalesReportRow {
  id: number;
  saleNo: string;
  createdAt: string;
  cashier: string;
  customer: string | null;
  subtotal: number;
  discount: number;
  total: number;
  refunded: number;
  status: string;
}

export interface SalesReportOutput {
  rows: SalesReportRow[];
  orders: number;
  revenue: number;
  avgTicket: number;
}

export interface InventoryRow {
  id: number;
  name: string;
  category: string | null;
  stockQty: number;
  reorderLevel: number;
  costPrice: number;
  sellPrice: number;
  /** Tax rate (%) from the product's tax profile, 0 when none. */
  taxRate: number;
  stockValue: number;
  lowStock: boolean;
}

export interface MarginRow {
  id: number;
  name: string;
  category: string | null;
  qtySold: number;
  revenue: number;
  cogs: number;
  profit: number;
  marginPct: number;
}

export interface MarginReport {
  products: MarginRow[];
  categories: MarginRow[];
}

export interface StockMovement {
  id: number;
  productId: number;
  productName: string;
  movementType: string;
  qty: number;
  notes: string | null;
  userName: string | null;
  createdAt: string;
}

export interface Supplier {
  id: number;
  name: string;
  contact: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  tax_id: string | null;
  created_at: string;
  invoice_count: number;
  total_purchased: number;
  total_due: number;
}

export interface SupplierInvoiceSummary {
  id: number;
  invoice_no: string;
  date: string;
  total: number;
  paid_amount: number;
  due_amount: number;
  status: string;
}

export interface SupplierDetail {
  supplier: Supplier;
  invoices: SupplierInvoiceSummary[];
}

export interface SupplierInvoice {
  id: number;
  invoice_no: string;
  supplier_id: number;
  supplier_name: string;
  date: string;
  total: number;
  paid_amount: number;
  due_amount: number;
  status: string;
  notes: string | null;
}

export interface SupplierInvoiceItem {
  id: number;
  product_id: number;
  product_name: string;
  sku: string | null;
  unit: string;
  qty: number;
  cost_price: number;
  subtotal: number;
}

export interface SupplierInvoiceDetail {
  id: number;
  invoice_no: string;
  supplier_id: number;
  supplier_name: string;
  date: string;
  total: number;
  paid_amount: number;
  due_amount: number;
  status: string;
  notes: string | null;
  user_name: string | null;
  created_at: string;
  items: SupplierInvoiceItem[];
  payments: SupplierPayment[];
}

export interface InvoiceLine {
  productId: number | null;
  qty: number;
  costPrice: number;
}

export interface ExpenseCategory {
  id: number;
  name: string;
  expenseCount: number;
}

export interface OutgoingExpense {
  id: number;
  category_id: number | null;
  category_name: string | null;
  amount: number;
  date: string;
  description: string | null;
  reference_no: string | null;
  user_name: string | null;
}

export interface SupplierPayment {
  id: number;
  invoice_id: number;
  invoice_no: string;
  amount: number;
  method: string;
  date: string;
  notes: string | null;
  user_name: string | null;
}

export interface PaymentResult {
  paid_amount: number;
  due_amount: number;
  status: string;
}

export interface ExpenseRecord {
  kind: "in" | "out";
  id: number;
  ref_no: string | null;
  supplier_id: number | null;
  supplier_name: string | null;
  date: string;
  amount: number;
  paid_amount: number;
  due_amount: number;
  status: string;
  notes: string | null;
}

export interface ExpenseSummary {
  total_in: number;
  total_out: number;
  outstanding_due: number;
  incoming_count: number;
  outgoing_count: number;
}

export interface AuditLogEntry {
  id: number;
  userId: number | null;
  userName: string | null;
  action: string;
  entityType: string | null;
  entityId: number | null;
  details: string | null;
  createdAt: string;
}
