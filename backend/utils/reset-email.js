export const resetEmailConfigured = () => {
  try {
    const url = new URL(process.env.APP_PUBLIC_URL);
    return Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM &&
      (url.protocol === "https:" ||
        (url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))));
  } catch {
    return false;
  }
};

export const sendResetEmail = async (email, token) => {
  const url = new URL("/reset-password", process.env.APP_PUBLIC_URL);
  url.hash = new URLSearchParams({ token }).toString();
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.MAIL_FROM,
      to: [email],
      subject: "Reset your CoffeeShop password",
      text: `Open this link within 30 minutes to reset your password: ${url.href}\nIf you did not request this, ignore this email.`,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error("Password reset email delivery failed");
};
