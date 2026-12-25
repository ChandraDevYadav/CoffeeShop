import { useState } from "react";
import { Link } from "react-router-dom";
import { FaArrowRight, FaMagnifyingGlass, FaPlus } from "react-icons/fa6";
import PageIntro from "../../components/Public/PageIntro";
import ExploreCards from "../../components/Public/ExploreCards";

const sections = [
  { title: "Visiting the café", questions: [
    ["How do I book a table?", "Use the booking form to send your preferred date, time and guest count. You can review your reservation status in My bookings and orders when signed in.", "/booktable", "Book a table"],
    ["Can I change my reservation?", "Contact the café with your booking details. If you need a different time or party size, submit a new request.", "/contact", "Contact the café"],
  ] },
  { title: "Coffee and orders", questions: [
    ["Where can I see the coffee menu?", "Browse the menu to explore coffees, prices and styles. Search or filter by temperature, roast and format.", "/menu", "View menu"],
    ["Can I order coffee for pickup?", "Add available coffees to your cart, choose your fulfillment and payment options, and submit your order. Available payment methods are shown at checkout.", "/shop", "Visit the shop"],
    ["Where can I see my order status?", "Sign in and open My bookings and orders to view your order timeline and payment status.", "/activity", "View my activity"],
  ] },
  { title: "Account and updates", questions: [
    ["How do I reset my password?", "Request a reset link using the email address on your account. Follow the link in the email if password recovery is configured.", "/reset-password", "Reset password"],
    ["How do I receive café updates?", "Subscribe using the email form on the homepage and follow the confirmation link sent to your inbox.", "/", "Go to homepage"],
    ["How can I contact the café?", "Send our team a question through the contact form. Include the subject and any relevant booking or order details.", "/contact", "Contact us"],
  ] },
];

const Faq = () => {
  const [query, setQuery] = useState("");
  const matches = sections.map(section => ({ ...section, questions: section.questions.filter(([q, a]) =>
    `${section.title} ${q} ${a}`.toLowerCase().includes(query.trim().toLowerCase())) })).filter(section => section.questions.length);
  return <main className="editorial-page">
    <PageIntro eyebrow="Help center" title="Frequently asked questions">Find answers about visits, coffee orders and your account.</PageIntro>
    <div className="public-wrap public-section">
      <label className="catalog-search faq-search"><FaMagnifyingGlass aria-hidden="true" />
        <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search questions…" aria-label="Search questions" /></label>
      {!matches.length && <p className="public-empty">No questions match your search. <button className="text-link" onClick={() => setQuery("")}>Clear search</button></p>}
      <div className="faq-columns">{matches.map(section => <section key={section.title} className="faq-list">
        <h2 className="faq-category-title">{section.title}</h2>
        {section.questions.map(([question, answer, path, link]) => <details key={question}>
          <summary>{question}<FaPlus aria-hidden="true" /></summary><p>{answer}</p>
          <Link to={path} className="text-link">{link} <FaArrowRight /></Link>
        </details>)}
      </section>)}</div>
      <section className="editorial-visit"><div><p className="public-eyebrow">Need more help?</p><h2>Talk to the café.</h2>
        <p>Send a message about your visit, menu or account.</p></div>
        <Link to="/contact" className="public-button">Contact us <FaArrowRight /></Link></section>
      <ExploreCards paths={["/menu", "/booktable", "/blogs"]} />
    </div>
  </main>;
};

export default Faq;
