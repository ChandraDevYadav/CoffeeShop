import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FaArrowLeft, FaCalendarCheck, FaEnvelope, FaLayerGroup, FaMugHot, FaNewspaper, FaPaperPlane,
  FaPen, FaPlus, FaTrashCan, FaUsers, FaMagnifyingGlass } from "react-icons/fa6";
import { api } from "../../api/client";
import WorkspaceHero from "../../components/Workspace/WorkspaceHero";
import { collections, formPayload, localDateValue, makeForm } from "./fields";
import { ImageDialog, ImageThumbnails } from "./RecordImages";
import { imageSource, imageValues } from "../../utils/imageUtils";
import Pagination from "../../components/Public/Pagination";

const primary = "ws-button ws-primary";
const secondary = "ws-button ws-secondary";
const input = "ws-input mt-1";
const collectionIcons = { blogs: FaNewspaper, bookings: FaCalendarCheck, coffees: FaMugHot, messages: FaEnvelope, users: FaUsers, subscribers: FaPaperPlane };
const collectionDescriptions = { blogs: "Editorial", bookings: "Reservations", coffees: "Menu", messages: "Inbox", users: "Access", subscribers: "Newsletter" };

const isAdmin = () => {
  try { return JSON.parse(sessionStorage.getItem("authUser") || "null")?.role === "admin"; }
  catch { return false; }
};

