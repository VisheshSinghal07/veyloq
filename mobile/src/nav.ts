import { createContext, useContext } from "react";

export type Tab = "home" | "pages" | "card" | "contacts" | "account";
export type Route = { name: "page"; id: string } | { name: "edit"; id: string } | { name: "saved"; id: string };
export type Nav = {
  go: (tab: Tab, extra?: { cardPage?: string }) => void;
  open: (route: Route) => void;
  back: () => void;
  /** The page the card tab should start on. */
  cardPage?: string;
};
export const NavContext = createContext<Nav>(null!);
export const useNav = () => useContext(NavContext);
