// Every route of the app, matching the screen map in HANDOFF.md › Screen map.
import { createBrowserRouter, Outlet, type RouteObject } from "react-router";
import { TabLayout } from "./layouts/TabLayout";
import { DetailLayout } from "./layouts/DetailLayout";
import { Placeholder } from "./Placeholder";
import { AccountNeededSheet } from "../features/auth/AccountNeeded";
import { Home } from "../features/home/Home";
import { HowToStart } from "../features/onboarding/HowToStart";
import { CardPage } from "../features/cards/CardPage";
import { RulesPage } from "../features/cards/RulesPage";
import { SearchPage } from "../features/search/SearchPage";
import { CollectionPage } from "../features/collection/CollectionPage";
import { CollectionSheets } from "../features/collection";
import { ImportPage } from "../features/import/ImportPage";
import { ReviewPage } from "../features/import/ReviewPage";
import { ScanPage } from "../features/scan/ScanPage";
import { DecksPage } from "../features/decks/DecksPage";
import { DeckPage } from "../features/decks/DeckPage";
import { DeckSheets } from "../features/decks/DeckSheets";
import { DeckDetailsPage } from "../features/decks/DeckDetailsPage";
import { EditDeckPage } from "../features/decks/EditDeckPage";
import { MissingPage, SwapsPage } from "../features/decks/MissingPage";
import { SortTrayPage } from "../features/decks/SortTrayPage";
import { GamePage } from "../features/play/GamePage";
import { JoinPage } from "../features/play/JoinPage";
import { PlaySetupPage } from "../features/play/PlaySetupPage";
import { RecapPage } from "../features/play/RecapPage";
import { TablePage } from "../features/play/TablePage";
import { FriendsListPage, FriendsPage, FriendsSearchPage, InvitePage } from "../features/friends/FriendsPage";
import { PlayerCollectionPage, PlayerDeckPage, PlayerPage } from "../features/friends/PlayerPages";
import { ComposeExchangePage, ExchangePage, ExchangesPage } from "../features/friends/ExchangePages";
import { AboutPage, TermsPage } from "../features/profile/AboutPages";
import { CardPreview } from "../components/ui/CardPreview";
import { AppTheme } from "../features/profile/AppTheme";
import { EditProfilePage } from "../features/profile/EditProfilePage";
import { ProfilePage } from "../features/profile/ProfilePage";
import { SettingsPage } from "../features/profile/SettingsPage";
import { NewDeckPage } from "../features/decks/NewDeckPage";
import { Welcome } from "../features/onboarding/Welcome";

// shortcut: every screen is a Placeholder with its title; each one is replaced by its feature page as we build it.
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
    children: [
      // First run: Welcome / Sign up / Log in (?mode=), full screen, no nav.
      { path: "/welcome", element: <Welcome /> },
      // Scan: the camera fills the screen, no nav.
      { path: "/scan", element: <ScanPage /> },
      // Sort tray: the card fills the screen, no nav.
      { path: "/decks/sort", element: <SortTrayPage /> },
      // Game table: the seats fill the screen, no nav.
      { path: "/play/table", element: <TablePage /> },
      { path: "/play/game", element: <GamePage /> },
      {
        // Main places: BottomNav on phone.
        element: <TabLayout />,
        children: [
          { path: "/", element: <Home /> },
          { path: "/collection", element: <CollectionPage /> },
          { path: "/collection/wishlist", element: <CollectionPage /> },
          { path: "/decks", element: <DecksPage /> },
          { path: "/friends", element: <FriendsPage /> },
          { path: "/friends/list", element: <FriendsListPage /> },
          { path: "/friends/search", element: <FriendsSearchPage /> },
          { path: "/friends/exchanges", element: <ExchangesPage /> },
          // Search has the BottomNav (Figma 04 · Search), with no tab active.
          { path: "/search", element: <SearchPage /> },
          ...(showcase ? [{ path: "/components", lazy: async () => ({ Component: (await import("./showcase/Showcase")).Showcase }) }] : []),
        ],
      },
      {
        element: <DetailLayout />,
        children: [
          { path: "/start", element: <HowToStart /> },
          { path: "/card/:id", element: <CardPage /> },
          { path: "/card/:id/rules", element: <RulesPage /> },
          { path: "/import", element: <ImportPage /> },
          { path: "/import/review", element: <ReviewPage /> },
          { path: "/decks/new", element: <NewDeckPage /> },
          { path: "/deck/:id", element: <DeckPage /> },
          { path: "/deck/:id/edit", element: <EditDeckPage /> },
          { path: "/deck/:id/details", element: <DeckDetailsPage /> },
          { path: "/deck/:id/missing", element: <MissingPage /> },
          { path: "/deck/:id/swaps", element: <SwapsPage /> },
          { path: "/u/:user", element: <PlayerPage /> },
          { path: "/u/:user/collection", element: <PlayerCollectionPage /> },
          { path: "/u/:user/deck/:id", element: <PlayerDeckPage /> },
          { path: "/friends/invite", element: <InvitePage /> },
          { path: "/give/new", element: <ComposeExchangePage kind="gift" /> },
          { path: "/lend/new", element: <ComposeExchangePage kind="loan" /> },
          { path: "/gift/:id", element: <ExchangePage /> },
          { path: "/loan/:id", element: <ExchangePage /> },
          { path: "/trade/new", element: <ComposeExchangePage kind="trade" /> },
          { path: "/trade/:id/edit", element: <ComposeExchangePage kind="trade" /> },
          { path: "/trade/:id", element: <ExchangePage /> },
          { path: "/me", element: <ProfilePage /> },
          { path: "/me/edit", element: <EditProfilePage /> },
          { path: "/settings", element: <SettingsPage /> },
          { path: "/settings/about", element: <AboutPage /> },
          { path: "/settings/terms", element: <TermsPage /> },
          page("/waitlist", "Waitlist"),
          { path: "/play", element: <PlaySetupPage /> },
          { path: "/play/recap", element: <RecapPage /> },
          { path: "/join/:gameId", element: <JoinPage /> },
          ...(showcase ? [{ path: "/components/detail", lazy: async () => ({ Component: (await import("./showcase/Showcase")).ShowcaseDetail }) }] : []),
          page("*", "Not found"),
        ],
      },
    ],
  },
]);
