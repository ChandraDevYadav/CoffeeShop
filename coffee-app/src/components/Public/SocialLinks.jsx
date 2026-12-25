import { FaFacebookF, FaInstagram, FaLinkedinIn, FaShareNodes, FaXTwitter } from "react-icons/fa6";

const networks = [
  { name: "Facebook", Icon: FaFacebookF, profile: import.meta.env.VITE_SOCIAL_FACEBOOK_URL,
    share: url => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}` },
  { name: "X", Icon: FaXTwitter, profile: import.meta.env.VITE_SOCIAL_X_URL,
    share: url => `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}` },
  { name: "LinkedIn", Icon: FaLinkedinIn, profile: import.meta.env.VITE_SOCIAL_LINKEDIN_URL,
    share: url => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}` },
  { name: "Instagram", Icon: FaInstagram, profile: import.meta.env.VITE_SOCIAL_INSTAGRAM_URL },
];

function safeProfile(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.href : null;
  } catch { return null; }
}

export default function SocialLinks({ story = false }) {
  const url = story ? window.location.href : window.location.origin;
  const links = networks.flatMap(({ name, Icon, profile, share }) => {
    const profileUrl = !story && safeProfile(profile);
    const href = profileUrl || (share && share(url));
    return href ? [{ name, Icon, href, label: profileUrl ? `Visit Sip Coffee on ${name}` : `Share ${story ? "this story" : "Sip Coffee"} on ${name}` }] : [];
  });
  return <div className="social-links">
    <span className="social-links-label">{story ? <><FaShareNodes aria-hidden="true" /> Share story</> : "Connect & share"}</span>
    <div className="social-links-icons">{links.map(({ name, Icon, href, label }) =>
      <a key={name} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
        <Icon aria-hidden="true" />
      </a>)}</div>
  </div>;
}
