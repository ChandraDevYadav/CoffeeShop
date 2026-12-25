import { useId } from "react";

const InputField = ({ label, ...props }) => {
  const id = useId();
  return (
    <div className="mb-4">
        <label htmlFor={id} className="block text-sm font-medium mb-2">{label}</label>
        <input
            id={id}
            className="w-full p-2 border rounded-md focus:outline-none focus:ring focus:ring-blue-500"
            {...props}
        />
    </div>
  );
};

export default InputField;
