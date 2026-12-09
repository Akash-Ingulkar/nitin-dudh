import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'

// Landing
import LandingPage from './pages/LandingPage'
import TermsPage from './pages/TermsPage'
import PrivacyPolicyPage from './pages/PrivacyPolicyPage'
import InvoiceView from './pages/InvoiceView'
import { FaviconSync } from './components/common/BrandLogo'
import ProfilePage from './pages/admin/Profile'

// Auth
import LoginPage from './pages/auth/LoginPage'

// Admin
import AdminLayout from './components/admin/AdminLayout'
import AdminDashboard from './pages/admin/Dashboard'
import EmployeesPage from './pages/admin/Employees'
import EmployeeDetail from './pages/admin/EmployeeDetail'
import CustomersPage from './pages/admin/Customers'
import CustomerDetail from './pages/admin/CustomerDetail'
import AllocationPage from './pages/admin/Allocation'
import ReturnRequestsPage from './pages/admin/ReturnRequests'
import TodayDeliveries from './pages/admin/TodayDeliveries'
import MonthDeliveries from './pages/admin/MonthDeliveries'
import BillingPage from './pages/admin/Billing'
import BillDetail from './pages/admin/BillDetail'
import PaymentsPage from './pages/admin/Payments'
import ReportsPage from './pages/admin/Reports'
import SettingsPage from './pages/admin/Settings'
import LinesPage from './pages/admin/Lines'
import LandingPageContent from './pages/admin/LandingPageContent'
import LegalContent from './pages/admin/LegalContent'
import ProductsPage from './pages/admin/Products'
import ProductSalesPage from './pages/admin/ProductSales'

// Employee
import EmployeeLayout from './components/employee/EmployeeLayout'
import EmployeeDashboard from './pages/employee/Dashboard'
import DeliveriesPage from './pages/employee/Deliveries'
import BillCollection from './pages/employee/BillCollection'
import EmployeeCustomers from './pages/employee/Customers'
import RouteMapPage from './pages/employee/RouteMapPage'
import CustomerShop from './pages/customer/Shop'
import EmployeeShopOrders from './pages/employee/ShopOrders'
import OnlineOrders from './pages/admin/OnlineOrders'

// Customer
import CustomerLayout from './components/customer/CustomerLayout'
import CustomerDashboard from './pages/customer/Dashboard'
import CustomerDeliveries from './pages/customer/Deliveries'
import CustomerBills from './pages/customer/Bills'
import CustomerPayments from './pages/customer/Payments'

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-10 w-10 border-b-2 border-orange-600" /></div>
  if (!user) return <Navigate to="/login" replace />
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  return (
    <AuthProvider>
      <FaviconSync />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPolicyPage />} />
        <Route path="/invoice/:token" element={<InvoiceView />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Admin routes */}
        <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="employees" element={<EmployeesPage />} />
          <Route path="employees/:id" element={<EmployeeDetail />} />
          <Route path="customers" element={<CustomersPage />} />
          <Route path="customers/:id" element={<CustomerDetail />} />
          <Route path="allocation" element={<AllocationPage />} />
          <Route path="return-requests" element={<ReturnRequestsPage />} />
          <Route path="today-deliveries" element={<TodayDeliveries />} />
          <Route path="month-deliveries" element={<MonthDeliveries />} />
          <Route path="billing" element={<BillingPage />} />
          <Route path="billing/:id" element={<BillDetail />} />
          <Route path="payments" element={<PaymentsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="lines" element={<LinesPage />} />
          <Route path="products" element={<ProductsPage />} />
          <Route path="online-orders" element={<OnlineOrders />} />
          <Route path="product-sales" element={<ProductSalesPage />} />
          <Route path="landing-page" element={<LandingPageContent />} />
          <Route path="legal-content" element={<LegalContent />} />
        </Route>

        {/* Employee routes */}
        <Route path="/employee" element={<ProtectedRoute allowedRoles={['employee']}><EmployeeLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<EmployeeDashboard />} />
          <Route path="deliveries" element={<DeliveriesPage />} />
          <Route path="customers" element={<EmployeeCustomers />} />
          <Route path="map" element={<RouteMapPage />} />
          <Route path="orders" element={<EmployeeShopOrders />} />
          <Route path="bills" element={<BillCollection />} />
        </Route>

        {/* Customer routes */}
        <Route path="/customer" element={<ProtectedRoute allowedRoles={['customer']}><CustomerLayout /></ProtectedRoute>}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<CustomerDashboard />} />
          <Route path="deliveries" element={<CustomerDeliveries />} />
          <Route path="shop" element={<CustomerShop />} />
          <Route path="bills" element={<CustomerBills />} />
          <Route path="payments" element={<CustomerPayments />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  )
}
