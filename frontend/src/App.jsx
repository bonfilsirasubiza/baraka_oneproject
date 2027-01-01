import { Component, lazy, Suspense, useEffect } from "react";
import { Link, Route, Routes, useLocation } from "react-router-dom";
import Layout from "./components/Layout";
import { ErrorState, Loading } from "./components/ui";
import { AccountShellSkeleton } from "./components/PageSkeletons";
import FirstVisitSplash from "./components/FirstVisitSplash";
import { Protected } from "./lib/auth";

const Home = lazy(() => import("./pages/Home"));
const Shop = lazy(() => import("./pages/Shop").then((m) => ({ default: m.Shop })));
const Wishlist = lazy(() => import("./pages/Wishlist").then((m) => ({ default: m.Wishlist })));
const Compare = lazy(() => import("./pages/Compare").then((m) => ({ default: m.Compare })));
const Promotions = lazy(() => import("./pages/Promotions").then((m) => ({ default: m.Promotions })));
const Product = lazy(() => import("./pages/Product"));
const Category = lazy(() => import("./pages/Category"));
const Cart = lazy(() => import("./pages/Cart").then((m) => ({ default: m.Cart })));
const Checkout = lazy(() => import("./pages/Checkout").then((m) => ({ default: m.Checkout })));
const OrderDetail = lazy(() => import("./pages/OrderDetail").then((m) => ({ default: m.OrderDetail })));
const RequestDetail = lazy(() => import("./pages/RequestDetail").then((m) => ({ default: m.RequestDetail })));
const Services = lazy(() => import("./pages/Services").then((m) => ({ default: m.Services })));
const Support = lazy(() => import("./pages/Support").then((m) => ({ default: m.Support })));
const Login = lazy(() => import("./pages/Login").then((m) => ({ default: m.Login })));
const Register = lazy(() => import("./pages/Register").then((m) => ({ default: m.Register })));
const Forgot = lazy(() => import("./pages/Forgot").then((m) => ({ default: m.Forgot })));
const Reset = lazy(() => import("./pages/Reset").then((m) => ({ default: m.Reset })));
const Verify = lazy(() => import("./pages/Verify").then((m) => ({ default: m.Verify })));
const VerifyEmail = lazy(() => import("./pages/VerifyEmail").then((m) => ({ default: m.VerifyEmail })));
const Faq = lazy(() => import("./pages/Faq").then((m) => ({ default: m.Faq })));
const Returns = lazy(() => import("./pages/Returns").then((m) => ({ default: m.Returns })));
const Privacy = lazy(() => import("./pages/Privacy").then((m) => ({ default: m.Privacy })));
const Terms = lazy(() => import("./pages/Terms").then((m) => ({ default: m.Terms })));
const Contact = lazy(() => import("./pages/Contact").then((m) => ({ default: m.Contact })));
const About = lazy(() => import("./pages/About").then((m) => ({ default: m.About })));
const DeliveryDashboard = lazy(() => import("./pages/delivery/DeliveryDashboard"));
const AdminLayout = lazy(() => import("./pages/admin/AdminLayout"));
const CustomerDashboard = lazy(() => import("./pages/dashboard/CustomerDashboard"));

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="page-wrap py-16">
        <ErrorState message="Something went wrong on this page." retry={() => window.location.reload()} />
        <p className="text-center text-sm"><Link className="link" to="/">Return to the home page</Link></p>
      </div>
    );
  }
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function NotFound() {
  return (
    <div className="py-10 text-center">
      <p className="text-6xl font-black text-brand/25">404</p>
      <h1 className="h1 mt-2">Page not found</h1>
      <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">The page you are looking for does not exist or has moved. Try the shop or go back home.</p>
      <div className="mt-5 flex justify-center gap-2"><Link to="/" className="btn-primary">Go home</Link><Link to="/shop" className="btn-outline">Browse shop</Link></div>
    </div>
  );
}

const guard = (element, props) => <Protected {...props}>{element}</Protected>;

/** Fallback for routes outside the site layout (auth, dashboard). */
function AppFallback() {
  const { pathname } = useLocation();
  if (pathname === "/account" || pathname.startsWith("/admin") || pathname === "/delivery") return <AccountShellSkeleton />;
  return <div className="page-wrap py-16"><Loading /></div>;
}

export default function App() {
  return (
    <Boundary>
      <FirstVisitSplash />
      <ScrollTop />
      <Suspense fallback={<AppFallback />}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="shop" element={<Shop />} />
            <Route path="product/:id" element={<Product />} />
          <Route path="category/:slug" element={<Category />} />
            <Route path="cart" element={<Cart />} />
            <Route path="checkout" element={guard(<Checkout />)} />
            <Route path="promotions" element={<Promotions />} />
            <Route path="compare" element={<Compare />} />
            <Route path="services" element={<Services />} />
            <Route path="support" element={<Support />} />
            <Route path="faq" element={<Faq />} />
            <Route path="returns" element={<Returns />} />
            <Route path="privacy" element={<Privacy />} />
            <Route path="terms" element={<Terms />} />
            <Route path="contact" element={<Contact />} />
            <Route path="about" element={<About />} />
            <Route path="wishlist" element={guard(<Wishlist />)} />
            <Route path="orders/:id" element={guard(<OrderDetail />)} />
            <Route path="requests/:id" element={guard(<RequestDetail />)} />
            <Route path="*" element={<NotFound />} />
          </Route>
          {/* Auth pages are full pages with no site header, footer or side panel. */}
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="forgot" element={<Forgot />} />
          <Route path="reset" element={<Reset />} />
          <Route path="verify" element={<Verify />} />
          <Route path="verify-email" element={<VerifyEmail />} />
          {/* Dashboard pages have their own frame: no landing page navbar or footer. */}
          <Route path="account" element={guard(<CustomerDashboard />)} />
          <Route path="delivery" element={<Protected permission="DELIVERY_EXECUTE"><DeliveryDashboard /></Protected>} />
          <Route path="admin/*" element={guard(<AdminLayout />, { staff: true })} />
        </Routes>
      </Suspense>
    </Boundary>
  );
}
