import Message from "../models/message.model.js";
import { normalizeEmail, validEmail } from "../utils/email.js";

export const sendMessage = async (req, res) => {
  try {
    const { name, phone, subject, message } = req.body || {};
    const email = normalizeEmail(req.body?.email);
    const validText = (value, max) => typeof value === "string" && value.trim().length > 0 && value.length <= max;
    if (!validText(name, 120) || !validEmail(email) || !validText(phone, 40) ||
        !validText(subject, 200) || !validText(message, 5000)) {
      return res.status(400).json({ error: "Please check all contact fields." });
    }
    const newMessage = new Message({ name: name.trim(), email, phone: phone.trim(), subject: subject.trim(), message: message.trim() });
    await newMessage.save();

    res.status(201).json({ message: "Message sent successfully!" });
  } catch (error) {
    res.status(500).json({ error: "Server error while sending message" });
  }
};

export const getMessages = async (req, res) => {
  try {
    const messages = await Message.find().sort({ createdAt: -1 });
    res.status(200).json(messages);
  } catch (error) {
    res.status(500).json({ error: "Error fetching messages" });
  }
};
