import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { characters } from "./catalog";
import { collectionTab, decode, download, downloadJson, encode, storageKey } from "./collection";
import { DetailsContext, exportRecords, readDetails, saveDetailRows, saveDetails } from "./characterDetails";
import CharacterModal from "./containers/CharacterModal";
import useMerchandise from "./useMerchandise";
import CollectionPage from "./containers/CollectionPage";
import BrowsePage from "./containers/BrowsePage";
import { FavoritesContext } from "./components/FavoriteButton";
import { VisitsContext } from "./components/VisitedButtons";
import CollectionStats from "./components/CollectionStats";

import SettingsPage from "./containers/SettingsPage";

const icons = { Map: "⌖", List: "☰", Tiles: "▦" };
const sortOptions = [
  ["prefecture", "Prefecture"],
  ["visited", "Visited"],
  ["favorites", "Favorites"],
];
const themeKey = "collection-log.theme";
const emptyCollection = { obtained: [], obtained_panels: [], obtained_collabs: [], favorites: [], visited: [] };

function savedTheme() {
  try {
    return localStorage.getItem(themeKey) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function loadLocal() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === null) return emptyCollection;
    const data = Object.fromEntries(Object.entries(decode(saved)).filter(([, ids]) => ids !== undefined));
    return { ...emptyCollection, ...data };
  } catch {
    return null;
  }
}

