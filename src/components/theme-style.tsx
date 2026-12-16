import { themeCss, type Theme } from "@/lib/theme";

/** Applies a theme to the whole page. The values are validated colours and fixed lists. */
export function ThemeStyle({ theme }: { theme: Theme }) {
  return <style dangerouslySetInnerHTML={{ __html: themeCss(theme) }} />;
}
