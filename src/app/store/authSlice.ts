import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { User } from "../../api/auth";

interface AuthState {
  user: User | null;
}

const readStoredUser = (): User | null => {
  try {
    const raw = window.localStorage.getItem("auth.user");
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    window.localStorage.removeItem("auth.user");
    return null;
  }
};

const initialState: AuthState = {
  user: typeof window === "undefined" ? null : readStoredUser(),
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
      window.localStorage.setItem("auth.user", JSON.stringify(action.payload));
    },
    clearUser: (state) => {
      state.user = null;
      window.localStorage.removeItem("auth.user");
    },
  },
});

export const { setUser, clearUser } = authSlice.actions;
export default authSlice.reducer;
