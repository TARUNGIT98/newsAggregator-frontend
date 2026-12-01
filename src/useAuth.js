import { useCallback, useEffect, useState } from "react";
import { api, getToken, setToken } from "./api";

/** The signed-in account, or null for a guest. `checking` is true while a saved token is verified. */
export default function useAuth() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(() => Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return undefined;
    let live = true;
    api.get("/api/auth/me")
      .then(({ data }) => live && setUser(data))
      .catch(() => {
        // 401 already cleared the token; a network error keeps it for the next visit
      })
      .finally(() => live && setChecking(false));
    return () => { live = false; };
  }, []);

  useEffect(() => {
    const onSignedOut = () => setUser(null);
    window.addEventListener("curator:signed-out", onSignedOut);
    return () => window.removeEventListener("curator:signed-out", onSignedOut);
  }, []);

  const finish = ({ data }) => {
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const signIn = useCallback((email, password) =>
    api.post("/api/auth/login", { email, password }, { guest: true }).then(finish), []);

  const signUp = useCallback((name, email, password) =>
    api.post("/api/auth/register", { name, email, password }, { guest: true }).then(finish), []);

  const signOut = useCallback(() => {
    setToken(null);
    setUser(null);
  }, []);

  return { user, checking, signIn, signUp, signOut };
}