const Management = () => {
  const [params, setParams] = useSearchParams();
  const admin = isAdmin();
  const keys = Object.keys(collections).filter((key) => !["users", "subscribers"].includes(key) || admin);
  const requested = params.get("collection");
  const collection = keys.includes(requested) ? requested : "blogs";
  const definition = collections[collection];
  const [records, setRecords] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editor, setEditor] = useState(null);
  const [form, setForm] = useState({});
  const [preview, setPreview] = useState(null);
  const [pendingImages, setPendingImages] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get(`/api/manage/${collection}`, { params: { page, search } });
      setRecords(data.records);
      setTotal(data.total);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load records. Sign in again if your session expired.");
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [collection, page, search]);

  useEffect(() => { load(); }, [load]);

  const switchCollection = (key) => {
    setEditor(null);
    setRecords([]);
    setPage(1);
    setSearch("");
    setSearchInput("");
    setNotice("");
    setParams({ collection: key });
  };

  const openNew = () => {
    setError(""); setNotice("");
    setForm(makeForm(definition.fields));
    setEditor({ id: null });
  };

  const openRecord = async (id) => {
    setBusy(true); setError(""); setNotice("");
    try {
      const { data } = await api.get(`/api/manage/${collection}/${id}`);
      setForm(makeForm(definition.fields, data));
      setEditor({ id, record: data });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load record.");
    } finally { setBusy(false); }
  };

  const change = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));

  const uploadFiles = async (key, files, multiple) => {
    if (!files?.length) return;
    const localPreviews = Array.from(files, (file) => URL.createObjectURL(file));
    setPendingImages((previous) => ({ ...previous, [key]: localPreviews }));
    setBusy(true); setError("");
    try {
      const names = [];
      for (const file of Array.from(files)) {
        const body = new FormData();
        body.append("image", file);
        const { data } = await api.post(`/api/manage/${collection}/image`, body);
        names.push(data.filename);
      }
      setForm((previous) => ({
        ...previous,
        [key]: multiple ? [previous[key], ...names].filter(Boolean).join("\n") : names[0],
      }));
      setPreview((current) => {
        const index = localPreviews.indexOf(current?.src);
        return index < 0 ? current : { ...current, src: imageSource(collection, names[index]) };
      });
      setNotice("Image uploaded. Save the record to attach it.");
    } catch (err) {
      setPreview((current) => localPreviews.includes(current?.src) ? null : current);
      setError(err.response?.data?.message || "Image upload failed. Use JPEG or PNG under 5 MB.");
    } finally {
      localPreviews.forEach((url) => URL.revokeObjectURL(url));
      setPendingImages((previous) => ({ ...previous, [key]: [] }));
      setBusy(false);
    }
  };

  const save = async (event) => {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const payload = formPayload(definition.fields, form, Boolean(editor.id));
      if (editor.id && editor.record) {
        for (const field of definition.fields.filter((item) => item.type === "date")) {
          if (localDateValue(editor.record[field.key]) === form[field.key] && editor.record[field.key]) {
            payload[field.key] = editor.record[field.key];
          }
        }
      }
      if (editor.id) await api.put(`/api/manage/${collection}/${editor.id}`, payload);
      else await api.post(`/api/manage/${collection}`, payload);
      setNotice(editor.id ? "Record updated." : "Record created.");
      setEditor(null);
      if (page === 1) await load();
      else setPage(1);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Unable to save record.");
    } finally { setBusy(false); }
  };

  const remove = async (id) => {
    if (!window.confirm("Permanently delete this record? This cannot be undone.")) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await api.delete(`/api/manage/${collection}/${id}`);
      setNotice("Record deleted.");
      if (editor?.id === id) setEditor(null);
      if (records.length === 1 && page > 1) setPage(page - 1);
      else await load();
    } catch (err) { setError(err.response?.data?.message || "Unable to delete record."); }
    finally { setBusy(false); }
  };

  const updateComment = (index, key, value) => change("comments", form.comments.map((item, i) =>
    i === index ? { ...item, [key]: value } : item));

  const renderField = ({ key, label, type, required }) => {
    const value = form[key];
    const needed = required && !(type === "password" && editor?.id);
    const common = { id: `field-${key}`, className: input, required: needed, value: value ?? "",
      onChange: (event) => change(key, event.target.value) };
    if (type === "boolean") return (
      <label className="flex items-center gap-2" key={key}>
        <input type="checkbox" checked={Boolean(value)} onChange={(event) => change(key, event.target.checked)} />
        {label}
      </label>
    );
    if (type === "captions") return (
      <fieldset key={key} className="rounded-lg border border-[#d8ccc2] p-3">
        <legend className="px-1 font-semibold">{label}</legend>
        <p className="text-xs text-[#706861]">Add an optional caption for each story image.</p>
        {!imageValues(form.image).length && <p className="text-sm">Upload story images first.</p>}
        {imageValues(form.image).map((image, index) => <label key={image} className="mt-2 block text-sm">
          Image {index + 1}
          <input className={input} maxLength={300} value={value.find((item) => item.image === image)?.caption || ""}
            onChange={(event) => change(key, [...value.filter((item) => item.image !== image),
              { image, caption: event.target.value }])} />
        </label>)}
      </fieldset>
    );
    if (type === "comments") return (
      <fieldset key={key} className="rounded-lg border border-[#d8ccc2] p-3">
        <legend className="px-1 font-semibold">{label}</legend>
        {value.map((comment, index) => (
          <div key={index} className="mb-3 space-y-2">
            <label>Author<input className={input} required value={comment.user || ""}
              onChange={(event) => updateComment(index, "user", event.target.value)} /></label>
            <label>Comment<textarea className={input} required value={comment.comment || ""}
              onChange={(event) => updateComment(index, "comment", event.target.value)} /></label>
            <label>Rating (optional)<select className={input} value={comment.rating || ""}
              onChange={event => updateComment(index, "rating", event.target.value ? Number(event.target.value) : null)}>
              <option value="">No rating</option>{[1, 2, 3, 4, 5].map(star => <option key={star} value={star}>{star} / 5</option>)}
            </select></label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={comment.approved !== false}
              onChange={(event) => updateComment(index, "approved", event.target.checked)} /> Approved for public display</label>
            <label>Date<input type="datetime-local" className={input} value={localDateValue(comment.date)}
              onChange={(event) => updateComment(index, "date", event.target.value ? new Date(event.target.value).toISOString() : "")} /></label>
            <button type="button" className={secondary} onClick={() => change(key, value.filter((_, i) => i !== index))}>Remove comment</button>
          </div>
        ))}
        <button type="button" className={secondary} onClick={() => change(key, [...value, { user: "", comment: "", approved: false }])}>Add comment</button>
      </fieldset>
    );
    return (
      <div key={key}>
        <label htmlFor={`field-${key}`} className="font-semibold">{label}{needed ? " *" : ""}</label>
        {type === "long" || type === "strings" || type === "files"
          ? <textarea {...common} rows={type === "long" ? 4 : 2} />
          : ["blogStatus", "bookingStatus"].includes(type)
            ? <select {...common}>{(type === "blogStatus" ? ["draft", "published"] : ["pending", "confirmed", "completed", "cancelled"]).map((option) => <option key={option}>{option}</option>)}</select>
          : type === "role"
            ? <select {...common}>{["user", "partner", "admin"].map((role) => <option key={role}>{role}</option>)}</select>
            : <input {...common} type={({ date: "datetime-local", number: "number", file: "text" })[type] || type}
                min={type === "number" ? (key === "guests" ? 1 : 0) : undefined}
                step={type === "number" ? (key === "guests" ? 1 : "any") : undefined}
                autoComplete={type === "password" ? "new-password" : undefined}
                minLength={type === "password" && needed ? 12 : undefined} />}
        {["strings", "files"].includes(type) && <p className="text-xs text-[#706861]">One value per line.</p>}
        {["file", "files"].includes(type) && (
          <label className="mt-2 block text-sm text-[#706861]">Upload JPEG or PNG
            <input className="mt-1 block w-full text-sm" type="file" accept="image/jpeg,image/png"
              multiple={type === "files"} disabled={busy}
              onChange={(event) => { uploadFiles(key, event.target.files, type === "files"); event.target.value = ""; }} />
          </label>
        )}
        {["file", "files"].includes(type) && (
          <div className="mt-3">
            <ImageThumbnails collection={collection} label={label}
              images={[...imageValues(value), ...(pendingImages[key] || [])]} onPreview={setPreview} />
          </div>
        )}
        {type === "password" && editor?.id && <p className="text-xs text-[#706861]">Leave blank to keep the current password.</p>}
      </div>
    );
  };

  return (
    <main className="workspace">
      <div className="workspace-inner">
        <Link to="/dashboard" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-[#784a35] hover:underline">
          <FaArrowLeft aria-hidden="true" /> Dashboard
        </Link>
        <WorkspaceHero eyebrow="Sip Coffee · Control center" title="Manage records">
          Your café workspace for managing content, reservations, menu items and people.
        </WorkspaceHero>
        <div className="mt-6 flex items-center gap-2">
          <FaLayerGroup className="text-[#91573c]" aria-hidden="true" />
          <p className="ws-section-label">Collections</p>
        </div>
        <nav aria-label="Collections" className="ws-collections">
          {keys.map((key, index) => {
            const Icon = collectionIcons[key];
            return <button key={key} type="button" disabled={busy}
              aria-current={key === collection ? "page" : undefined}
              className="ws-tile" style={{ "--tile-index": index }} onClick={() => switchCollection(key)}>
              <span className="ws-tile-icon" aria-hidden="true"><Icon /></span>
              <span><span className="ws-tile-label block">{collections[key].label}</span>
                <span className="block text-xs opacity-75">{collectionDescriptions[key]}</span></span>
            </button>;
          })}
        </nav>
        {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
        {notice && <p role="status" className="mb-4 rounded-lg bg-green-50 p-3 text-green-800">{notice}</p>}
        <div className={`grid items-start gap-5 ${editor ? "lg:grid-cols-2" : ""}`}>
          <section className="ws-panel p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="ws-section-label">Record library</p>
                <h2 className="ws-panel-title">{definition.label} <span className="align-middle rounded-full bg-[#efdfd0] px-2 py-1 font-sans text-xs font-bold text-[#75462f]">{total}</span></h2>
              </div>
              <button type="button" disabled={busy} className={primary} onClick={openNew}><FaPlus aria-hidden="true" /> Create</button>
            </div>
            <form className="mb-5 flex items-end gap-2" onSubmit={(event) => {
              event.preventDefault(); setPage(1); setSearch(searchInput.trim());
            }}>
              <div className="relative min-w-0 flex-1">
                <FaMagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#987d6c]" aria-hidden="true" />
                <input aria-label="Search records" className={`${input} pl-9`} value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)} placeholder="Search name or title" />
              </div>
              <button className={secondary}>Search</button>
            </form>
            {loading ? <p role="status" className="ws-empty">Loading records…</p> : records.length === 0 ? (
              <div className="ws-empty"><FaLayerGroup className="mx-auto mb-3 text-2xl text-[#a4775c]" aria-hidden="true" />
                <p className="font-semibold">No records found</p><p className="mt-1 text-sm">Create a record or try another search.</p></div>
            ) : (
              <ul>
                {records.map((record) => <li key={record._id} className="ws-record">
                  {definition.fields.some((field) => ["file", "files"].includes(field.type) && imageValues(record[field.key]).length)
                    ? <div className="record-list-images">
                        {definition.fields.filter((field) => ["file", "files"].includes(field.type)).map((field) =>
                          <ImageThumbnails key={field.key} collection={collection} label={field.label}
                            images={imageValues(record[field.key])} onPreview={setPreview} />)}
                      </div>
                    : <span className="ws-avatar" aria-hidden="true">{String(record[definition.title] || "?").trim().slice(0, 2).toUpperCase()}</span>}
                  <div className="min-w-0 flex-1 break-words">
                    <p className="font-semibold">{record[definition.title] || "Untitled"}</p>
                    <p className="text-xs text-[#706861]">{record.email || record.category || record._id}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" disabled={busy} className={secondary} onClick={() => openRecord(record._id)}><FaPen aria-hidden="true" /> Edit</button>
                    <button type="button" disabled={busy} className="ws-button ws-danger"
                      onClick={() => remove(record._id)}><FaTrashCan aria-hidden="true" /> Delete</button>
                  </div>
                </li>)}
              </ul>
            )}
            {!loading && <Pagination label="Record pagination" page={page} totalPages={Math.ceil(total / 25)} onPage={setPage} />}
          </section>
          {editor && <section className="ws-panel ws-editor p-4 sm:p-6">
            <p className="ws-section-label">Record editor</p>
            <h2 className="ws-panel-title mb-4">{editor.id ? "Edit" : "Create"} {definition.label.toLowerCase()} record</h2>
            {editor.id && <p className="mb-4 break-all text-xs text-[#706861]">ID: {editor.id}
              {editor.record?.createdAt && <> · Created {new Date(editor.record.createdAt).toLocaleString()}</>}
              {editor.record?.updatedAt && <> · Updated {new Date(editor.record.updatedAt).toLocaleString()}</>}
            </p>}
            <form onSubmit={save} className="space-y-4">
              {definition.fields.map(renderField)}
              <div className="flex gap-2">
                <button className={primary} disabled={busy}>{busy ? "Working…" : "Save"}</button>
                <button type="button" className={secondary} disabled={busy} onClick={() => setEditor(null)}>Cancel</button>
              </div>
            </form>
          </section>}
        </div>
      </div>
      <ImageDialog preview={preview} onClose={() => setPreview(null)} />
    </main>
  );
};

export default Management;
