import { useEffect, useState } from 'react';
import { api as axios } from "../../api/client.js";
import PageIntro from "../../components/Public/PageIntro";
import { FaCalendarCheck, FaClock, FaUsers } from "react-icons/fa6";
import { Link } from "react-router-dom";

const BookTable = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    date: '',
    guests: '',
  });
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [rules, setRules] = useState(null);
  const [day, setDay] = useState("");
  const [slots, setSlots] = useState([]);
  const [slotError, setSlotError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    axios.get("/api/bookings/availability", { signal: controller.signal }).then(({ data }) => setRules(data))
      .catch(() => { if (!controller.signal.aborted) setSlotError("Unable to load booking settings. Please reload."); });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    if (!rules?.enabled || !day) return;
    const controller = new AbortController();
    axios.get("/api/bookings/availability", { params: { day }, signal: controller.signal })
      .then(({ data }) => setSlots(data.slots))
      .catch(() => { if (!controller.signal.aborted) setSlotError("Unable to load available times."); });
    return () => controller.abort();
  }, [rules, day]);
  const minDateTime = new Date(
    Date.now() - new Date().getTimezoneOffset() * 60000
  ).toISOString().slice(0, 16);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prevState) => ({ ...prevState, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setIsSubmitting(true);
    try {
      await axios.post('/api/bookings', {
        ...formData,
        date: rules?.enabled ? formData.date : new Date(formData.date).toISOString(),
      });
      setFormData({
        name: '',
        email: '',
        phone: '',
        date: '',
        guests: '',
      });
      setMessage('Your booking request has been received.');
      setDay(""); setSlots([]);
    } catch (error) {
      setMessage(error.response?.data?.message || error.response?.data?.error || 'Unable to submit your booking. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };



  return (
    <div>
      <PageIntro eyebrow="Plan your visit" title="Book a table">Choose a date and tell us about your group.</PageIntro>
      <div className="public-wrap public-section public-form-layout public-booking">
        <aside className="public-info-card"><span className="public-icon"><FaCalendarCheck /></span>
          <h2>Your café visit</h2><p>Send a reservation request for your preferred date and time.</p>
        <div><FaClock /> {rules?.enabled ? `Times shown in ${rules.timeZone}` : "Choose your preferred time"}</div><div><FaUsers /> Tell us how many guests are coming</div>
          {!sessionStorage.getItem("authToken") && <p><Link to="/login" className="text-link">Sign in</Link> to track your reservation in your account.</p>}
        </aside>
        <div className="public-form-card">
          <p className="public-eyebrow">Reservation request</p>
          <h2 className="mb-6">Guest details</h2>
          {message && <p role="status" className="public-form-status">{message}</p>}
          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label htmlFor="name" className="block text-gray-700 mb-2">
                Name
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-indigo-500"
                placeholder="Enter your name"
                required
              />
            </div>

            <div className="mb-4">
              <label htmlFor="email" className="block text-gray-700 mb-2">
                Email
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-indigo-500"
                placeholder="Enter your email"
                required
              />
            </div>

            <div className="mb-4">
              <label htmlFor="phone" className="block text-gray-700 mb-2">
                Phone
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-indigo-500"
                placeholder="Enter your phone number"
                required
              />
            </div>

            {rules?.enabled ? <div className="mb-4 space-y-2">
              <label className="block">Café date
                <input className="w-full border rounded-lg p-2" type="date" required value={day}
                  onChange={(event) => { setDay(event.target.value); setSlots([]); setSlotError("");
                    setFormData(previous => ({ ...previous, date: "" })); }} />
              </label>
              <label className="block">Available time
                <select className="w-full border rounded-lg p-2" required name="date" value={formData.date} onChange={handleChange}>
                  <option value="">Choose a time</option>
                  {slots.filter(slot => slot.remaining > 0).map(slot => <option key={slot.date} value={slot.date}>
                    {new Intl.DateTimeFormat(undefined, { timeZone: rules.timeZone, hour: "numeric", minute: "2-digit" }).format(new Date(slot.date))}
                    { ` · ${slot.remaining} places` }
                  </option>)}
                </select>
              </label>
              {day && slots.length === 0 && <p>No times available for this date, or times are loading.</p>}
            </div> : <div className="mb-4">
              <label htmlFor="date" className="block text-gray-700 mb-2">
                Date
              </label>
              <input
                type="datetime-local"
                id="date"
                name="date"
                min={minDateTime}
                value={formData.date}
                onChange={handleChange}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-indigo-500"
                required
              />
            </div>}

            <div className="mb-6">
              <label htmlFor="guests" className="block text-gray-700 mb-2">
                Number of Guests
              </label>
              <input
                type="number"
                id="guests"
                name="guests"
                min="1"
                max={rules?.maxPartySize || 100}
                step="1"
                value={formData.guests}
                onChange={handleChange}
                className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:border-indigo-500"
                placeholder="Enter number of guests"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || !rules}
              className="public-button"
            >
              {isSubmitting ? 'Submitting...' : 'Book Table'}
            </button>
            {slotError && <p role="alert">{slotError}</p>}
          </form>
        </div>
      </div>
    </div>
  );
};

export default BookTable;
