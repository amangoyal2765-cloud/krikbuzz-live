
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Activity,
  Menu,
  X,
  LogOut,
  LayoutDashboard,
  Radio,
  ChevronDown,
  UserRound,
  Mail,
} from "lucide-react";

function Navbar() {
  const [user, setUser] = useState(() =>
    JSON.parse(localStorage.getItem("user") || "null")
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const dropdownRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const syncUser = () => {
      setUser(JSON.parse(localStorage.getItem("user") || "null"));
    };

    window.addEventListener("authChanged", syncUser);
    window.addEventListener("storage", syncUser);

    return () => {
      window.removeEventListener("authChanged", syncUser);
      window.removeEventListener("storage", syncUser);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setDropdownOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const logout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");

    window.dispatchEvent(new Event("authChanged"));

    setUser(null);
    setDropdownOpen(false);
    setMenuOpen(false);

    navigate("/login");
  };

  const linkClass = (path) =>
    `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
      location.pathname === path
        ? "bg-green-400/10 text-green-400"
        : "text-slate-400 hover:bg-white/5 hover:text-white"
    }`;

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.07] bg-[#080d18]/90 backdrop-blur-xl">
      <nav className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 md:px-8">

        {/* BRAND */}
        <Link to="/dashboard" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-400 text-[#07120c] shadow-lg shadow-green-500/20">
            <Activity size={23} strokeWidth={2.8} />
          </div>

          <div>
            <div className="display-font text-xl font-bold tracking-tight text-white">
              KRIKBUZZ<span className="text-green-400">.</span>
            </div>
            <div className="text-[9px] font-bold tracking-[.24em] text-slate-500">
              LIVE CRICKET CENTRE
            </div>
          </div>
        </Link>

        {/* DESKTOP NAVIGATION */}
        <div className="hidden items-center gap-2 md:flex">
          <Link to="/dashboard" className={linkClass("/dashboard")}>
            <LayoutDashboard size={16} />
            Dashboard
          </Link>

          <a
            href="/dashboard#matches"
            className={linkClass("/matches")}
          >
            <Radio size={16} />
            Live Matches
          </a>
        </div>

        {/* DESKTOP USER MENU */}
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <div className="relative" ref={dropdownRef}>

              <button
                type="button"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                aria-expanded={dropdownOpen}
                className={`flex items-center gap-2 rounded-full border px-3 py-2 transition ${
                  dropdownOpen
                    ? "border-green-400/30 bg-green-400/10"
                    : "border-white/10 bg-white/[0.04] hover:bg-white/[0.08]"
                }`}
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-green-400/15 text-xs font-bold text-green-400">
                  {(user.name || "F").charAt(0).toUpperCase()}
                </div>

                <span className="max-w-28 truncate text-sm font-semibold text-slate-200">
                  {user.name || "Fan"}
                </span>

                <ChevronDown
                  size={14}
                  className={`text-slate-500 transition-transform ${
                    dropdownOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {dropdownOpen && (
                <div className="absolute right-0 top-full z-50 mt-3 w-72 overflow-hidden rounded-2xl border border-white/10 bg-[#111a2a] shadow-2xl shadow-black/50">

                  <div className="border-b border-white/[0.07] p-4">
                    <p className="mb-3 text-[10px] font-bold tracking-[0.18em] text-slate-500">
                      YOUR ACCOUNT
                    </p>

                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-green-400/15 text-lg font-bold text-green-400">
                        {(user.name || "F").charAt(0).toUpperCase()}
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-white">
                          {user.name || "Fan"}
                        </p>
                        <p className="text-xs text-slate-500">
                          Krikbuzz Member
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-3 rounded-lg bg-white/[0.04] p-3">
                      <Mail size={16} className="shrink-0 text-green-400" />

                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold text-slate-500">
                          EMAIL ADDRESS
                        </p>
                        <p className="truncate text-xs text-slate-200">
                          {user.email || "Email unavailable"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-2">
                    <button
                      type="button"
                      onClick={logout}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold text-red-400 transition hover:bg-red-400/10"
                    >
                      <LogOut size={17} />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white"
              >
                Login
              </Link>

              <Link
                to="/signup"
                className="rounded-lg bg-green-400 px-5 py-2.5 text-sm font-bold text-[#07120c] transition hover:bg-green-300"
              >
                Join Now
              </Link>
            </>
          )}
        </div>

        {/* MOBILE MENU BUTTON */}
        <button
          onClick={() => setMenuOpen(!menuOpen)}
          className="rounded-lg border border-white/10 p-2 text-slate-300 md:hidden"
          aria-label="Toggle navigation"
        >
          {menuOpen ? <X size={21} /> : <Menu size={21} />}
        </button>
      </nav>

      {/* MOBILE NAVIGATION */}
      {menuOpen && (
        <div className="border-t border-white/10 bg-[#0d1422] p-4 md:hidden">
          <div className="flex flex-col gap-2">

            <Link to="/dashboard" className={linkClass("/dashboard")}>
              Dashboard
            </Link>

            <a
              href="/dashboard#matches"
              className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-400 hover:text-white"
            >
              Live Matches
            </a>

            {user ? (
              <>
                <div className="mt-2 rounded-xl border border-white/10 bg-white/[0.04] p-4">
                  <div className="flex items-center gap-3">
                    <UserRound size={19} className="text-green-400" />

                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white">
                        {user.name || "Fan"}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {user.email || "Email unavailable"}
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  onClick={logout}
                  className="flex items-center gap-2 rounded-lg px-3 py-3 text-left text-sm font-semibold text-red-400"
                >
                  <LogOut size={16} />
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3 py-2 text-sm text-slate-300"
                >
                  Login
                </Link>

                <Link
                  to="/signup"
                  className="rounded-lg bg-green-400 px-3 py-3 text-center text-sm font-bold text-black"
                >
                  Join Now
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
