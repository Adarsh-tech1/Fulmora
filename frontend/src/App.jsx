import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Link, Navigate, Route, Routes } from "react-router-dom";
import { SiteLayout } from "./components/layout/SiteLayout.jsx";
import { HomePage } from "./features/catalog/HomePage.jsx";
import { ProductPage } from "./features/catalog/ProductPage.jsx";
import { AuthPage } from "./features/auth/AuthPages.jsx";
import { AuthProvider, useAuth } from "./features/auth/AuthProvider.jsx";
import { ProfilePage } from "./features/auth/ProfilePage.jsx";
import {
  CreateProjectPage,
  ProjectDetailPage,
  ProjectsPage,
} from "./features/projects/ProjectPages.jsx";
import { CartPage, CheckoutPage } from "./features/cart/CartPages.jsx";
import { OrderDetailPage, OrdersPage } from "./features/orders/OrderPages.jsx";
import { SellerDashboard } from "./features/sellers/SellerDashboard.jsx";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
  },
});
function RoutesView() {
  const { loading } = useAuth();
  if (loading)
    return (
      <div className="grid min-h-screen place-items-center font-display text-xl text-ink">
        Making room for your ideas…
      </div>
    );
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="products/:id" element={<ProductPage />} />
        <Route path="login" element={<AuthPage />} />
        <Route path="register" element={<AuthPage mode="register" />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="projects" element={<ProjectsPage />} />
        <Route path="projects/new" element={<CreateProjectPage />} />
        <Route path="projects/:id" element={<ProjectDetailPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/:id" element={<OrderDetailPage />} />
        <Route path="seller/dashboard" element={<SellerDashboard />} />
        <Route
          path="seller/register"
          element={<Navigate to="/seller/dashboard" replace />}
        />
        <Route
          path="*"
          element={
            <main className="page-shell py-20">
              <h1 className="font-display text-4xl">
                That page is still taking shape.
              </h1>
              <Link to="/" className="mt-4 inline-block text-moss underline">
                Back to home
              </Link>
            </main>
          }
        />
      </Route>
    </Routes>
  );
}
export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <AuthProvider>
          <RoutesView />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
