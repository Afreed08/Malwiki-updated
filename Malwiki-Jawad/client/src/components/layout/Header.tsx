import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, Search, Menu, X, Upload, BookOpen, User, LogOut, Settings, ChevronDown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { AuthDialog } from "./AuthDialog";
import { ProfileDialog } from "./ProfileDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const navLinks = [
  { href: "/", label: "Home", icon: Shield },
  { href: "/malware", label: "Malware Index", icon: BookOpen },
];

export function Header() {
  const [location] = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [authDialogOpen, setAuthDialogOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);

  const { user, logout, isAdmin } = useAuth();

  const openAuthDialog = (mode: "login" | "signup") => {
    setAuthMode(mode);
    setAuthDialogOpen(true);
  };

  const getUserInitials = (username: string) => {
    return username
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getUserColor = (username: string) => {
    const colors = [
      'from-neon-cyan to-blue-500',
      'from-neon-purple to-purple-500',
      'from-pink-500 to-rose-500',
      'from-orange-500 to-amber-500',
      'from-green-500 to-emerald-500',
    ];
    const index = username.charCodeAt(0) % colors.length;
    return colors[index];
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-neon-cyan/20 backdrop-blur-xl" data-testid="header">
        <div className="content-container">
          <div className="flex items-center justify-between h-16 gap-4">
            {/* Logo */}
            <Link href="/">
              <motion.div
                className="flex items-center gap-2 cursor-pointer"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                data-testid="link-home"
              >
                <div className="relative">
                  <Shield className="w-8 h-8 text-neon-cyan" />
                  <motion.div
                    className="absolute inset-0 blur-lg bg-neon-cyan/30"
                    animate={{ opacity: [0.3, 0.6, 0.3] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                </div>
                <span className="text-xl font-display font-bold text-neon-cyan hidden sm:block">
                  MalWiki
                </span>
              </motion.div>
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1" data-testid="nav-desktop">
              {navLinks.map((link) => {
                const isActive = location === link.href;
                const Icon = link.icon;
                return (
                  <Link key={link.href} href={link.href}>
                    <motion.div
                      className={`relative px-4 py-2 rounded-md flex items-center gap-2 text-sm font-medium transition-colors cursor-pointer ${isActive
                          ? "text-neon-cyan"
                          : "text-muted-foreground hover:text-foreground"
                        }`}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      data-testid={`link-nav-${link.label.toLowerCase().replace(" ", "-")}`}
                    >
                      <Icon className="w-4 h-4" />
                      {link.label}
                      {isActive && (
                        <motion.div
                          className="absolute bottom-0 left-2 right-2 h-0.5 bg-gradient-to-r from-neon-cyan to-neon-purple"
                          layoutId="nav-underline"
                          initial={false}
                          transition={{ type: "spring", stiffness: 500, damping: 30 }}
                        />
                      )}
                    </motion.div>
                  </Link>
                );
              })}

              {/* Admin-only Upload link */}
              {isAdmin && (
                <Link href="/upload">
                  <motion.div
                    className={`relative px-4 py-2 rounded-md flex items-center gap-2 text-sm font-medium transition-colors cursor-pointer ${location === "/upload"
                        ? "text-neon-purple"
                        : "text-muted-foreground hover:text-foreground"
                      }`}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Upload className="w-4 h-4" />
                    Upload Report
                    {location === "/upload" && (
                      <motion.div
                        className="absolute bottom-0 left-2 right-2 h-0.5 bg-neon-purple"
                        layoutId="nav-underline"
                        initial={false}
                        transition={{ type: "spring", stiffness: 500, damping: 30 }}
                      />
                    )}
                  </motion.div>
                </Link>
              )}
            </nav>

            {/* Search Bar */}
            <div className="hidden lg:flex flex-1 max-w-xs">
              <motion.div
                className="relative w-full"
                animate={{ scale: searchFocused ? 1.02 : 1 }}
                transition={{ duration: 0.2 }}
              >
                <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors ${searchFocused ? "text-neon-cyan" : "text-muted-foreground"
                  }`} />
                <Input
                  type="search"
                  placeholder="Search malware..."
                  className={`pl-10 bg-muted/50 border-border/50 focus:border-neon-cyan/50 focus:ring-2 focus:ring-neon-cyan/20 transition-all ${searchFocused ? "shadow-lg shadow-neon-cyan/10" : ""
                    }`}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  data-testid="input-search-header"
                />
              </motion.div>
            </div>

            {/* Auth Section */}
            <div className="hidden sm:flex items-center gap-3">
              <AnimatePresence mode="wait">
                {user ? (
                  <motion.div
                    key="user-menu"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                  >
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          className="flex items-center gap-2 hover:bg-muted/50 transition-all group"
                        >
                          {/* User Avatar */}
                          <div className="relative">
                            <motion.div
                              className={`w-9 h-9 rounded-full bg-gradient-to-br ${getUserColor(user.username)} flex items-center justify-center text-background font-bold text-sm shadow-lg`}
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                            >
                              {getUserInitials(user.username)}
                            </motion.div>

                            {/* Online indicator */}
                            <motion.div
                              className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-background"
                              animate={{ scale: [1, 1.2, 1] }}
                              transition={{ duration: 2, repeat: Infinity }}
                            />

                            {/* Admin badge */}
                            {isAdmin && (
                              <motion.div
                                className="absolute -top-1 -right-1 w-4 h-4 bg-neon-purple rounded-full border-2 border-background flex items-center justify-center"
                                whileHover={{ scale: 1.1, rotate: 10 }}
                              >
                                <Sparkles className="w-2.5 h-2.5 text-background" />
                              </motion.div>
                            )}
                          </div>

                          {/* Username */}
                          <div className="flex flex-col items-start">
                            <span className="text-sm font-medium text-foreground group-hover:text-neon-cyan transition-colors">
                              {user.username}
                            </span>
                            {isAdmin && (
                              <span className="text-xs text-neon-purple font-medium">
                                Admin
                              </span>
                            )}
                          </div>

                          <ChevronDown className="w-4 h-4 text-muted-foreground group-hover:text-neon-cyan transition-colors" />
                        </Button>
                      </DropdownMenuTrigger>

                      <DropdownMenuContent align="end" className="w-64 glass border-neon-cyan/20 backdrop-blur-xl">
                        <DropdownMenuLabel>
                          <div className="flex items-center gap-3 py-2">
                            <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getUserColor(user.username)} flex items-center justify-center text-background font-bold shadow-lg`}>
                              {getUserInitials(user.username)}
                            </div>
                            <div className="flex flex-col">
                              <span className="text-neon-cyan font-semibold">{user.username}</span>
                              {user.email && (
                                <span className="text-xs text-muted-foreground font-normal">{user.email}</span>
                              )}
                              {isAdmin && (
                                <span className="text-xs text-neon-purple font-medium mt-0.5 flex items-center gap-1">
                                  <Sparkles className="w-3 h-3" />
                                  Administrator
                                </span>
                              )}
                            </div>
                          </div>
                        </DropdownMenuLabel>

                        <DropdownMenuSeparator className="bg-border/50" />

                        <DropdownMenuItem
                          onClick={() => setProfileDialogOpen(true)}
                          className="cursor-pointer hover:bg-neon-cyan/10"
                        >
                          <User className="w-4 h-4 mr-2 text-neon-cyan" />
                          Edit Profile
                        </DropdownMenuItem>

                        <DropdownMenuItem className="cursor-pointer hover:bg-muted/50">
                          <Settings className="w-4 h-4 mr-2" />
                          Settings
                        </DropdownMenuItem>

                        <DropdownMenuSeparator className="bg-border/50" />

                        <DropdownMenuItem
                          onClick={logout}
                          className="cursor-pointer text-red-400 hover:bg-red-500/10 hover:text-red-400"
                        >
                          <LogOut className="w-4 h-4 mr-2" />
                          Logout
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </motion.div>
                ) : (
                  <motion.div
                    key="auth-buttons"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="flex items-center gap-2"
                  >
                    <Button
                      variant="ghost"
                      onClick={() => openAuthDialog("login")}
                      className="text-muted-foreground hover:text-neon-cyan hover:bg-neon-cyan/10 transition-all font-medium"
                    >
                      <User className="w-4 h-4 mr-2" />
                      Login
                    </Button>

                    <Button
                      onClick={() => openAuthDialog("signup")}
                      className="bg-gradient-to-r from-neon-cyan to-neon-purple hover:from-neon-cyan/90 hover:to-neon-purple/90 text-background font-medium shadow-lg shadow-neon-cyan/20 transition-all group"
                    >
                      <Sparkles className="w-4 h-4 mr-2 group-hover:rotate-12 transition-transform" />
                      Sign Up
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Mobile Menu Button */}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden hover:bg-muted/50"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              data-testid="button-mobile-menu"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={mobileMenuOpen ? "close" : "menu"}
                  initial={{ rotate: -90, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 90, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                </motion.div>
              </AnimatePresence>
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.3 }}
              className="md:hidden glass border-t border-neon-cyan/20 backdrop-blur-xl overflow-hidden"
              data-testid="nav-mobile"
            >
              <div className="px-4 py-4 space-y-3">
                {/* Mobile Search */}
                <div className="relative mb-4">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search malware..."
                    className="pl-10 bg-muted/50 border-border/50 focus:border-neon-cyan/50"
                    data-testid="input-search-mobile"
                  />
                </div>

                {/* Mobile Navigation Links */}
                {navLinks.map((link, index) => {
                  const isActive = location === link.href;
                  const Icon = link.icon;
                  return (
                    <Link key={link.href} href={link.href}>
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.05 }}
                        className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all cursor-pointer ${isActive
                            ? "bg-neon-cyan/10 text-neon-cyan border-l-2 border-neon-cyan"
                            : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                          }`}
                        onClick={() => setMobileMenuOpen(false)}
                        data-testid={`link-mobile-${link.label.toLowerCase().replace(" ", "-")}`}
                      >
                        <Icon className="w-5 h-5" />
                        <span className="font-medium">{link.label}</span>
                      </motion.div>
                    </Link>
                  );
                })}

                {/* Admin Upload Link */}
                {isAdmin && (
                  <Link href="/upload">
                    <div
                      className="flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-muted-foreground hover:text-foreground hover:bg-muted/50 cursor-pointer"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      <Upload className="w-5 h-5" />
                      <span className="font-medium">Upload Report</span>
                    </div>
                  </Link>
                )}

                {/* Mobile User Section */}
                <div className="border-t border-border/50 mt-4 pt-4">
                  {user ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-3 px-4 py-2">
                        <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getUserColor(user.username)} flex items-center justify-center text-background font-bold shadow-lg relative`}>
                          {getUserInitials(user.username)}
                          <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                        </div>
                        <div className="flex flex-col">
                          <span className="text-neon-cyan font-semibold">{user.username}</span>
                          {isAdmin && (
                            <span className="text-xs text-neon-purple font-medium flex items-center gap-1">
                              <Sparkles className="w-3 h-3" />
                              Admin
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          setProfileDialogOpen(true);
                          setMobileMenuOpen(false);
                        }}
                        className="flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-muted-foreground hover:text-foreground hover:bg-muted/50 w-full"
                      >
                        <User className="w-5 h-5" />
                        <span className="font-medium">Edit Profile</span>
                      </button>

                      <button
                        onClick={() => {
                          logout();
                          setMobileMenuOpen(false);
                        }}
                        className="flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-red-400 hover:bg-red-500/10 w-full"
                      >
                        <LogOut className="w-5 h-5" />
                        <span className="font-medium">Logout</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Button
                        variant="outline"
                        className="w-full border-neon-cyan/50 text-neon-cyan hover:bg-neon-cyan/10 font-medium"
                        onClick={() => {
                          openAuthDialog("login");
                          setMobileMenuOpen(false);
                        }}
                      >
                        <User className="w-4 h-4 mr-2" />
                        Login
                      </Button>

                      <Button
                        className="w-full bg-gradient-to-r from-neon-cyan to-neon-purple hover:from-neon-cyan/90 hover:to-neon-purple/90 text-background font-medium shadow-lg"
                        onClick={() => {
                          openAuthDialog("signup");
                          setMobileMenuOpen(false);
                        }}
                      >
                        <Sparkles className="w-4 h-4 mr-2" />
                        Sign Up
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Auth Dialog */}
      <AuthDialog
        open={authDialogOpen}
        onOpenChange={setAuthDialogOpen}
        mode={authMode}
      />

      {/* Profile Dialog */}
      <ProfileDialog
        open={profileDialogOpen}
        onOpenChange={setProfileDialogOpen}
      />

      {/* Spacer for fixed header */}
      <div className="h-16" />
    </>
  );
}