import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Home from './pages/Home/Home';
// import BlogDetail from './pages/BlogDetail/BlogDetail';
import Contact from './pages/Contact/Contact';
import Faq from './pages/Faq/Faq';
import Gallery from './pages/Gallery/Gallery';
import Shop from './pages/Shop/Shop';
import Team from './pages/Team/Team';
import About from './pages/About/About';
import Service from './pages/Service/Service';
import ServiceDetail from './pages/ServiceDetail/ServiceDetail';
import Menu from './pages/Menu/Menu';
import SoNavbar from './components/Header/SocialNav/SocialNav';
import Navbar from './components/Header/Navbar/Navbar';
import Footer from './components/Footer/Footer';
import BookTable from './pages/BookTable/BookTable';
import CreateCoffee from './pages/Coffee/CreateCoffee';
import UpdateCoffee from './pages/Coffee/UpdateCoffee';
import ListCoffees from './pages/Coffee/ListCoffees';
import AllBookings from './pages/AllBookings';
import BlogsPage from './pages/Blog/BlogsPage';
import BlogList from './components/Blog/BlogList';
import BlogDetail from './pages/Blog/BlogDetail';
import Register from './pages/Authentication/Register';
import Login from './pages/Authentication/Login';
import ResetPassword from './pages/Authentication/ResetPassword';
import OwnerRoute from './components/Auth/OwnerRoute';
import Dashboard from './pages/Dashboard/Dashboard';
import Management from './pages/Management/Management';
import CartPage from './pages/Shop/CartPage';
import CoffeeDetail from './pages/Shop/CoffeeDetail';
import Orders from './pages/Orders/Orders';
import Profile from './pages/Authentication/Profile';
import Activity from './pages/Authentication/Activity';
import NewsletterUnsubscribe from './pages/Authentication/NewsletterUnsubscribe';
import CheckoutResult from './pages/Shop/CheckoutResult';
import GatewayResult from './pages/Shop/GatewayResult';
import NewsletterConfirm from './pages/Authentication/NewsletterConfirm';
import Campaigns from './pages/Dashboard/Campaigns';
import Reviews from './pages/Dashboard/Reviews';
import Inventory from './pages/Dashboard/Inventory';
import CustomerCollections from './pages/Customer/CustomerCollections';
import Rewards from './pages/Customer/Rewards';
import CompareBar from './components/Customer/CompareBar';

function App() {
  const { pathname } = useLocation();
  const workspace = ["/dashboard", "/manage", "/all-booking", "/orders", "/campaigns", "/reviews", "/inventory"].includes(pathname);
  const auth = ["/login", "/register", "/reset-password"].includes(pathname);
  return (
    <div className={workspace ? undefined : "public-site"}>
      {!workspace && <SoNavbar />}
      <Navbar />
      <div className={auth ? "auth-view" : undefined}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/service" element={<Service />} />
        <Route path="/servicedetail" element={<Navigate to="/service" replace />} />
        <Route path="/servicedetail/:slug" element={<ServiceDetail />} />
        <Route path="/blog" element={<BlogList />} />
        {/* <Route path="/blogdetail" element={<BlogDetail />} /> */}
        {/* Fallback route for undefined paths */}
        <Route path="/contact" element={<Contact />} />
        <Route path="/faq" element={<Faq />} />
        <Route path="/gallery" element={<Gallery />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/shop/:id" element={<CoffeeDetail />} />
        <Route path="/shopdetail" element={<Navigate to="/shop" replace />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/favorites" element={<CustomerCollections mode="favorites" />} />
        <Route path="/compare" element={<CustomerCollections mode="compare" />} />
        <Route path="/rewards" element={<Rewards />} />
        <Route path="/checkout/result" element={<CheckoutResult />} />
        <Route path="/checkout/gateway/:provider/:order" element={<GatewayResult />} />
        <Route path="/team" element={<Team />} />
        <Route path="/menu" element={<Menu />} />
        <Route path="/booktable" element={<BookTable />} />
        <Route element={<OwnerRoute />}>
          <Route path="/create-coffee" element={<CreateCoffee />} />
          <Route path="/update-coffee/:id" element={<UpdateCoffee />} />
          <Route path="/coffees" element={<ListCoffees />} />
          <Route path="/blog-create" element={<BlogsPage />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/manage" element={<Management />} />
          <Route path="/all-booking" element={<AllBookings />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/campaigns" element={<Campaigns />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/inventory" element={<Inventory />} />
        </Route>
        <Route path="/blogs" element={<BlogList />} />
        <Route path="/blogs/:id" element={<BlogDetail />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/activity" element={<Activity />} />
        <Route path="/newsletter/unsubscribe" element={<NewsletterUnsubscribe />} />
        <Route path="/newsletter/confirm" element={<NewsletterConfirm />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="*" element={<div className="public-wrap public-section"><h1>Page not found</h1>
          <a href="/" className="text-link">Return home</a></div>} />
      </Routes>
      </div>
      {workspace ? <footer className="ws-footer">Sip Coffee · Management workspace</footer> : <Footer />}
      {!workspace && <CompareBar />}
    </div>
  );
}

export default App;
