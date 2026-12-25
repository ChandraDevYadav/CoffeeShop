import { useState } from "react";
import { api as axios } from "../../api/client.js";
import InputField from "../../components/Reusable/InputField";
import { Link, useNavigate } from "react-router-dom";

const Login = () => {
    const [form, setForm] = useState({ email: "", password: "" });
    const [errorMessage, setErrorMessage] = useState("");

    const handleChange = (e) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await axios.post("/api/auth/login", form);
            const { token, ...user } = res.data;
            sessionStorage.setItem("authToken", token);
            sessionStorage.setItem("authUser", JSON.stringify(user));
            window.dispatchEvent(new Event("session-updated"));
            navigate(["admin", "partner"].includes(user.role) ? "/dashboard" : "/");
        } catch (err) {
            setErrorMessage(err.response?.data?.message || "Unable to log in. Please try again.");
        }

    };

    return (
        <div className="auth-card max-w-md mx-auto mt-10 p-6 bg-white">
            <h2 className="text-2xl font-bold mb-4 text-center">Login</h2>
            {errorMessage && (
                <p role="alert" className="mb-4 text-red-600">{errorMessage}</p>
            )}
            <form onSubmit={handleSubmit}>
                <InputField label="Email" name="email" type="email" value={form.email} onChange={handleChange} />
                <InputField label="Password" name="password" type="password" value={form.password} onChange={handleChange} />
                <div className="flex justify-end items-end ">
                    <Link to='/reset-password' className="text-red-500 text-[16px] font-medium">Forgot Password</Link>
                </div>
                <button className="auth-submit mt-4">Login</button>
                <div className="flex justify-start items-center gap-2 pt-4">
                    <p className="text-[16px] font-medium">Create a new account</p>
                    <Link to='/register' className="text-blue-600 text-[16px] font-medium">Register</Link>
                </div>
            </form >
        </div >
    );
};

export default Login;
