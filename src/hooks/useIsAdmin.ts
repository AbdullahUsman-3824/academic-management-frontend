import { useAuth } from "./useAuth";

/** Admins need no second person; the backend enforces the same rule. */
export const useIsAdmin = () => useAuth().user?.portal?.toUpperCase() === "ADMIN";
