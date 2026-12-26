import type { ReactNode } from "react";
import { Dialog, DialogActions, DialogContent, DialogTitle } from "@mui/material";

export function InitializationDialog({
  open,
  title,
  onClose,
  children,
  actions,
  wide = false,
  maxWidth,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  actions: ReactNode;
  wide?: boolean;
  maxWidth?: "sm" | "md" | "lg" | "xl";
}) {
  return (
    <Dialog
      open={open}
      disablePortal
      onClose={onClose}
      fullWidth
      maxWidth={maxWidth ?? (wide ? "md" : "sm")}
      aria-labelledby="initialization-dialog-title"
      slotProps={{
        paper: {
          sx: {
            border: "1px solid var(--line)",
            borderRadius: 2,
            boxShadow: "0 18px 56px rgba(20, 42, 30, 0.2)",
            backgroundColor: "var(--card)",
            backgroundImage: "none",
            color: "var(--ink)",
            fontFamily: "inherit",
          },
        },
        backdrop: {
          sx: { backgroundColor: "rgba(18, 33, 26, 0.45)" },
        },
      }}
    >
      <DialogTitle
        id="initialization-dialog-title"
        sx={{
          color: "var(--green-900)",
          fontSize: 18,
          fontWeight: 700,
          borderBottom: "1px solid var(--line)",
        }}
      >
        {title}
      </DialogTitle>
      <DialogContent sx={{ pt: 2.5 }}>{children}</DialogContent>
      <DialogActions sx={{ px: 2.5, pb: 2 }}>{actions}</DialogActions>
    </Dialog>
  );
}
