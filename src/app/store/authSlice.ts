import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { User } from "../../api/auth";

interface AuthState {
  user: User | null;
}

// Kept in memory only and filled from /auth/me or the login response. Anything
// read back from browser storage could have been edited to show another portal.
const initialState: AuthState = { user: null };

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<User>) => {
      state.user = action.payload;
    },
    clearUser: (state) => {
      state.user = null;
    },
  },
});

export const { setUser, clearUser } = authSlice.actions;
export default authSlice.reducer;
