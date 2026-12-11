import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Provider } from "react-redux";
import { store } from "../store";
import { ReactNode, useEffect } from "react";
import { setUnauthorizedHandler } from "../../api/client";
import { clearUser } from "../store/authSlice";
import AuthInitializer from "./AuthInitializer";
import { ThemeProvider } from "@mui/material/styles";
import { theme } from "../../styles/theme";
import { InstitutionSettingsProvider } from "../../shared/institution/InstitutionSettingsProvider";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

interface AppProvidersProps {
  children: ReactNode;
}

const AppProviders = ({ children }: AppProvidersProps) => {
  useEffect(() => {
    setUnauthorizedHandler(() => {
      // Session expired: drop the user (ProtectedRoute redirects to /login)
      // and wipe cached data so the next login never sees stale student data.
      if (store.getState().auth.user) {
        store.dispatch(clearUser());
        queryClient.clear();
      }
    });
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    const selector =
      ".table-scroll, .result-subnav, .acad-nav-tabs, .MuiTableContainer-root, [style]";
    const managed = new Set<HTMLElement>();
    let frame = 0;

    const refresh = () => {
      frame = 0;
      const candidates = Array.from(
        document.querySelectorAll<HTMLElement>(selector),
      );
      const current = new Set(candidates);

      for (const element of managed) {
        if (current.has(element)) continue;
        element.removeEventListener("scroll", updateCue);
        resizeObserver.unobserve(element);
        element.classList.remove("has-horizontal-scroll-left", "has-horizontal-scroll-right");
        managed.delete(element);
      }

      for (const element of candidates) {
        const overflowX = getComputedStyle(element).overflowX;
        if (overflowX !== "auto" && overflowX !== "scroll") {
          if (managed.has(element)) {
            element.removeEventListener("scroll", updateCue);
            resizeObserver.unobserve(element);
            managed.delete(element);
          }
          element.classList.remove("has-horizontal-scroll-left", "has-horizontal-scroll-right");
          continue;
        }

        if (!managed.has(element)) {
          managed.add(element);
          element.addEventListener("scroll", updateCue, { passive: true });
          resizeObserver.observe(element);
        }
        updateElementCue(element);
      }
    };

    const updateElementCue = (element: HTMLElement) => {
      const canScroll = element.scrollWidth > element.clientWidth + 1;
      element.classList.toggle(
        "has-horizontal-scroll-left",
        canScroll && element.scrollLeft > 1,
      );
      element.classList.toggle(
        "has-horizontal-scroll-right",
        canScroll &&
          element.scrollLeft + element.clientWidth < element.scrollWidth - 1,
      );
    };

    function updateCue(event: Event) {
      updateElementCue(event.currentTarget as HTMLElement);
    }

    const resizeObserver = new ResizeObserver(() => scheduleRefresh());
    const scheduleRefresh = () => {
      if (frame) return;
      frame = requestAnimationFrame(refresh);
    };
    const mutationObserver = new MutationObserver(scheduleRefresh);
    mutationObserver.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class", "style"],
    });
    window.addEventListener("resize", scheduleRefresh);
    scheduleRefresh();

    return () => {
      mutationObserver.disconnect();
      resizeObserver.disconnect();
      window.removeEventListener("resize", scheduleRefresh);
      if (frame) cancelAnimationFrame(frame);
      for (const element of managed) {
        element.removeEventListener("scroll", updateCue);
        element.classList.remove("has-horizontal-scroll-left", "has-horizontal-scroll-right");
      }
    };
  }, []);

  return (
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider theme={theme}>
          <InstitutionSettingsProvider>
            <AuthInitializer>{children}</AuthInitializer>
          </InstitutionSettingsProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </Provider>
  );
};

export default AppProviders;
