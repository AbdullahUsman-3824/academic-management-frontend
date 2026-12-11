// import CloseRounded from "@mui/icons-material/CloseRounded";
// import {
//   Dialog,
//   DialogContent,
//   DialogTitle,
//   IconButton,
// } from "@mui/material";
// import ResultHistoryPanel from "./ResultHistoryPanel";

// type Props = {
//   onClose: () => void;
// };

// /** Same dialog pattern as AllocationHistoryModal. Read-only. */
// export default function ResultsHistoryModal({ onClose }: Props) {
//   return (
//     <Dialog
//       open
//       disablePortal
//       onClose={onClose}
//       fullWidth
//       maxWidth="lg"
//       aria-labelledby="results-history-modal-title"
//       slotProps={{
//         paper: {
//           sx: {
//             border: "1px solid var(--line)",
//             borderRadius: 2,
//             boxShadow: "0 18px 56px rgba(20, 42, 30, 0.2)",
//             backgroundColor: "var(--card)",
//             backgroundImage: "none",
//             color: "var(--ink)",
//             fontFamily: "inherit",
//             maxHeight: "92vh",
//           },
//         },
//         backdrop: {
//           sx: { backgroundColor: "rgba(18, 33, 26, 0.45)" },
//         },
//       }}
//     >
//       <DialogTitle
//         id="results-history-modal-title"
//         sx={{
//           display: "flex",
//           alignItems: "center",
//           justifyContent: "space-between",
//           gap: 2,
//           px: 2.5,
//           py: 2,
//           color: "var(--green-900)",
//           fontSize: 18,
//           fontWeight: 700,
//           borderBottom: "1px solid var(--line)",
//         }}
//       >
//         Results History
//         <IconButton
//           aria-label="Close"
//           onClick={onClose}
//           size="small"
//           sx={{
//             color: "var(--ink-soft)",
//             "&:hover": {
//               color: "var(--green-900)",
//               backgroundColor: "var(--green-100)",
//             },
//           }}
//         >
//           <CloseRounded />
//         </IconButton>
//       </DialogTitle>
//       <DialogContent
//         dividers
//         sx={{ p: 0, borderColor: "var(--line)", overflowY: "auto" }}
//       >
//         <ResultHistoryPanel />
//       </DialogContent>
//     </Dialog>
//   );
// }