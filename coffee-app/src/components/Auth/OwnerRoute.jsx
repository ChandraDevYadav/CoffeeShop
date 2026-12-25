import { Navigate, Outlet } from "react-router-dom";

const OwnerRoute = () => {
    const token = sessionStorage.getItem("authToken");
    let user;

    try {
        user = JSON.parse(sessionStorage.getItem("authUser") || "null");
    } catch {
        sessionStorage.removeItem("authUser");
        sessionStorage.removeItem("authToken");
    }

    if (!token || !user) return <Navigate to="/login" replace />;
    if (!["admin", "partner"].includes(user.role)) {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
};

export default OwnerRoute;
