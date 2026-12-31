import { createContext, useContext, useMemo, useState, useCallback } from "react";
import { makeApi, publicApi } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const token = session?.token;
  const api = useMemo(() => token ? makeApi(token, () => {
    setSession(current => current?.token === token ? null : current);
  }) : null, [token]);

  const login = async (credentials) => {
    const { data } = await publicApi.post("/auth/login", credentials);
    if (!data.token) throw new Error("No login token was returned.");
    const profile = await makeApi(data.token, () => {}).get("/auth/me");
    setSession({ token: data.token, user: profile.data.user });
    return profile.data.user;
  };

  const logout = useCallback(() => setSession(null), []);
  const refreshProfile = useCallback(async () => {
    if (!api) return;
    const { data } = await api.get("/auth/me");
    setSession(current => current?.token === token ? { ...current, user: data.user } : current);
  }, [api, token]);

  return <AuthContext.Provider value={{ user: session?.user, api, login, logout, refreshProfile }}>
    {children}
  </AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
