import { useState } from "react";
import { api as axios } from "../../api/client.js";
import InputField from "../../components/Reusable/InputField";
import { Link, useNavigate } from "react-router-dom";
import FilePreviews from "../../components/Reusable/FilePreviews";

const Register = () => {
    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        image: null,
    });

    const navigate = useNavigate();

    const handleChange = (e) => {
        const { name, value, files } = e.target;

        if (files) {
            const file = files[0];
            setForm({ ...form, [name]: file });
        } else {
            setForm({ ...form, [name]: value });
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const formData = new FormData();
        Object.entries(form).forEach(([key, value]) => {
            if (value !== null) formData.append(key, value);
        });

        try {
            const res = await axios.post("/api/auth/register", formData);
            alert("Registered successfully");
            console.log(res.data);
            navigate("/login");
        } catch (err) {
            alert(err.response?.data?.message || "Unable to register. Please try again.");
        }
    };

    return (
        <div className="auth-card max-w-md mx-auto mt-10 p-6 bg-white">
            <h2 className="text-2xl font-bold mb-4 text-center">Register</h2>

            <form onSubmit={handleSubmit} encType="multipart/form-data">
                <InputField label="Name" name="name" value={form.name} onChange={handleChange} />
                <InputField label="Email" name="email" type="email" value={form.email} onChange={handleChange} />
                <InputField label="Password" name="password" type="password" value={form.password} onChange={handleChange} />
                {/* Profile Image */}
                <div className="mb-4">
                    {/* Image Preview */}
                    <label className="block text-gray-700 font-medium mb-2" htmlFor="image">Profile Image</label>
                    <input
                        id="image"
                        type="file"
                        name="image"
                        onChange={handleChange}
                        accept="image/*"
                        className="w-full px-3 py-2 border border-gray-300 rounded"
                    />
                    <FilePreviews files={form.image} label="Profile image preview" />
                </div>

                <button className="auth-submit mt-4">Register</button>

                <div className="flex justify-start items-center gap-4 pt-4">
                    <p className="text-[16px] font-medium">Already have an account</p>
                    <Link to='/login' className="text-blue-600 text-[16px] font-medium">Login</Link>
                </div>
            </form>
        </div>
    );
};

export default Register;
