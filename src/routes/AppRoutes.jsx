import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import AdminLayout from '../layouts/AdminLayout.jsx'
import CustomerLayout from '../layouts/CustomerLayout.jsx'
import TableOrderingLayout from '../layouts/TableOrderingLayout.jsx'

const LoginPage = lazy(() => import('../admin/pages/LoginPage.jsx'))
const DashboardPage = lazy(() => import('../admin/pages/DashboardPage.jsx'))
const OrdersPage = lazy(() => import('../admin/pages/OperationsPages.jsx').then((module) => ({ default: module.OrdersPage })))
const KitchenPage = lazy(() => import('../admin/pages/OperationsPages.jsx').then((module) => ({ default: module.KitchenPage })))
const ReceptionPage = lazy(() => import('../admin/pages/OperationsPages.jsx').then((module) => ({ default: module.ReceptionPage })))
const WaiterPage = lazy(() => import('../admin/pages/OperationsPages.jsx').then((module) => ({ default: module.WaiterPage })))
const BillingPage = lazy(() => import('../admin/pages/OperationsPages.jsx').then((module) => ({ default: module.BillingPage })))
const MenuOverviewPage = lazy(() => import('../admin/pages/CatalogPages.jsx').then((module) => ({ default: module.MenuOverviewPage })))
const CategoriesPage = lazy(() => import('../admin/pages/CatalogPages.jsx').then((module) => ({ default: module.CategoriesPage })))
const FoodItemsPage = lazy(() => import('../admin/pages/CatalogPages.jsx').then((module) => ({ default: module.FoodItemsPage })))
const VariantsPage = lazy(() => import('../admin/pages/CatalogPages.jsx').then((module) => ({ default: module.VariantsPage })))
const TablesPage = lazy(() => import('../admin/pages/CatalogPages.jsx').then((module) => ({ default: module.TablesPage })))
const QRCodesPage = lazy(() => import('../admin/pages/CatalogPages.jsx').then((module) => ({ default: module.QRCodesPage })))
const StaffPage = lazy(() => import('../admin/pages/ManagementPages.jsx').then((module) => ({ default: module.StaffPage })))
const ReportsPage = lazy(() => import('../admin/pages/ManagementPages.jsx').then((module) => ({ default: module.ReportsPage })))
const SettingsPage = lazy(() => import('../admin/pages/ManagementPages.jsx').then((module) => ({ default: module.SettingsPage })))
const ProfilePage = lazy(() => import('../admin/pages/ManagementPages.jsx').then((module) => ({ default: module.ProfilePage })))
const MenuPage = lazy(() => import('../customer/pages/MenuPage.jsx'))
const ItemDetailPage = lazy(() => import('../customer/pages/ItemDetailPage.jsx'))
const CartPage = lazy(() => import('../customer/pages/CartPage.jsx'))
const OrderPage = lazy(() => import('../customer/pages/OrderPage.jsx'))
const OrderHistoryPage = lazy(() => import('../customer/pages/OrderHistoryPage.jsx'))
const ServiceRequestsPage = lazy(() => import('../customer/pages/ServiceRequestsPage.jsx'))
const TableOrderPage = lazy(() => import('../customer/pages/TableOrderPage.jsx'))
const TableCheckoutPage = lazy(() => import('../customer/pages/TableCheckoutPage.jsx'))
const TableTrackingPage = lazy(() => import('../customer/pages/TableTrackingPage.jsx'))
const TableItemDetailPage = lazy(() => import('../customer/pages/TableItemDetailPage.jsx'))
const TableOrdersPage = lazy(() => import('../admin/pages/TableOrdersPage.jsx'))
const ReceiptPage = lazy(() => import('../pages/ReceiptPage.jsx'))

export default function AppRoutes() {
  return (
    <Suspense fallback={<div className="app-loading" role="status">Preparing your table…</div>}>
      <Routes>
        <Route path="/" element={<Navigate to="/menu/T05" replace />} />
        <Route element={<CustomerLayout />}>
          <Route path="/menu/:tableId" element={<MenuPage />} />
          <Route path="/menu/:tableId/item/:itemId" element={<ItemDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/order/:orderId" element={<OrderPage />} />
          <Route path="/order-history" element={<OrderHistoryPage />} />
          <Route path="/service-requests" element={<ServiceRequestsPage />} />
        </Route>
        <Route path="/table/:tableToken" element={<TableOrderingLayout />}>
          <Route index element={<TableOrderPage />} />
          <Route path="item/:itemId" element={<TableItemDetailPage />} />
          <Route path="checkout" element={<TableCheckoutPage />} />
          <Route path="track/:orderId" element={<TableTrackingPage />} />
          <Route path="receipt/:orderId" element={<ReceiptPage />} />
        </Route>
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="table-orders" element={<TableOrdersPage />} />
          <Route path="receipts/:orderId" element={<ReceiptPage />} />
          <Route path="menu" element={<MenuOverviewPage />} />
          <Route path="categories" element={<CategoriesPage />} />
          <Route path="food-items" element={<FoodItemsPage />} />
          <Route path="variants" element={<VariantsPage />} />
          <Route path="tables" element={<TablesPage />} />
          <Route path="qr-codes" element={<QRCodesPage />} />
          <Route path="kitchen" element={<KitchenPage />} />
          <Route path="reception" element={<ReceptionPage />} />
          <Route path="waiter" element={<WaiterPage />} />
          <Route path="billing" element={<BillingPage />} />
          <Route path="staff" element={<StaffPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
        </Route>
        <Route path="*" element={<Navigate to="/menu/T05" replace />} />
      </Routes>
    </Suspense>
  )
}
