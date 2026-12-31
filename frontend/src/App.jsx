import { Navigate, Route, Routes } from "react-router-dom";

import Home from "./Home";
import AuthPage from "./portal/AuthPage";
import Dashboard from "./portal/Dashboard";

import { useAuth } from "./portal/AuthContext";

import "./portal/dashboard.css";

const validRoles = ["donor", "ngo", "admin"];

function ProtectedDashboard() {
    const { user } = useAuth();

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (!validRoles.includes(user.role)) {
        return <Navigate to="/" replace />;
    }

    return <Dashboard />;
}

function PublicAuth({ register = false }) {
    const { user } = useAuth();

    if (user && validRoles.includes(user.role)) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <AuthPage
            key={register ? "register" : "login"}
            register={register}
        />
    );
}

export default function App() {
    return (
        <Routes>
            <Route
                path="/"
                element={<Home />}
            />

            <Route
                path="/login"
                element={<PublicAuth />}
            />

            <Route
                path="/register"
                element={<PublicAuth register />}
            />

            <Route
                path="/dashboard"
                element={<ProtectedDashboard />}
            />

            <Route
                path="/dashboard/:section"
                element={<ProtectedDashboard />}
            />

            <Route
                path="*"
                element={<Navigate to="/" replace />}
            />
        </Routes>
    );
}