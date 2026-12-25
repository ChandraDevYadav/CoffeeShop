import { useCallback, useEffect, useState } from "react";
import { api as axios } from "../../api/client.js";
import { FaArrowRight, FaCalendarCheck, FaEnvelope, FaLayerGroup, FaMugHot, FaNewspaper } from "react-icons/fa6";
import { Link } from "react-router-dom";
import WorkspaceHero from "../../components/Workspace/WorkspaceHero";
import Insights from "./Insights";

const API_URL = "/api/dashboard/summary";

const formatBookingDate = (date) =>
  new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));

const Dashboard = () => {
  const [dashboard, setDashboard] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage("");

    try {
      const response = await axios.get(API_URL, {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem("authToken")}`,
        },
      });
      setDashboard(response.data);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.message || "Unable to load dashboard data."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const user = JSON.parse(sessionStorage.getItem("authUser") || "{}");
  const stats = dashboard?.stats;
  const statCards = [
    {
      label: "Upcoming bookings",
      value: stats?.upcomingBookings,
      icon: <FaCalendarCheck />,
      color: "bg-[#f4e5dc] text-[#7b4532]",
    },
    {
      label: "Total bookings",
      value: stats?.totalBookings,
      icon: <FaCalendarCheck />,
      color: "bg-[#e6edf2] text-[#38566c]",
    },
    {
      label: "Available menu items",
      value: stats?.availableMenuItems,
      icon: <FaMugHot />,
      color: "bg-[#e8eee1] text-[#526c3c]",
    },
    {
      label: "Published posts",
      value: stats?.publishedPosts,
      icon: <FaNewspaper />,
      color: "bg-[#eee8f3] text-[#69517a]",
    },
    {
      label: "Customer messages",
      value: stats?.customerMessages,
      icon: <FaEnvelope />,
      color: "bg-[#f4edda] text-[#876b25]",
    },
  ];

  return (
    <main className="workspace">
      <div className="workspace-inner">
        <WorkspaceHero eyebrow="Sip Coffee · Owner workspace" title={`Welcome, ${user.name || "Owner"}`}>
          Here&apos;s what&apos;s happening at your café today.
        </WorkspaceHero>
        <div className="my-6 flex flex-wrap items-center justify-between gap-3">
          <div><p className="ws-section-label">Overview</p><h2 className="ws-panel-title">Café at a glance</h2></div>
          <Link to="/manage" className="ws-button ws-primary"><FaLayerGroup aria-hidden="true" /> Manage records</Link>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-6 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800 sm:flex-row sm:items-center sm:justify-between"
          >
            <p>{errorMessage}</p>
            <button
              type="button"
              onClick={loadDashboard}
              className="w-fit font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        <section
          aria-label="Cafe overview"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5"
        >
          {statCards.map((card) => (
            <article
              key={card.label}
              className="ws-panel ws-stat p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-[#746b64]">{card.label}</p>
                <span className={`rounded-xl p-3 ${card.color}`} aria-hidden="true">
                  {card.icon}
                </span>
              </div>
              <p className="mt-5 text-3xl font-bold text-[#29231f]">
                {isLoading ? "—" : card.value ?? 0}
              </p>
            </article>
          ))}
        </section>

        <section className="ws-panel mt-8 p-5 sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="ws-section-label">Reservations</p>
              <h2 className="ws-panel-title">Next bookings</h2>
              <p className="mt-1 text-sm text-[#746b64]">
                The next reservations on your calendar
              </p>
            </div>
            <Link
              to="/all-booking"
              className="text-sm font-semibold text-[#7b4532] hover:underline"
            >
              Manage all bookings
            </Link>
          </div>

          {isLoading ? (
            <p className="py-8 text-center text-[#746b64]" role="status">
              Loading dashboard…
            </p>
          ) : dashboard?.nextBookings?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[32rem] text-left">
                <thead>
                  <tr className="border-b border-[#eee9e3] text-sm text-[#746b64]">
                    <th className="pb-3 font-medium">Guest</th>
                    <th className="pb-3 font-medium">Date and time</th>
                    <th className="pb-3 text-right font-medium">Guests</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.nextBookings.map((booking) => (
                    <tr
                      key={booking._id}
                      className="border-b border-[#f1ede8] last:border-0"
                    >
                      <td className="py-4 font-semibold text-[#342d28]">
                        {booking.name}
                      </td>
                      <td className="py-4 text-[#625a54]">
                        {formatBookingDate(booking.date)}
                      </td>
                      <td className="py-4 text-right text-[#625a54]">
                        {booking.guests}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="rounded-xl bg-[#faf8f5] px-4 py-8 text-center text-[#746b64]">
              No upcoming bookings yet. New reservations will appear here.
            </p>
          )}
        </section>

        <Insights />
        <section className="mt-8">
          <p className="ws-section-label">Workspace</p>
          <h2 className="ws-panel-title mb-4">Quick access</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[
            { label: "Manage all records", to: "/manage" },
            { label: "Manage bookings", to: "/manage?collection=bookings" },
            { label: "Manage pickup orders", to: "/orders" },
            { label: "Manage coffee reviews", to: "/reviews" },
            { label: "Manage coffees", to: "/manage?collection=coffees" },
            { label: "Manage blogs", to: "/manage?collection=blogs" },
            { label: "Manage messages", to: "/manage?collection=messages" },
            ...(user.role === "admin" ? [{ label: "Manage users", to: "/manage?collection=users" }] : []),
            ...(user.role === "admin" ? [{ label: "Newsletter campaigns", to: "/campaigns" }] : []),
            { label: "Preview the menu", to: "/menu" },
            { label: "Read the blog", to: "/blogs" },
            { label: "View the public site", to: "/" },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="ws-panel ws-quick flex items-center justify-between gap-3 p-5 font-semibold text-[#49382f]"
            >
              {item.label} <FaArrowRight className="text-[#9c6243]" aria-hidden="true" />
            </Link>
          ))}
          </div>
        </section>
      </div>
    </main>
  );
};

export default Dashboard;
