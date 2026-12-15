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
import { accessTokenNeedsRefresh } from "./auth-token";
import type { AuthUser, LoginRequest, LoginResponse, RefreshTokenRequest, RefreshTokenResponse } from "@regen/types";

const TOKEN_KEY = "regen_token";
const REFRESH_TOKEN_KEY = "regen_refresh_token";
const SESSION_EXPIRED_MESSAGE = "Tu sesión venció. Entrá de nuevo.";

let refreshInFlight: Promise<RefreshTokenResponse> | null = null;

function isAuthFailure(err: unknown): boolean {
  return err instanceof ApiError && err.status === 401;
}

function isTransientAuthError(err: unknown): boolean {
  if (!(err instanceof ApiError)) return true;
  return err.status === 0 || err.status === 429 || err.status >= 500;
}

interface AuthState {
  token: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  ready: boolean;
}

interface AuthContextValue extends AuthState {
  login: (creds: LoginRequest) => Promise<AuthUser>;
  acceptSession: (token: string, refreshToken?: string | null) => void;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  api: ReturnType<typeof createClient>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ 
    token: null, 
    refreshToken: null,
    user: null, 
    ready: false 
  });

  // Initialize auth state from localStorage
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const token = window.localStorage.getItem(TOKEN_KEY);
        const refreshToken = window.localStorage.getItem(REFRESH_TOKEN_KEY);
        if (!token) {
          setState({ token: null, refreshToken: null, user: null, ready: true });
          return;
        }
        setState({ token, refreshToken, user: null, ready: false });
      } catch {
        setState({ token: null, refreshToken: null, user: null, ready: true });
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  // Validate token and load user
  useEffect(() => {
    const token = state.token;
    if (!token || state.ready) return;
    
    const client = createClient(token);
    client
      .get<AuthUser>("/auth/me")
      .then((user) => setState({ token, refreshToken: state.refreshToken, user, ready: true }))
      .catch(async (err) => {
        if (isAuthFailure(err) && state.refreshToken) {
          try {
            const refreshed = await refreshAccessToken(state.refreshToken);
            persistTokens(refreshed.token, refreshed.refreshToken);
            setState({
              token: refreshed.token,
              refreshToken: refreshed.refreshToken,
              user: refreshed.user,
              ready: true,
            });
            return;
          } catch (refreshErr) {
            if (isTransientAuthError(refreshErr)) {
              setState({ token, refreshToken: state.refreshToken, user: null, ready: true });
              return;
            }
          }
        }

        if (isTransientAuthError(err)) {
          setState({ token, refreshToken: state.refreshToken, user: null, ready: true });
          return;
        }

        try {
          window.localStorage.removeItem(TOKEN_KEY);
          window.localStorage.removeItem(REFRESH_TOKEN_KEY);
        } catch {}
        setState({ token: null, refreshToken: null, user: null, ready: true });
      });
  }, [state.ready, state.token, state.refreshToken]);

  const acceptSession = useCallback((token: string, refreshToken?: string | null) => {
    try {
      window.localStorage.setItem(TOKEN_KEY, token);
      if (refreshToken) window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    } catch {
      /* private mode */
    }
    setState({ token, refreshToken: refreshToken ?? null, user: null, ready: false });
  }, []);

  const login = useCallback(async (creds: LoginRequest) => {
    const client = createClient(null);
    const res = await client.post<LoginResponse>("/auth/login", creds);
    
    try { 
      window.localStorage.setItem(TOKEN_KEY, res.token); 
      if (res.refreshToken) {
        window.localStorage.setItem(REFRESH_TOKEN_KEY, res.refreshToken);
      }
    } catch {}
    
    setState({ 
      token: res.token, 
      refreshToken: res.refreshToken || null,
      user: res.user, 
      ready: true 
    });
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    // Try to call logout endpoint if we have a token
    if (state.token) {
      try {
        const client = createClient(state.token);
        await client.post("/auth/logout", {});
      } catch {
        // Ignore errors on logout
      }
    }
    
    try { 
      window.localStorage.removeItem(TOKEN_KEY); 
      window.localStorage.removeItem(REFRESH_TOKEN_KEY);
    } catch {}
    setState({ token: null, refreshToken: null, user: null, ready: true });
  }, [state.token]);

  const resumeSession = useCallback(() => {
    if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
    const latest = readStoredTokens();
    if (!latest.refreshToken || !accessTokenNeedsRefresh(latest.token)) return;
    void refreshAccessToken(latest.refreshToken)
      .then((refreshed) => {
        persistTokens(refreshed.token, refreshed.refreshToken);
        setState((prev) => ({
          ...prev,
          token: refreshed.token,
          refreshToken: refreshed.refreshToken,
          user: refreshed.user ?? prev.user,
        }));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    function onResume() {
      resumeSession();
    }
    document.addEventListener("visibilitychange", onResume);
    window.addEventListener("focus", onResume);
    return () => {
      document.removeEventListener("visibilitychange", onResume);
      window.removeEventListener("focus", onResume);
    };
  }, [resumeSession]);

  const refreshUser = useCallback(async () => {
    let token: string | null = null;
    try { token = window.localStorage.getItem(TOKEN_KEY); } catch {}
    if (!token) return;
    try {
      const user = await createClient(token).get<AuthUser>("/auth/me");
      setState((prev) => ({ ...prev, user }));
    } catch {}
  }, []);

  // Create API client with automatic token refresh
  const api = useMemo(() => {
    const client = createClient(state.token);
    const requestToken = state.token;
    const originalRequest = client.request.bind(client);
    client.request = async <T,>(method: string, url: string, body?: unknown, retry?: FetchRetryOptions): Promise<T> => {
      try {
        return await originalRequest(method, url, body, retry);
      } catch (err) {
        if (!isAuthFailure(err)) throw err;

        const latest = readStoredTokens();
        if (latest.token && latest.token !== requestToken) {
          return createClient(latest.token).request(method, url, body, retry);
        }

        if (!latest.refreshToken) {
          logout();
          throw new ApiError(SESSION_EXPIRED_MESSAGE, 401);
        }

        try {
          const refreshed = await refreshAccessToken(latest.refreshToken);
          persistTokens(refreshed.token, refreshed.refreshToken);
          setState((prev) => ({
            ...prev,
            token: refreshed.token,
            refreshToken: refreshed.refreshToken,
            user: refreshed.user,
          }));
          return createClient(refreshed.token).request(method, url, body, retry);
        } catch (refreshErr) {
          if (isTransientAuthError(refreshErr)) throw refreshErr;
          logout();
          throw new ApiError(SESSION_EXPIRED_MESSAGE, 401);
        }
      }
    };

    return client;
  }, [state.token, logout]);

  return (
    <AuthContext.Provider value={{ ...state, login, acceptSession, logout, refreshUser, api }}>
      {children}
    </AuthContext.Provider>
  );
}

function readStoredTokens(): { token: string | null; refreshToken: string | null } {
  try {
    return {
      token: window.localStorage.getItem(TOKEN_KEY),
      refreshToken: window.localStorage.getItem(REFRESH_TOKEN_KEY),
    };
  } catch {
    return { token: null, refreshToken: null };
  }
}

function persistTokens(token: string, refreshToken: string) {
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

async function refreshAccessToken(refreshToken: string): Promise<RefreshTokenResponse> {
  if (refreshInFlight) return refreshInFlight;
  const client = createClient(null);
  refreshInFlight = client
    .post<RefreshTokenResponse>("/auth/refresh", { refreshToken } as RefreshTokenRequest)
    .finally(() => {
      refreshInFlight = null;
    });
  return refreshInFlight;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
