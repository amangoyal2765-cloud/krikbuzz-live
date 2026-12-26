
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Activity, UserCircle, LogOut, ChevronDown } from "lucide-react";

function Navbar() {
  const navigate = useNavigate();

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem("user");

    try {
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const updateUser = () => {
      const savedUser = localStorage.getItem("user");

      try {
        setUser(savedUser ? JSON.parse(savedUser) : null);
      } catch {
        setUser(null);
      }
    };

    window.addEventListener("authChanged", updateUser);
    window.addEventListener("storage", updateUser);

    return () => {
      window.removeEventListener("authChanged", updateUser);
      window.removeEventListener("storage", updateUser);
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");

    setUser(null);
    setMenuOpen(false);

    window.dispatchEvent(new Event("authChanged"));

    navigate("/login");
  };

  return (
    <nav className="border-b border-white/10 bg-slate-950">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-2">
          <Activity className="text-green-400" size={28} />

          <span className="text-xl font-bold">
            Krikbuzz <span className="text-green-400">Live</span>
          </span>
        </Link>

        {/* Navigation Links */}
        <div className="hidden items-center gap-8 md:flex">
          <Link to="/" className="text-green-400">
            Home
          </Link>

          <a href="#matches" className="text-slate-300 hover:text-white">
            Matches
          </a>

          <a href="#features" className="text-slate-300 hover:text-white">
            Features
          </a>
        </div>

        {/* Authentication Section */}
        <div className="flex items-center gap-3">

          {!user ? (
            <>
              <Link
                to="/login"
                className="hidden rounded-lg border border-white/20 px-4 py-2 text-sm hover:bg-white/10 sm:block"
              >
                Login
              </Link>

              <Link
                to="/signup"
                className="rounded-lg bg-green-500 px-4 py-2 text-sm font-semibold text-black hover:bg-green-400"
              >
                Sign Up
              </Link>
            </>
          ) : (
            <div className="relative">

              <button
                onClick={() => setMenuOpen((previous) => !previous)}
                className="flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 hover:bg-white/10"
              >
                <UserCircle size={21} className="text-green-400" />

                <span className="max-w-28 truncate text-sm text-white">
                  {user.name || "User"}
                </span>

                <ChevronDown size={16} className="text-slate-400" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 z-50 mt-2 w-52 rounded-xl border border-white/10 bg-slate-900 p-2 shadow-xl">

                  <div className="border-b border-white/10 px-3 py-3">
                    <p className="text-sm font-semibold text-white">
                      {user.name || "User"}
                    </p>

                    <p className="mt-1 truncate text-xs text-slate-400">
                      {user.email || ""}
                    </p>
                  </div>

                  <Link
                    to="/dashboard"
                    onClick={() => setMenuOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-slate-300 hover:bg-white/10 hover:text-white"
                  >
                    Dashboard
                  </Link>

                  <button
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-white/10"
                  >
                    <LogOut size={16} />
                    Logout
                  </button>

                </div>
              )}

            </div>
          )}

        </div>
      </div>
    </nav>
  );
}

export default Navbar;
