import { Box, Typography } from "@mui/material";

interface SectionPlaceholderProps {
  title: string;
}

/**
 * Temporary stand-in for finance sections that are built in later phases.
 * Keeps the portal navigable without faking functionality.
 */
export default function SectionPlaceholder({ title }: SectionPlaceholderProps) {
  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
        {title}
      </Typography>
      <Typography variant="body2" sx={{ color: "text.secondary" }}>
        This section is coming in a later finance phase.
      </Typography>
    </Box>
  );
}
