import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Layout } from './components/Layout';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Dashboard } from './pages/Dashboard';
import { Livestock } from './pages/Livestock';
import { LivestockDetail } from './pages/LivestockDetail';
import { IoTDevices } from './pages/IoTDevices';
import { Feeds } from './pages/Feeds';
import { Notifications } from './pages/Notifications';
import { Reports } from './pages/Reports';
import { AdminRoles } from './pages/AdminRoles';
import Marketplace from './pages/Marketplace';
import MarketplaceDetail from './pages/MarketplaceDetail';
import SellerListings from './pages/SellerListings';
import SellerListingForm from './pages/SellerListingForm';
import SellerOrders from './pages/SellerOrders';
import OrderDetail from './pages/OrderDetail';
import AdminPaymentVerification from './pages/AdminPaymentVerification';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Memuat...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-500">Memuat...</div>
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="livestock" element={<Livestock />} />
        <Route path="livestock/:id" element={<LivestockDetail />} />
        <Route path="iot" element={<IoTDevices />} />
        <Route path="feeds" element={<Feeds />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="reports" element={<Reports />} />
        <Route path="admin/roles" element={<AdminRoles />} />

        <Route path="marketplace" element={<Marketplace />} />
        <Route path="marketplace/:id" element={<MarketplaceDetail />} />

        <Route path="seller/listings" element={<SellerListings />} />
        <Route path="seller/listings/create" element={<SellerListingForm />} />
        <Route path="seller/listings/edit/:id" element={<SellerListingForm />} />
        <Route path="seller/orders" element={<SellerOrders />} />

        <Route path="orders/:id" element={<OrderDetail />} />

        <Route path="admin/payments" element={<AdminPaymentVerification />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