export default function App() {
  const [view, setView] = useState("Map");
  const [browseSort, setBrowseSort] = useState("prefecture");
  const [query, setQuery] = useState("");
  const browseSearch = useRef(null);
  const focusBrowseSearch = useRef(false);
  useLayoutEffect(() => {
    if (focusBrowseSearch.current && browseSearch.current) {
      focusBrowseSearch.current = false;
      browseSearch.current.focus();
    }
  });
  const [region, setRegion] = useState("");
  const [menu, setMenu] = useState(null);
  const menuButton = useRef(null);
  const menuPanel = useRef(null);
  useEffect(() => {
    if (!menu) return;
    function dismissOutside(event) {
      if (!menuButton.current?.contains(event.target) && !menuPanel.current?.contains(event.target)) {
        setMenu(null);
      }
    }
    document.addEventListener("pointerdown", dismissOutside, true);
    return () => document.removeEventListener("pointerdown", dismissOutside, true);
  }, [menu]);
  const [theme, setTheme] = useState(savedTheme);
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content",
      theme === "dark" ? "#211b30" : "#564a7e");
  }, [theme]);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      localStorage.setItem(themeKey, next);
    } catch {
      // Keep the selected theme for this session.
    }
  }
  const [route, setRoute] = useState(location.hash);
  const [profileFlight, setProfileFlight] = useState(null);
  const [profileBackground, setProfileBackground] = useState(() =>
    history.state?.profileBackground ?? "",
  );
  const [initial] = useState(loadLocal);
  const [collectionData, setCollectionData] = useState(initial ?? emptyCollection);
  const { favorites, visited } = collectionData;
  const visitedIds = useMemo(() => new Set(visited), [visited]);
  const merchandise = useMerchandise();
  const [unreadable, setUnreadable] = useState(initial === null);
  const [dirty, setDirty] = useState(false);
  const error = unreadable
    ? "Could not read your saved collection. Collection changes are paused until it can be read or you restore a backup."
    : dirty ? "Autosave failed. Export your collection before leaving." : "";
  const [detailEdits, setDetailEdits] = useState(() => {
    try {
      return readDetails();
    } catch {
      // Browsing still works when storage is unavailable. Saving will report the error.
      return new Map();
    }
  });

  function saveProfileDetails(record, exportFile) {
    const updated = saveDetails(record);
    setDetailEdits(updated);
    if (exportFile) {
      const rows = exportRecords(characters, updated);
      downloadJson("imgandurls.json", JSON.stringify(rows, null, 2));
    }
  }
  useEffect(() => {
    function changeRoute() {
      const next = location.hash;
      if (next === route) return;
      setRoute(next);
      setMenu(null);
      setProfileFlight(null);
      if (next.startsWith("#character/")) {
        setProfileBackground(history.state?.profileBackground ?? route);
      } else if (!route.startsWith("#character/") && !(collectionTab(next) && collectionTab(route))) {
        window.scrollTo(0, 0);
      }
    }
    window.addEventListener("hashchange", changeRoute);
    window.addEventListener("popstate", changeRoute);
    return () => {
      window.removeEventListener("hashchange", changeRoute);
      window.removeEventListener("popstate", changeRoute);
    };
  }, [route]);

  function openProfile(hash, flight = null) {
    history.pushState({ profileBackground: route }, "", hash);
    setProfileBackground(route);
    setProfileFlight(flight);
    setRoute(hash);
    setMenu(null);
  }

  const closeProfile = useCallback(() => {
    if (typeof history.state?.profileBackground === "string") {
      history.back();
    } else {
      // A shared profile URL has no in-app history entry to step back to.
      history.replaceState(null, "", profileBackground || location.pathname + location.search);
      setRoute(profileBackground);
      setProfileFlight(null);
    }
  }, [profileBackground]);

  function followProfileLink(event) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey ||
      event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#character/"]');
    if (!link) return;
    event.preventDefault();
    openProfile(link.hash);
  }

  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    const sync = (e) => {
      if (e.storageArea === localStorage && (e.key === storageKey || e.key === null)) {
        const local = loadLocal();
        setUnreadable(local === null);
        if (local && !dirty) setCollectionData(local);
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [dirty]);
  function save(next) {
    setCollectionData(next);
    try {
      localStorage.setItem(storageKey, encode(next));
      setDirty(false);
    } catch {
      setDirty(true);
    }
  }
  function toggleId(field, id) {
    // A write from another tab may arrive before its storage event.
    const local = loadLocal();
    setUnreadable(local === null);
    if (local === null) return false;
    const base = dirty ? collectionData : local;
    const current = base[field];
    const next = current.includes(id) ? current.filter(value => value !== id) : [...current, id];
    save({ ...base, [field]: next });
    return true;
  }
  function browse(nextView) {
    setView(nextView);
    setMenu(null);
    if (location.hash) location.hash = "";
  }
  function findCharacter() {
    focusBrowseSearch.current = true;
    browse("List");
  }
  function choose(r) {
    setRegion(r.ja);
  }
  function restoreCollection(records) {
    download(collectionData);
    // Keep selections for fields that older backups did not include.
    const restored = Object.fromEntries(Object.entries(records).filter(([, ids]) => ids !== undefined));
    const next = { ...collectionData, ...restored };
    localStorage.setItem(storageKey, encode(next));
    setCollectionData(next);
    setDirty(false);
    setUnreadable(false);
  }

  const current = characters.find((c) => route === "#character/" + c.source_id);
  const backgroundRoute = current ? profileBackground : route;
  const activeCollectionTab = collectionTab(backgroundRoute);

  const settings = backgroundRoute === "#settings";
  const browsing = !activeCollectionTab && !settings;

  const viewSwitcher = (
    <nav className="switch" aria-label="Browse views">
      {Object.entries(icons).map(([v, i]) => (
        <button
          key={v}
          aria-pressed={browsing && view === v}
          onClick={() => browse(v)}
        >
          <span aria-hidden="true">{i}</span>
          {v}
        </button>
      ))}
    </nav>
  );
  return (
    <DetailsContext.Provider value={detailEdits}>
    <FavoritesContext.Provider value={{ ids: favorites, toggle: id => toggleId("favorites", id) }}>
    <VisitsContext.Provider value={{ visited: visitedIds, toggle: id => toggleId("visited", id) }}>
      <header>
        <button
          className="brand"
          onClick={() => {
            setQuery("");
            setRegion("");
            browse("Map");
          }}
        >
          <span className="seal">♨</span>
          <span>
            Collection Log
          </span>
        </button>
        {viewSwitcher}
        {browsing && view !== "Map" && <label className="search">
          <span aria-hidden="true">⚲</span>
          <input
            type="search"
            ref={browseSearch}
            aria-label="Search characters, onsens or prefectures"
            placeholder="Search characters, onsens, prefectures…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>}
        <CollectionStats collectionData={collectionData} activeTab={activeCollectionTab} />
      </header>
      <button
        className="folder"
        ref={menuButton}
        aria-expanded={Boolean(menu)}
        onClick={() => setMenu(menu ? null : "main")}
      >
        Menu
      </button>
      {menu === "sort" ? (
        <nav className="drawer" ref={menuPanel} aria-label="Sort by"
          onKeyDown={event => { if (event.key === "Escape") setMenu("main"); }}>
          <button type="button" autoFocus onClick={() => setMenu("main")}>← Back</button>
          {sortOptions.map(([value, label]) => (
            <button key={value} type="button" className="browse-sort-choice"
              aria-pressed={browseSort === value} onClick={() => {
                setBrowseSort(value);
                setMenu(null);
                menuButton.current?.focus({ preventScroll: true });
              }}>
              {label}{browseSort === value && <span aria-hidden="true">✓</span>}
            </button>
          ))}
        </nav>
      ) : menu === "main" && (
        <nav className="drawer" ref={menuPanel} aria-label="Main menu">
          {browsing && view !== "Map" && (
            <button type="button" autoFocus className="browse-sort-choice" onClick={() => setMenu("sort")}>
              Sort by <span aria-hidden="true">›</span>
            </button>
          )}
          <a href="#collection" onClick={() => setMenu(null)}>
            My collection
          </a>
          <a href="#settings" onClick={() => setMenu(null)}>Data management</a>
          <button className="theme-toggle" type="button" role="switch"
            aria-checked={theme === "dark"} onClick={toggleTheme}>
            Dark mode <span aria-hidden="true" />
          </button>
        </nav>
      )}
      <main onClick={followProfileLink}>
        {error && (
          <p role="alert">
            {error} <button onClick={() => download(collectionData)}>Export JSON</button>
          </p>
        )}
        {settings && (
          <SettingsPage
            merchandise={merchandise}
            collectionData={collectionData}
            detailEdits={detailEdits}
            restoreCollection={restoreCollection}
            importImages={records => setDetailEdits(saveDetailRows(records, { recoverMalformedCache: true }))}
          />
        )}
        {activeCollectionTab && (
          <CollectionPage
            activeTab={activeCollectionTab}
            catalog={merchandise.data}
            collectionData={collectionData}
            onToggle={toggleId}
          />
        )}
        {browsing && (
          <BrowsePage
            onFindCharacter={findCharacter}
            sortBy={browseSort}
            favorites={favorites}
            visited={visitedIds}
            view={view}
            query={query}
            region={region}
            choose={choose}
            clearRegion={() => setRegion("")}
            openProfile={flight => openProfile(flight.hash, flight.rect ? flight : null)}
            profileOpen={Boolean(current)}
          />
        )}
        <footer>
          <span>This is an independent fan work &amp; is not affiliated with © ONSEN MUSUME PROJECT in any way.</span>
          {view === "Map" && browsing && (
            <span>
              Map adapted from{" "}
              <a href="https://mapsvg.com/maps/japan">MapSVG</a> / SVG Maps ·{" "}
              <a href="https://creativecommons.org/licenses/by/4.0/">
                CC BY 4.0
              </a>
            </span>
          )}
        </footer>
      </main>
      {current && (
        <CharacterModal key={current.source_id} character={current} flight={profileFlight}
          catalog={merchandise.data}
          onClose={closeProfile} onSaveDetails={saveProfileDetails}
          collectionData={collectionData} onToggle={toggleId} />
      )}
    </VisitsContext.Provider>
    </FavoritesContext.Provider>
    </DetailsContext.Provider>
  );
}
