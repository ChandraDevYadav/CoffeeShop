import { useState, useEffect } from "react";
import FilePreviews from "./Reusable/FilePreviews";
import { imageSource, imageValues } from "../utils/imageUtils";

const CoffeeForm = ({ onSubmit, initialData = {}, isEditing }) => {
    const [form, setForm] = useState({
        name: "",
        description: "",
        oldPrice: "",
        newPrice: "",
        types: "",
        images: null,
    });

    useEffect(() => {
        if (isEditing && initialData) {
            setForm({
                name: initialData.name || "",
                description: initialData.description || "",
                oldPrice: initialData.oldPrice || "",
                newPrice: initialData.newPrice || "",
                types: initialData.types || "",
                images: null, // Reset file input
            });

        }
    }, [initialData, isEditing]);

    const handleChange = (e) => {
        const { name, value, files } = e.target;

        if (name === "images" && files.length > 0) {
            setForm({ ...form, images: Array.from(files) });

        } else {
            setForm({ ...form, [name]: value });
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        const data = new FormData();
        Object.entries(form).forEach(([key, value]) => {
            if (key === "images" && value?.length) {
                for (let file of value) {
                    data.append("images", file);
                }
            } else {
                data.append(key, value);
            }
        });
        onSubmit(data);
    };

    return (
        <form
            onSubmit={handleSubmit}
            className="bg-white p-6 rounded-lg shadow-md w-full max-w-xl mx-auto"
        >
            <h2 className="text-xl font-bold mb-4">
                {isEditing ? "Update Coffee" : "Create Coffee"}
            </h2>

            <input
                name="name"
                type="text"
                placeholder="Name"
                value={form.name}
                onChange={handleChange}
                className="border w-full p-2 mb-4"
                required
            />
            <textarea
                name="description"
                placeholder="Description"
                value={form.description}
                onChange={handleChange}
                className="border w-full p-2 mb-4"
                required
            />
            <input
                name="oldPrice"
                type="number"
                placeholder="Old Price"
                value={form.oldPrice}
                onChange={handleChange}
                className="border w-full p-2 mb-4"
                required
            />
            <input
                name="newPrice"
                type="number"
                placeholder="New Price"
                value={form.newPrice}
                onChange={handleChange}
                className="border w-full p-2 mb-4"
                required
            />
            <input
                name="types"
                type="text"
                placeholder="Types (comma separated)"
                value={form.types}
                onChange={handleChange}
                className="border w-full p-2 mb-4"
                required
            />

            <input
                name="images"
                type="file"
                onChange={handleChange}
                multiple
                className="mb-4"
                accept="image/*"
                required={!isEditing}
            />
            {form.images?.length
                ? <FilePreviews files={form.images} label="Coffee image preview" />
                : isEditing && <div className="record-image-grid mb-4">
                    {imageValues(initialData.images).map((src, index) => <img key={index}
                        src={imageSource("coffees", src)} alt={`Current coffee image ${index + 1}`}
                        className="file-preview-image" />)}
                </div>}

            <button
                type="submit"
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            >
                {isEditing ? "Update" : "Create"}
            </button>
        </form>
    );
};

export default CoffeeForm;
