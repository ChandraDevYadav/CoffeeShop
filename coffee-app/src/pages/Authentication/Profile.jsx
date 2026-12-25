import { useEffect, useState } from "react";
import { api } from "../../api/client";
import { imageSource } from "../../utils/imageUtils";
import FilePreviews from "../../components/Reusable/FilePreviews";
import PageIntro from "../../components/Public/PageIntro";
import { Link } from "react-router-dom";

const Profile = () => {
  const [user, setUser] = useState(null);
  const [name, setName] = useState("");
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api.get("/api/auth/me", { signal: controller.signal }).then(({ data }) => {
      setUser(data); setName(data.name);
    }).catch(() => { if (!controller.signal.aborted) setStatus("Unable to load your profile. Sign in again if needed."); });
    return () => controller.abort();
  }, []);
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setStatus("");
    const body = new FormData();
    body.append("name", name);
    if (file) body.append("image", file);
    try {
      const { data } = await api.patch("/api/auth/me", body);
      setUser(data); setName(data.name); setFile(null);
      sessionStorage.setItem("authUser", JSON.stringify(data));
      window.dispatchEvent(new Event("session-updated"));
      event.target.reset();
      setStatus("Profile updated.");
    } catch (error) { setStatus(error.response?.data?.message || "Unable to update profile."); }
    finally { setBusy(false); }
  };
  return <main>
    <PageIntro eyebrow="Your account" title="Profile">Update your name and profile photo.</PageIntro>
    <section className="public-wrap public-section">
      {status && <p role="status" className="public-form-status">{status}</p>}
      {!user && status && <Link to="/login" className="text-link">Sign in</Link>}
      {user && <form className="public-form-card profile-form" onSubmit={submit}>
        {user.image && !file && <img className="profile-photo" src={imageSource("users", user.image)} alt="Current profile" />}
        <label>Name<input required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label>Email<input value={user.email} readOnly /></label>
        <label>Profile photo<input type="file" accept="image/jpeg,image/png"
          onChange={(event) => setFile(event.target.files[0] || null)} /></label>
        <FilePreviews files={file} label="New profile photo" />
        <button disabled={busy} className="public-button">{busy ? "Saving…" : "Save profile"}</button>
      </form>}
    </section>
  </main>;
};

export default Profile;
