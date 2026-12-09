import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
})

// Attach token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Handle 401 globally
api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default api

// ── Landing Page Content ──────────────────────────────────────────────────
export const landingApi = {
  get: () => api.get('/landing-content'),
  update: (data) => api.put('/admin/landing-content', data),
}

// ── Legal Pages (Terms & Conditions / Privacy Policy) ──────────────────────
export const legalApi = {
  get: () => api.get('/legal-content'),
  update: (data) => api.put('/admin/legal-content', data),
}

// ── Products (public list + admin management) ────────────────────────────────
const multipart = { headers: { 'Content-Type': 'multipart/form-data' } }
// ── Home page shop orders ─────────────────────────────────────────────────────
export const shopOrderApi = {
  place:    (data)        => api.post('/shop-orders', data),
  list:     (params)      => api.get('/admin/shop-orders', { params }),
  newCount: ()            => api.get('/admin/shop-orders/new-count'),
  update:   (id, data)    => api.patch(`/admin/shop-orders/${id}`, data),
  assign:   (id, employeeId) => api.patch(`/admin/shop-orders/${id}/assign`, { employee_id: employeeId }),
  deliver:  (id, formData)   => api.post(`/admin/shop-orders/${id}/deliver`, formData, multipart),
}

export const productApi = {
  publicList: () => api.get('/products'),
  list:   ()             => api.get('/admin/products'),
  create: (formData)     => api.post('/admin/products', formData, multipart),
  update: (id, formData) => api.post(`/admin/products/${id}`, formData, multipart),
  delete: (id)           => api.delete(`/admin/products/${id}`),
}

