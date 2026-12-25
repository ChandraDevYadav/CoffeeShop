import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { FaArrowUpRightFromSquare, FaChartLine, FaLayerGroup, FaMugHot, FaUser, FaBars, FaXmark, FaChevronDown, FaReceipt, FaHeart, FaBoxesStacked } from "react-icons/fa6";
import { exploreLinks } from "../../Public/customerLinks";
import NavbarCart from "../../Cart/NavbarCart";
import NotificationBell from "../../Customer/NotificationBell";
import { useCustomer } from "../../Customer/customerContext";

const links = [["Home", "/"], ["Menu", "/menu"], ["About", "/about"], ["Blog", "/blogs"], ["Contact", "/contact"]];

const Navbar = () => {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { favorites } = useCustomer();
  const [open, setOpen] = useState(false);
  const [account, setAccount] = useState(false);
  const [more, setMore] = useState(false);
  const [, setSessionVersion] = useState(0);
  const moreRef = useRef(null);
  const accountRef = useRef(null);
  let user = null;
  try { user = JSON.parse(sessionStorage.getItem("authUser") || "null"); } catch { /* Invalid session */ }
  const signedIn = Boolean(sessionStorage.getItem("authToken") && user);
  const owner = signedIn && ["admin", "partner"].includes(user.role);
  const workspace = ["/dashboard", "/manage", "/all-booking", "/orders", "/campaigns", "/reviews", "/inventory"].includes(pathname);

  useEffect(() => { setOpen(false); setAccount(false); setMore(false); }, [pathname]);
  useEffect(() => {
    const refresh = () => setSessionVersion((value) => value + 1);
    window.addEventListener("session-updated", refresh);
    return () => window.removeEventListener("session-updated", refresh);
  }, []);
  useEffect(() => {
    if (!more) return;
    const outside = (event) => { if (!moreRef.current?.contains(event.target)) setMore(false); };
    const escape = (event) => { if (event.key === "Escape") setMore(false); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [more]);
  useEffect(() => {
    if (!account) return;
    const outside = event => { if (!accountRef.current?.contains(event.target)) setAccount(false); };
    const escape = event => { if (event.key === "Escape") setAccount(false); };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [account]);
  const logout = () => {
    sessionStorage.removeItem("authToken");
    sessionStorage.removeItem("authUser");
    window.dispatchEvent(new Event("session-updated"));
    setAccount(false); setOpen(false);
    navigate("/login");
  };

  if (workspace) return <nav className="workspace-nav" aria-label="Workspace navigation">
    <Link to="/dashboard" className="ws-nav-brand"><span className="ws-brand-mark"><FaMugHot /></span> Sip Coffee</Link>
    <div className="ws-nav-links">
      <Link to="/dashboard" className="ws-nav-link inline-flex items-center gap-2" aria-current={pathname === "/dashboard" ? "page" : undefined}><FaChartLine /> Dashboard</Link>
      <Link to="/manage" className="ws-nav-link inline-flex items-center gap-2" aria-current={pathname === "/manage" || pathname === "/all-booking" ? "page" : undefined}><FaLayerGroup /> Records</Link>
      <Link to="/orders" className="ws-nav-link inline-flex items-center gap-2" aria-current={pathname === "/orders" ? "page" : undefined}><FaReceipt /> Orders</Link>
      <Link to="/inventory" className="ws-nav-link inline-flex items-center gap-2" aria-current={pathname === "/inventory" ? "page" : undefined}><FaBoxesStacked /> Inventory</Link>
      <Link to="/" className="ws-nav-link inline-flex items-center gap-2"><FaArrowUpRightFromSquare /> Public site</Link>
    </div>
    <div className="relative" ref={accountRef}>
      <button className="ws-nav-link" aria-label="Account menu" aria-expanded={account} onClick={() => setAccount(!account)}><FaUser /></button>
      {account && <div className="ws-account-menu"><button className="w-full rounded-lg px-3 py-2 text-left font-semibold" onClick={logout}>Sign out</button></div>}
    </div>
  </nav>;

  return <nav className="public-nav" aria-label="Main navigation">
    <div className="public-nav-inner">
      <Link to="/" className="public-brand"><span className="public-brand-mark"><FaMugHot aria-hidden="true" /></span><span>Sip Coffee</span></Link>
      <div className={`public-nav-content ${open ? "is-open" : ""}`}>
        <div className="public-nav-links">
          {links.map(([label, path]) => <NavLink key={path} to={path} end={path === "/"}
            onClick={() => setOpen(false)}>{label}</NavLink>)}
          <div className="public-more" ref={moreRef}>
            <button type="button" aria-expanded={more} aria-controls="explore-navigation"
              className={exploreLinks.some((item) => item.path === pathname) ? "is-active" : ""}
              onClick={() => setMore(!more)}>More <FaChevronDown aria-hidden="true" /></button>
            {more && <div id="explore-navigation" className="public-more-menu">
              {exploreLinks.map(({ label, path }) => <NavLink key={path} to={path}
                onClick={() => { setMore(false); setOpen(false); }}>{label}</NavLink>)}
            </div>}
          </div>
        </div>
        <div className="public-nav-actions">
          <Link to="/booktable" className="public-button" onClick={() => setOpen(false)}>Book a table</Link>
          <NavbarCart />
          <Link to="/favorites" className="nav-cart-trigger" aria-label={`Favorites, ${favorites.length} saved`}>
            <FaHeart aria-hidden="true" />{favorites.length > 0 && <span className="nav-cart-badge">{favorites.length}</span>}</Link>
          <NotificationBell />
          <div className="public-account" ref={accountRef}>
            <button className="public-account-toggle" aria-label="Account menu" aria-expanded={account} onClick={() => setAccount(!account)}><FaUser /></button>
            {account && <div className="public-account-menu">
              {signedIn ? <><p>{user.name || "Your account"}</p>
              <Link to="/profile" onClick={() => setAccount(false)}>My profile</Link>
              <Link to="/activity" onClick={() => setAccount(false)}>My bookings and orders</Link>
              <Link to="/rewards" onClick={() => setAccount(false)}>Loyalty rewards</Link>
              {owner && <Link to="/dashboard" onClick={() => setAccount(false)}>Management dashboard</Link>}
              <button onClick={logout}>Sign out</button></> : <><p>Your account</p>
                <Link to="/login">Sign in</Link><Link to="/register">Create account</Link></>}
            </div>}
          </div>
        </div>
      </div>
      <button className="public-menu-toggle" aria-label={open ? "Close navigation" : "Open navigation"}
        aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <FaXmark /> : <FaBars />}</button>
    </div>
  </nav>;
};

export default Navbar;
