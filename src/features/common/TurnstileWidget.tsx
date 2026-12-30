import { useEffect, useRef, useState } from "react";
import { Box, Typography } from "@mui/material";
import { TURNSTILE_SITE_KEY, loadTurnstile } from "./turnstile";

interface TurnstileWidgetProps {
  /** Must be stable. Gets null when the token expires or the check fails. */
  onToken: (token: string | null) => void;
}

/** A token works once: change this component's `key` after each use. */
const TurnstileWidget = ({ onToken }: TurnstileWidgetProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let widgetId: string | undefined;

    const fail = () => {
      if (cancelled) return;
      onToken(null);
      setFailed(true);
    };

    loadTurnstile()
      .then((turnstile) => {
        if (cancelled || !containerRef.current) return;
        widgetId = turnstile.render(containerRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          theme: "light",
          size: "flexible",
          callback: (token: string) => {
            setFailed(false);
            onToken(token);
          },
          "expired-callback": () => onToken(null),
          "error-callback": (code: string) => {
            console.error(`Turnstile error ${code}`);
            fail();
            return true;
          },
        });
      })
      .catch(fail);

    return () => {
      cancelled = true;
      if (widgetId) window.turnstile?.remove(widgetId);
    };
  }, [onToken]);

  return (
    <Box sx={{ width: "100%" }}>
      <Box ref={containerRef} sx={{ minHeight: 65 }} />
      {failed && (
        <Typography role="alert" color="error" variant="body2">
          The security check could not load. Check your connection or ad blocker, then reload the page.
        </Typography>
      )}
    </Box>
  );
};

export default TurnstileWidget;