// ── Branding (public) + admin profile ─────────────────────────────────────────
export const brandingApi = {
  get: () => api.get('/branding'),
}
export const profileApi = {
  get:    ()           => api.get('/admin/profile'),
  update: (data)       => api.put('/admin/profile', data),
  upload: (kind, file) => { const fd = new FormData(); fd.append('file', file); return api.post(`/admin/profile/${kind}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }) },
  remove: (kind)       => api.delete(`/admin/profile/${kind}`),
}

// ── Auth ────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  changePassword: (data) => api.post('/auth/change-password', data),
}

// ── Admin: Milk Rates ────────────────────────────────────────────────────────
export const milkRateApi = {
  list: () => api.get('/admin/milk-rates'),
  create: (data) => api.post('/admin/milk-rates', data),
}

// ── Admin: Delivery Lines ────────────────────────────────────────────────────
export const lineApi = {
  list: () => api.get('/admin/lines'),
  create: (data) => api.post('/admin/lines', data),
  update: (id, data) => api.put(`/admin/lines/${id}`, data),
  delete: (id) => api.delete(`/admin/lines/${id}`),
}

// ── Admin: Employees ─────────────────────────────────────────────────────────
export const employeeApi = {
  list: (params) => api.get('/admin/employees', { params }),
  create: (data) => api.post('/admin/employees', data),
  get: (id) => api.get(`/admin/employees/${id}`),
  update: (id, data) => api.put(`/admin/employees/${id}`, data),
  delete: (id) => api.delete(`/admin/employees/${id}`),
  toggleStatus: (id) => api.patch(`/admin/employees/${id}/toggle-status`),
}

// ── Admin: Customers ─────────────────────────────────────────────────────────
export const customerApi = {
  list: (params) => api.get('/admin/customers', { params }),
  create: (data) => api.post('/admin/customers', data),
  get: (id) => api.get(`/admin/customers/${id}`),
  update: (id, data) => api.put(`/admin/customers/${id}`, data),
  delete: (id) => api.delete(`/admin/customers/${id}`),
  reassign: (id, data) => api.patch(`/admin/customers/${id}/reassign`, data),
  import: (formData) => api.post('/admin/customers/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
}

// ── Admin: Allocations ───────────────────────────────────────────────────────
export const allocationApi = {
  list: (params) => api.get('/admin/allocations', { params }),
  save: (data) => api.post('/admin/allocations', data),
  updateEntry: (id, data) => api.put(`/admin/allocations/${id}`, data),
  deleteEntry: (id) => api.delete(`/admin/allocations/${id}`),
  status: (params) => api.get('/admin/allocations/distribution-status', { params }),
  bulk: (data) => api.post('/admin/allocations/bulk', data), // same litres for every day in a date range
}

// ── Admin: Billing ───────────────────────────────────────────────────────────
export const billingApi = {
  list: (params) => api.get('/admin/bills', { params }),
  generate: (data) => api.post('/admin/bills/generate', data),
  get: (id) => api.get(`/admin/bills/${id}`),
  adjust: (id, data) => api.patch(`/admin/bills/${id}/adjust`, data),
  recalculate: (id) => api.post(`/admin/bills/${id}/recalculate`),
  send: (id) => api.patch(`/admin/bills/${id}/send`),
  pendingDues: () => api.get('/admin/bills/pending-dues'),
  bulkReminders: (data) => api.post('/admin/bills/bulk-reminders', data),
  // email customers a link to view their invoice
  emailInvoices: (data) => api.post('/admin/bills/email-invoices', data),
  emailInvoice:  (id)   => api.post(`/admin/bills/${id}/email`),
  invoiceLink:   (id)   => api.get(`/admin/bills/${id}/invoice-link`),
}

// ── Public invoice page (opened from the emailed link, no login) ──────────────
export const publicInvoiceApi = {
  get: (token) => api.get(`/invoice/${token}`),
  submitPayment: (token, formData) => api.post(`/invoice/${token}/payment`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
}

// ── Admin: Payments ──────────────────────────────────────────────────────────
export const paymentApi = {
  list: (params) => api.get('/admin/payments', { params }),
  recordCash: (data) => api.post('/admin/payments/cash', data),
  getUpiQr: (billId) => api.get(`/admin/payments/upi-qr/${billId}`),
  verify: (id, data) => api.patch(`/admin/payments/${id}/verify`, data),
  approve: (id, data) => api.patch(`/admin/payments/${id}/approve`, data),
  reject: (id, data) => api.patch(`/admin/payments/${id}/reject`, data),
}

// ── Admin: Milk Return Requests ───────────────────────────────────────────────
export const returnMilkApi = {
  list:    (params) => api.get('/admin/return-requests', { params }),
  report:  (params) => api.get('/admin/return-requests/report', { params }),
  approve: (id, data) => api.patch(`/admin/return-requests/${id}/approve`, data),
  reject:  (id, data) => api.patch(`/admin/return-requests/${id}/reject`, data),
}

// ── Admin: Settings ──────────────────────────────────────────────────────────
export const settingsApi = {
  get:  ()           => api.get('/admin/settings'),
  save: (data)       => api.post('/admin/settings', data),
  test: (channel, target) => api.post('/admin/settings/test', { channel, target }),
  uploadPaymentQr: (formData) => api.post('/admin/settings/payment-qr', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  deletePaymentQr: () => api.delete('/admin/settings/payment-qr'),
}

// ── Payment QR code (readable by any logged-in user) ───────────────────────────
export const paymentQrApi = {
  get: () => api.get('/payment-qr'),
}

// ── Admin: WhatsApp ──────────────────────────────────────────────────────────
export const whatsappApi = {
  sendBill:      (billId) => api.post('/admin/whatsapp/send-bill',      { bill_id: billId }),
  sendReminder:  (billId) => api.post('/admin/whatsapp/send-reminder',  { bill_id: billId }),
  bulkReminders: (month)  => api.post('/admin/whatsapp/bulk-reminders', { month }),
  bulkSendBills: (month)  => api.post('/admin/whatsapp/bulk-send-bills', { month }),
}

// ── Admin: Reports ───────────────────────────────────────────────────────────
export const reportApi = {
  dashboard: () => api.get('/admin/dashboard'),
  deliveries: (params) => api.get('/admin/deliveries', { params }),
  updateDelivery: (id, data) => api.put(`/admin/deliveries/${id}`, data),
  bulkComplete: (ids) => api.post('/admin/deliveries/bulk-complete', { ids }),
  bulkUpdate: (deliveries) => api.post('/admin/deliveries/bulk-update', { deliveries }),
  daily: (params) => api.get('/admin/reports/daily', { params }),
  weekly: (params) => api.get('/admin/reports/weekly', { params }),
  monthly: (params) => api.get('/admin/reports/monthly', { params }),
  employeeReport: (params) => api.get('/admin/reports/employee', { params }),
  customerReport: (params) => api.get('/admin/reports/customer', { params }),
  customerReportAll: (params) => api.get('/admin/reports/customer-all', { params }),
  paymentCollection: (params) => api.get('/admin/reports/payment-collection', { params }),
  deliveryTrend: (params) => api.get('/admin/reports/delivery-trend', { params }),
  revenueTrend: (params) => api.get('/admin/reports/revenue-trend', { params }),
  backup: () => api.post('/admin/backup'),
}

// ── Employee ─────────────────────────────────────────────────────────────────
export const employeePortalApi = {
  allocation:    (params) => api.get('/employee/allocation', { params }),
  summary:       ()       => api.get('/employee/summary'),
  customers:     ()       => api.get('/employee/customers'),
  createCustomer:(data)   => api.post('/employee/customers', data),
  updateCustomer:(id, data) => api.put(`/employee/customers/${id}`, data),
  lines:         ()       => api.get('/employee/lines'),
  markDelivered: (id, data) => api.patch(`/employee/deliveries/${id}/complete`, data),
  markFailed:    (id, data) => api.patch(`/employee/deliveries/${id}/failed`, data),
  updateDelivery:(id, data) => api.put(`/employee/deliveries/${id}`, data),
  returnRequests:     ()     => api.get('/employee/return-requests'),
  createReturnRequest:(data) => api.post('/employee/return-requests', data),
  // extra products (ghee, paneer…) given to a customer — added to their monthly bill
  productSales:       (params) => api.get('/employee/product-sales', { params }),
  addProductSale:     (data)   => api.post('/employee/product-sales', data),
  removeProductSale:  (id)     => api.delete(`/employee/product-sales/${id}`),
  // online (home page shop) orders assigned by the admin
  shopOrders:         (params) => api.get('/employee/shop-orders', { params }),
  deliverShopOrder:   (id, formData) => api.post(`/employee/shop-orders/${id}/deliver`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
}

// ── Admin: Product sales (extra products on a customer's monthly bill) ─────────
export const productSaleApi = {
  list:   (params) => api.get('/admin/product-sales', { params }),
  create: (data)   => api.post('/admin/product-sales', data),
  delete: (id)     => api.delete(`/admin/product-sales/${id}`),
}

// ── Employee Bill Collection ──────────────────────────────────────────────────
export const employeeBillApi = {
  list:    ()             => api.get('/employee/bills'),
  get:     (billId)       => api.get(`/employee/bills/${billId}`),
  collect: (billId, data) => api.post(`/employee/bills/${billId}/collect`, data, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
}

// ── Customer ─────────────────────────────────────────────────────────────────
export const customerPortalApi = {
  dashboard: () => api.get('/customer/dashboard'),
  deliveries: (params) => api.get('/customer/deliveries', { params }),
  bills: (params) => api.get('/customer/bills', { params }),
  billDetail: (id) => api.get(`/customer/bills/${id}`),
  submitPayment: (billId, formData) => api.post(`/customer/bills/${billId}/payments`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  payments: (params) => api.get('/customer/payments', { params }),
  notifications: () => api.get('/customer/notifications'),
  // shop: order products from the customer panel
  shopProfile:    ()     => api.get('/customer/shop-profile'),
  shopOrders:     ()     => api.get('/customer/shop-orders'),
  placeShopOrder: (data) => api.post('/customer/shop-orders', data),
}
