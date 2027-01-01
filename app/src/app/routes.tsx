// Every route of the app, matching the screen map in HANDOFF.md › Screen map.
import type { ComponentType } from "react";
import { createBrowserRouter, Outlet, type RouteObject } from "react-router";
import { AppLayout, MAIN_PLACE } from "./layouts/AppLayout";
import { PageError } from "./PageError";
import { Placeholder } from "./Placeholder";
import { AccountNeededSheet } from "../features/auth/AccountNeeded";
import { Home } from "../features/home/Home";
import { CollectionSheets } from "../features/collection";
import { DeckSheets } from "../features/decks/DeckSheets";
import { CardPreview } from "../components/ui/CardPreview";
import { AppTheme } from "../features/profile/AppTheme";

// Home comes with the app; every other page is its own file, fetched right after start so that opening it is instant.
const chunks: (() => Promise<unknown>)[] = [];
function chunk<M>(load: () => Promise<M>) {
  chunks.push(load);
  return (pick: (m: M) => ComponentType) => ({ lazy: async () => ({ Component: pick(await load()) }) });
}
const FETCH_AFTER_MS = 2000; // the splash and Home go first
window.addEventListener("load", () => setTimeout(() => chunks.forEach((load) => void load().catch(() => undefined)), FETCH_AFTER_MS));

const howToStart = chunk(() => import("../features/onboarding/HowToStart"));
const cardPage = chunk(() => import("../features/cards/CardPage"));
const rulesPage = chunk(() => import("../features/cards/RulesPage"));
const searchPage = chunk(() => import("../features/search/SearchPage"));
const collectionPage = chunk(() => import("../features/collection/CollectionPage"));
const importPage = chunk(() => import("../features/import/ImportPage"));
const reviewPage = chunk(() => import("../features/import/ReviewPage"));
const scanPage = chunk(() => import("../features/scan/ScanPage"));
const decksPage = chunk(() => import("../features/decks/DecksPage"));
const deckPage = chunk(() => import("../features/decks/DeckPage"));
const deckDetailsPage = chunk(() => import("../features/decks/DeckDetailsPage"));
const editDeckPage = chunk(() => import("../features/decks/EditDeckPage"));
const missingPage = chunk(() => import("../features/decks/MissingPage"));
const sortTrayPage = chunk(() => import("../features/decks/SortTrayPage"));
const gamePage = chunk(() => import("../features/play/GamePage"));
const joinPage = chunk(() => import("../features/play/JoinPage"));
const playSetupPage = chunk(() => import("../features/play/PlaySetupPage"));
const recapPage = chunk(() => import("../features/play/RecapPage"));
const tablePage = chunk(() => import("../features/play/TablePage"));
const friendsPage = chunk(() => import("../features/friends/FriendsPage"));
const playerPages = chunk(() => import("../features/friends/PlayerPages"));
const exchangePages = chunk(() => import("../features/friends/ExchangePages"));
const aboutPages = chunk(() => import("../features/profile/AboutPages"));
const editProfilePage = chunk(() => import("../features/profile/EditProfilePage"));
const profilePage = chunk(() => import("../features/profile/ProfilePage"));
const settingsPage = chunk(() => import("../features/profile/SettingsPage"));
const newDeckPage = chunk(() => import("../features/decks/NewDeckPage"));
const newPassword = chunk(() => import("../features/onboarding/NewPassword"));
const welcome = chunk(() => import("../features/onboarding/Welcome"));

// Component gallery: development and test links only. Vite replaces the flag at build time, so the
// launch build drops it (and its file) entirely.
const showcase = import.meta.env.DEV || import.meta.env.VITE_SHOWCASE === "1";

const page = (path: string, title: string): RouteObject => ({ path, element: <Placeholder title={title} /> });

