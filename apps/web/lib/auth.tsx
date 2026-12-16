"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from "react";
import { createClient, ApiError } from "./api";
import type { FetchRetryOptions } from "./api-fetch";
import type { AuthUser, LoginRequest, LoginResponse, RefreshTokenRequest, RefreshTokenResponse } from "@regen/types";
import {
  clearSession,
  createRefreshSingleFlight,
  isInvalidRefreshError,
  isTransientAuthError,
  persistSession,
  readCachedUser,
  readStoredRefreshToken,
  TOKEN_KEY,
  REFRESH_TOKEN_KEY,
} from "./auth-session";

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  ready: boolean;
}

interface AuthContextValue extends AuthState {
  login: (creds: LoginRequest) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  api: ReturnType<typeof createClient>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const refreshOnce = createRefreshSingleFlight((refreshToken) => {
  const client = createClient(null);
  return client.post<RefreshTokenResponse>(
    "/auth/refresh",
    { refreshToken } as RefreshTokenRequest,
    { timeoutMs: 8_000, delaysMs: [600] },
  );
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    token: null,
    refreshToken: null,
    user: null,
    ready: false,
  });

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const token = window.localStorage.getItem(TOKEN_KEY);
        const refreshToken = window.localStorage.getItem(REFRESH_TOKEN_KEY);
        if (!token) {
          setState({ token: null, refreshToken: null, user: null, ready: true });
          return;
        }
        setState({ token, refreshToken, user: readCachedUser(), ready: false });
      } catch {
        setState({ token: null, refreshToken: null, user: null, ready: true });
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    const token = state.token;
    if (!token || state.ready) return;

    const client = createClient(token);
    client
      .get<AuthUser>("/auth/me")
      .then((user) => {
        persistSession(token, state.refreshToken, user);
        setState({ token, refreshToken: state.refreshToken, user, ready: true });
      })
      .catch(async (err) => {
        if (isTransientAuthError(err) || !(err instanceof ApiError && err.status === 401)) {
          setState({
            token,
            refreshToken: state.refreshToken,
            user: readCachedUser(),
            ready: true,
          });
          return;
        }

        if (readStoredRefreshToken()) {
          try {
            const refreshed = await refreshOnce();
            setState({
              token: refreshed.token,
              refreshToken: refreshed.refreshToken,
              user: refreshed.user,
              ready: true,
            });
            return;
          } catch (refreshErr) {
            if (!isInvalidRefreshError(refreshErr)) {
              setState({
                token,
                refreshToken: state.refreshToken,
                user: readCachedUser(),
                ready: true,
              });
              return;
            }
          }
        }

        clearSession();
        setState({ token: null, refreshToken: null, user: null, ready: true });
      });
  }, [state.ready, state.token, state.refreshToken]);

  const login = useCallback(async (creds: LoginRequest) => {
    const client = createClient(null);
    const res = await client.post<LoginResponse>("/auth/login", creds, { delaysMs: [] });
    persistSession(res.token, res.refreshToken, res.user);
    setState({
      token: res.token,
      refreshToken: res.refreshToken || null,
      user: res.user,
      ready: true,
    });
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    if (state.token) {
      try {
        const client = createClient(state.token);
        await client.post("/auth/logout", {});
      } catch {
        // Ignore errors on logout
      }
    }
    clearSession();
    setState({ token: null, refreshToken: null, user: null, ready: true });
  }, [state.token]);

  const refreshUser = useCallback(async () => {
    let token: string | null = null;
    try { token = window.localStorage.getItem(TOKEN_KEY); } catch {}
    if (!token) return;
    try {
      const user = await createClient(token).get<AuthUser>("/auth/me");
      persistSession(token, readStoredRefreshToken(), user);
      setState((prev) => ({ ...prev, user }));
    } catch {
      /* keep cached user if the network dropped */
    }
  }, []);

  const api = useMemo(() => {
    const client = createClient(state.token);

    const originalRequest = client.request.bind(client);
    client.request = async <T,>(method: string, url: string, body?: unknown, retry?: FetchRetryOptions): Promise<T> => {
      try {
        return await originalRequest(method, url, body, retry);
      } catch (err) {
        if (!(err instanceof ApiError) || err.status !== 401 || !readStoredRefreshToken()) {
          throw err;
        }
        try {
          const refreshed = await refreshOnce();
          client.setAccessToken(refreshed.token);
          setState((prev) => ({
            ...prev,
            token: refreshed.token,
            refreshToken: refreshed.refreshToken,
            user: refreshed.user ?? prev.user,
          }));
          return await originalRequest(method, url, body, retry);
        } catch (refreshErr) {
          if (isInvalidRefreshError(refreshErr)) {
            void logout();
          }
          throw isTransientAuthError(refreshErr) ? refreshErr : err;
        }
      }
    };

    return client;
  }, [state.token, logout]);

  return (
    <AuthContext.Provider value={{ ...state, login, logout, refreshUser, api }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
