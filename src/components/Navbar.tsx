import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { navEN } from "../contents/NavContent";
import { useReducedMotion } from "../hooks/useReducedMotion";
import LogoLight from "../assets/logo/B401_transparent.webp";

const MAX_NAV_OFFSET = 70;

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [isFullyHidden, setIsFullyHidden] = useState(false);
  const reduceMotion = useReducedMotion();
  const headerRef = useRef<HTMLElement>(null);
  const offsetYRef = useRef(0);
  const rafIdRef = useRef<number | null>(null);

  const [isDarkMode, setIsDarkMode] = useState(() => {
    return (
      localStorage.theme === "dark" ||
      (!("theme" in localStorage) &&
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches)
    );
  });

  const t = navEN;
  const { section } = useParams<{ section?: string }>();
  const activeSection = section || "home";

  const applyHeaderOffset = useCallback((nextOffset: number) => {
    offsetYRef.current = nextOffset;
    if (headerRef.current) {
      headerRef.current.style.transform = `translateY(${nextOffset}px)`;
    }
    const hidden = nextOffset <= -MAX_NAV_OFFSET;
    setIsFullyHidden((prev) => (prev === hidden ? prev : hidden));
  }, []);

  const showNavbar = useCallback(() => {
    if (offsetYRef.current !== 0 || isFullyHidden) {
      applyHeaderOffset(0);
    }
  }, [applyHeaderOffset, isFullyHidden]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute("content", isDarkMode ? "dark" : "light");
    }
  }, [isDarkMode]);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "theme" && e.newValue) {
        setIsDarkMode(e.newValue === "dark");
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  useEffect(() => {
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const delta = currentScrollY - lastScrollY;
      lastScrollY = currentScrollY;

      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }

      rafIdRef.current = requestAnimationFrame(() => {
        rafIdRef.current = null;
        if (menuOpen || currentScrollY <= 20) {
          if (offsetYRef.current !== 0) {
            applyHeaderOffset(0);
          }
          return;
        }

        const next = Math.min(0, Math.max(-MAX_NAV_OFFSET, offsetYRef.current - delta));
        if (next !== offsetYRef.current) {
          applyHeaderOffset(next);
        }
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, [menuOpen, applyHeaderOffset]);

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add("dark");
        localStorage.theme = "dark";
      } else {
        document.documentElement.classList.remove("dark");
        localStorage.theme = "light";
      }
      return next;
    });
  };

  const navLinks = [
    { label: t.home, path: "home" },
    { label: t.research, path: "research" },
    { label: t.highlight, path: "highlight" },
    { label: t.facility, path: "equipment" },
    { label: t.practicums, path: "practicums" },
    { label: t.members, path: "members" },
  ];

  const renderThemeSwitch = (extraClasses: string) => (
    <button
      type="button"
      role="switch"
      aria-checked={isDarkMode}
      onClick={toggleDarkMode}
      className={`no-invert relative flex items-center w-14 h-8 rounded-full border transition-colors duration-300 focus-ring before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[''] ${
        isDarkMode ? "bg-zinc-800 border-zinc-700" : "bg-zinc-200 border-zinc-300"
      } ${extraClasses}`}
      aria-label="Toggle Dark Mode"
    >
      <div
        className={`absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white shadow-sm flex items-center justify-center transition-transform duration-300 ${
          isDarkMode ? "translate-x-6" : "translate-x-0"
        }`}
      >
        {isDarkMode ? (
          <svg aria-hidden="true" className="w-3.5 h-3.5 text-zinc-900" fill="currentColor" viewBox="0 0 20 20">
            <path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
          </svg>
        ) : (
          <svg aria-hidden="true" className="w-4 h-4 text-zinc-900" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4.22 4.22a1 1 0 011.415 1.415l-.708.708a1 1 0 01-1.414-1.414l.707-.708zM17 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zm-4.22 4.22a1 1 0 01-1.415 1.415l-.708-.708a1 1 0 011.414-1.414l.707.708zM10 17a1 1 0 01-1-1v-1a1 1 0 112 0v1a1 1 0 01-1 1zm-4.22-4.22a1 1 0 01-1.415-1.415l.708-.708a1 1 0 011.414 1.414l-.707.708zM3 10a1 1 0 011-1h1a1 1 0 110 2H4a1 1 0 01-1-1zM5.78 5.78a1 1 0 011.414-1.414l.708.708a1 1 0 01-1.415 1.415l-.708-.708zM10 5a5 5 0 100 10 5 5 0 000-10z"
              clipRule="evenodd"
            />
          </svg>
        )}
      </div>
    </button>
  );

  return (
    <header
      ref={headerRef}
      onFocus={showNavbar}
      className={`fixed top-0 left-0 right-0 z-50 bg-white dark:bg-zinc-950 border-b border-hairline py-3 md:py-4 shadow-sm dark:shadow-black/20 ${
        isFullyHidden ? "pointer-events-none" : ""
      }`}
    >
      <nav aria-label="Primary" className="w-full nav-edge-px flex items-center justify-between">
        {/* Logo */}
        <Link
          to="/"
          onClick={() => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" })}
          className="flex items-center gap-3 group min-h-[44px] focus-ring"
        >
          <img
            src={LogoLight}
            alt="B401 Robotics logo"
            width={40}
            height={40}
            loading="eager"
            className="w-10 h-10 object-contain dark:invert transition-[filter] duration-300"
          />
          <span className="font-display font-semibold fg text-sm hidden sm:block leading-tight whitespace-pre-line">
            {t.labName}
          </span>
        </Link>

        {/* Desktop Links */}
        <ul className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => {
            const isActive = activeSection === link.path;
            return (
              <li key={link.path}>
                <Link
                  to={link.path === "home" ? "/" : `/${link.path}`}
                  aria-current={isActive ? "page" : undefined}
                  className={`group relative px-4 py-2 min-h-[44px] flex items-center text-sm transition-colors duration-200 font-medium focus-ring ${
                    isActive
                      ? "fg"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                  }`}
                >
                  {link.label}
                  {/* Underline — scales in on hover, always visible when active */}
                  <span
                    className={`absolute bottom-1 left-4 right-4 h-0.5 origin-left rounded-full bg-zinc-900 dark:bg-zinc-100 transition-transform duration-300 ease-out ${
                      isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                    }`}
                  />
                </Link>
              </li>
            );
          })}
        </ul>

        {/* Right side: Dark mode toggle (desktop) */}
        <div className="hidden md:flex items-center gap-3">
          {renderThemeSwitch("")}
        </div>

        {/* Mobile: dark mode + hamburger */}
        <div className="md:hidden flex items-center gap-3">
          {renderThemeSwitch("")}

          {/* Hamburger */}
          <button
            id="mobile-menu-btn"
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex flex-col justify-center gap-1.5 p-3 min-h-[44px] min-w-[44px] rounded-none border border-hairline hover:bg-zinc-100 dark:bg-white/5 dark:hover:bg-white/10 focus-ring transition-colors duration-200"
            aria-label="Toggle menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
          >
            <span
              className={`block w-5 h-0.5 bg-zinc-900 dark:bg-zinc-100 transition-all duration-300 ${
                menuOpen ? "rotate-45 translate-y-2" : ""
              }`}
            />
            <span
              className={`block w-5 h-0.5 bg-zinc-900 dark:bg-zinc-100 transition-all duration-300 ${
                menuOpen ? "opacity-0" : ""
              }`}
            />
            <span
              className={`block w-5 h-0.5 bg-zinc-900 dark:bg-zinc-100 transition-all duration-300 ${
                menuOpen ? "-rotate-45 -translate-y-2" : ""
              }`}
            />
          </button>
        </div>
      </nav>

      {/* Mobile Menu */}
      <div
        id="mobile-menu"
        aria-hidden={!menuOpen}
        className={`md:hidden grid transition-[grid-template-rows,opacity] duration-300 ease-out bg-white dark:bg-zinc-950 ${
          menuOpen ? "grid-rows-[1fr] opacity-100 border-t border-hairline" : "grid-rows-[0fr] opacity-0 pointer-events-none"
        }`}
      >
        <div className="overflow-hidden">
          <div className="px-6 py-4 flex flex-col gap-1">
            {navLinks.map((link) => {
              const isActive = activeSection === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path === "home" ? "/" : `/${link.path}`}
                  onClick={() => setMenuOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  tabIndex={menuOpen ? undefined : -1}
                  className={`group relative px-4 py-3 min-h-[44px] flex items-center text-sm transition-colors duration-200 font-medium focus-ring ${
                    isActive
                      ? "fg"
                      : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute bottom-1 left-4 right-4 h-0.5 origin-left rounded-full bg-zinc-900 dark:bg-zinc-100 transition-transform duration-300 ease-out ${
                      isActive ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
                    }`}
                  />
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </header>
  );
}