export const router = createBrowserRouter([
  {
    // Root: overlays that any screen can open.
    element: (
      <>
        <Outlet />
        <AccountNeededSheet />
        <CollectionSheets />
        <DeckSheets />
        <AppTheme />
        <CardPreview />
      </>
    ),
    hydrateFallbackElement: <></>, // the splash covers the first page while its file arrives
    errorElement: <PageError />,
    children: [
      // First run: Welcome / Sign up / Log in (?mode=), full screen, no nav.
      { path: "/welcome", ...welcome((m) => m.Welcome) },
      { path: "/new-password", ...newPassword((m) => m.NewPassword) },
      // Scan: the camera fills the screen, no nav.
      { path: "/scan", ...scanPage((m) => m.ScanPage) },
      // Sort tray: the card fills the screen, no nav.
      { path: "/decks/sort", ...sortTrayPage((m) => m.SortTrayPage) },
      // Game table: the seats fill the screen, no nav.
      { path: "/play/table", ...tablePage((m) => m.TablePage) },
      { path: "/play/game", ...gamePage((m) => m.GamePage) },
      {
        element: <AppLayout />,
        children: [
          {
            // Main places: BottomNav on phone.
            handle: MAIN_PLACE,
            children: [
              { path: "/", element: <Home /> },
              { path: "/collection", ...collectionPage((m) => m.CollectionPage) },
              { path: "/collection/wishlist", ...collectionPage((m) => m.CollectionPage) },
              { path: "/decks", ...decksPage((m) => m.DecksPage) },
              { path: "/friends", ...friendsPage((m) => m.FriendsPage) },
              // Search has the BottomNav (Figma 04 · Search), with no tab active.
              { path: "/search", ...searchPage((m) => m.SearchPage) },
              ...(showcase ? [{ path: "/components", lazy: async () => ({ Component: (await import("./showcase/Showcase")).Showcase }) }] : []),
            ],
          },
          {
            children: [
              { path: "/start", ...howToStart((m) => m.HowToStart) },
              { path: "/card/:id", ...cardPage((m) => m.CardPage) },
              { path: "/card/:id/rules", ...rulesPage((m) => m.RulesPage) },
              { path: "/import", ...importPage((m) => m.ImportPage) },
              { path: "/import/review", ...reviewPage((m) => m.ReviewPage) },
              { path: "/decks/new", ...newDeckPage((m) => m.NewDeckPage) },
              { path: "/deck/:id", ...deckPage((m) => m.DeckPage) },
              { path: "/deck/:id/edit", ...editDeckPage((m) => m.EditDeckPage) },
              { path: "/deck/:id/details", ...deckDetailsPage((m) => m.DeckDetailsPage) },
              { path: "/deck/:id/missing", ...missingPage((m) => m.MissingPage) },
              { path: "/deck/:id/swaps", ...missingPage((m) => m.SwapsPage) },
              { path: "/u/:user", ...playerPages((m) => m.PlayerPage) },
              { path: "/u/:user/collection", ...playerPages((m) => m.PlayerCollectionPage) },
              { path: "/u/:user/deck/:id", ...playerPages((m) => m.PlayerDeckPage) },
              { path: "/friends/list", ...friendsPage((m) => m.FriendsListPage) },
              { path: "/friends/search", ...friendsPage((m) => m.FriendsSearchPage) },
              { path: "/friends/exchanges", ...exchangePages((m) => m.ExchangesPage) },
              { path: "/friends/invite", ...friendsPage((m) => m.InvitePage) },
              { path: "/give/new", ...exchangePages((m) => () => <m.ComposeExchangePage kind="gift" />) },
              { path: "/lend/new", ...exchangePages((m) => () => <m.ComposeExchangePage kind="loan" />) },
              { path: "/gift/:id", ...exchangePages((m) => m.ExchangePage) },
              { path: "/loan/:id", ...exchangePages((m) => m.ExchangePage) },
              { path: "/trade/new", ...exchangePages((m) => () => <m.ComposeExchangePage kind="trade" />) },
              { path: "/trade/:id/edit", ...exchangePages((m) => () => <m.ComposeExchangePage kind="trade" />) },
              { path: "/trade/:id", ...exchangePages((m) => m.ExchangePage) },
              { path: "/me", ...profilePage((m) => m.ProfilePage) },
              { path: "/me/edit", ...editProfilePage((m) => m.EditProfilePage) },
              { path: "/settings", ...settingsPage((m) => m.SettingsPage) },
              { path: "/settings/about", ...aboutPages((m) => m.AboutPage) },
              { path: "/settings/terms", ...aboutPages((m) => m.TermsPage) },
              { path: "/settings/privacy", ...aboutPages((m) => m.PrivacyPage) },
              page("/waitlist", "Waitlist"),
              { path: "/play", ...playSetupPage((m) => m.PlaySetupPage) },
              { path: "/play/recap", ...recapPage((m) => m.RecapPage) },
              { path: "/join/:gameId", ...joinPage((m) => m.JoinPage) },
              ...(showcase ? [{ path: "/components/detail", lazy: async () => ({ Component: (await import("./showcase/Showcase")).ShowcaseDetail }) }] : []),
              page("*", "Not found"),
            ],
          },
        ],
      },
    ],
  },
]);
