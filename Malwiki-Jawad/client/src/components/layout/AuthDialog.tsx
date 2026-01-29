import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, Mail, Lock, User, ArrowRight, Sparkles, Eye, EyeOff } from "lucide-react";

interface AuthDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    mode: "login" | "signup";
}

export function AuthDialog({ open, onOpenChange, mode: initialMode }: AuthDialogProps) {
    const [mode, setMode] = useState(initialMode);
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const { login, signup } = useAuth();

    // Update mode when initialMode prop changes
    useEffect(() => {
        setMode(initialMode);
    }, [initialMode]);

    // Reset form when dialog closes
    useEffect(() => {
        if (!open) {
            setUsername("");
            setEmail("");
            setPassword("");
            setError("");
            setSuccess(false);
            setShowPassword(false);
        }
    }, [open]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            if (mode === "login") {
                await login(username, password);
            } else {
                await signup(username, password, email || undefined);
            }

            setSuccess(true);

            // Close dialog after success animation
            setTimeout(() => {
                onOpenChange(false);
                setSuccess(false);
                setUsername("");
                setEmail("");
                setPassword("");
            }, 1500);
        } catch (err: any) {
            setError(err.message || "An error occurred. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    const toggleMode = () => {
        setMode(mode === "login" ? "signup" : "login");
        setError("");
        setSuccess(false);
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md glass border-neon-cyan/20 backdrop-blur-xl overflow-hidden">
                {/* Animated background gradient */}
                <div className="absolute inset-0 bg-gradient-to-br from-neon-cyan/5 via-transparent to-neon-purple/5 opacity-50" />

                {/* Floating particles effect */}
                <div className="absolute inset-0 overflow-hidden pointer-events-none">
                    {[...Array(6)].map((_, i) => (
                        <motion.div
                            key={i}
                            className="absolute w-1 h-1 bg-neon-cyan/30 rounded-full"
                            initial={{
                                x: Math.random() * 400,
                                y: Math.random() * 600,
                                scale: 0
                            }}
                            animate={{
                                y: [null, Math.random() * 600],
                                scale: [0, 1, 0],
                                opacity: [0, 1, 0]
                            }}
                            transition={{
                                duration: 3 + Math.random() * 2,
                                repeat: Infinity,
                                delay: Math.random() * 2
                            }}
                        />
                    ))}
                </div>

                <div className="relative z-10">
                    <DialogHeader>
                        <div className="flex items-center gap-3 mb-2">
                            <motion.div
                                className="relative"
                                animate={{ rotate: success ? 360 : 0 }}
                                transition={{ duration: 0.5 }}
                            >
                                <Shield className="w-8 h-8 text-neon-cyan" />
                                <motion.div
                                    className="absolute inset-0 blur-lg bg-neon-cyan/30"
                                    animate={{
                                        scale: success ? [1, 1.5, 1] : 1,
                                        opacity: success ? [0.3, 0.6, 0.3] : 0.3
                                    }}
                                    transition={{ duration: 0.5 }}
                                />
                            </motion.div>

                            <div className="flex-1">
                                <DialogTitle className="text-2xl font-display text-neon-cyan flex items-center gap-2">
                                    <AnimatePresence mode="wait">
                                        <motion.span
                                            key={mode}
                                            initial={{ opacity: 0, y: -10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 10 }}
                                            transition={{ duration: 0.2 }}
                                        >
                                            {mode === "login" ? "Welcome Back" : "Join MalWiki"}
                                        </motion.span>
                                    </AnimatePresence>
                                    {mode === "signup" && (
                                        <Sparkles className="w-5 h-5 text-neon-purple animate-pulse" />
                                    )}
                                </DialogTitle>
                                <DialogDescription className="text-muted-foreground">
                                    <AnimatePresence mode="wait">
                                        <motion.span
                                            key={mode}
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            transition={{ duration: 0.2 }}
                                        >
                                            {mode === "login"
                                                ? "Sign in to access your account"
                                                : "Create an account to get started"}
                                        </motion.span>
                                    </AnimatePresence>
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    <AnimatePresence mode="wait">
                        {success ? (
                            <motion.div
                                key="success"
                                initial={{ opacity: 0, scale: 0.8 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.8 }}
                                className="py-12 flex flex-col items-center justify-center gap-4"
                            >
                                <motion.div
                                    initial={{ scale: 0 }}
                                    animate={{ scale: 1 }}
                                    transition={{ type: "spring", stiffness: 200, damping: 15 }}
                                    className="relative"
                                >
                                    <div className="w-20 h-20 rounded-full bg-neon-cyan/20 flex items-center justify-center">
                                        <Shield className="w-10 h-10 text-neon-cyan" />
                                    </div>
                                    <motion.div
                                        className="absolute inset-0 rounded-full border-4 border-neon-cyan"
                                        initial={{ scale: 1, opacity: 1 }}
                                        animate={{ scale: 1.5, opacity: 0 }}
                                        transition={{ duration: 1, repeat: Infinity }}
                                    />
                                </motion.div>
                                <motion.p
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.2 }}
                                    className="text-neon-cyan font-medium text-lg"
                                >
                                    {mode === "login" ? "Welcome back!" : "Account created!"}
                                </motion.p>
                            </motion.div>
                        ) : (
                            <motion.form
                                key="form"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onSubmit={handleSubmit}
                                className="space-y-4 mt-6"
                            >
                                <motion.div
                                    className="space-y-2"
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.1 }}
                                >
                                    <Label htmlFor="username" className="flex items-center gap-2 text-foreground">
                                        <User className="w-4 h-4 text-neon-cyan" />
                                        Username
                                    </Label>
                                    <Input
                                        id="username"
                                        type="text"
                                        placeholder="Enter your username"
                                        value={username}
                                        onChange={(e) => setUsername(e.target.value)}
                                        required
                                        minLength={3}
                                        className="bg-muted/50 border-border/50 focus:border-neon-cyan/50 focus:ring-2 focus:ring-neon-cyan/20 transition-all"
                                        disabled={loading}
                                    />
                                </motion.div>

                                <AnimatePresence>
                                    {mode === "signup" && (
                                        <motion.div
                                            className="space-y-2"
                                            initial={{ opacity: 0, height: 0, x: -20 }}
                                            animate={{ opacity: 1, height: "auto", x: 0 }}
                                            exit={{ opacity: 0, height: 0, x: -20 }}
                                            transition={{ duration: 0.3 }}
                                        >
                                            <Label htmlFor="email" className="flex items-center gap-2 text-foreground">
                                                <Mail className="w-4 h-4 text-neon-purple" />
                                                Email <span className="text-muted-foreground text-xs">(optional)</span>
                                            </Label>
                                            <Input
                                                id="email"
                                                type="email"
                                                placeholder="your@email.com"
                                                value={email}
                                                onChange={(e) => setEmail(e.target.value)}
                                                className="bg-muted/50 border-border/50 focus:border-neon-purple/50 focus:ring-2 focus:ring-neon-purple/20 transition-all"
                                                disabled={loading}
                                            />
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                <motion.div
                                    className="space-y-2"
                                    initial={{ opacity: 0, x: -20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    transition={{ delay: 0.2 }}
                                >
                                    <Label htmlFor="password" className="flex items-center gap-2 text-foreground">
                                        <Lock className="w-4 h-4 text-neon-cyan" />
                                        Password
                                    </Label>
                                    <div className="relative">
                                        <Input
                                            id="password"
                                            type={showPassword ? "text" : "password"}
                                            placeholder="Enter your password"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            required
                                            minLength={6}
                                            className="bg-muted/50 border-border/50 focus:border-neon-cyan/50 focus:ring-2 focus:ring-neon-cyan/20 transition-all pr-10"
                                            disabled={loading}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-neon-cyan transition-colors"
                                            disabled={loading}
                                        >
                                            {showPassword ? (
                                                <EyeOff className="w-4 h-4" />
                                            ) : (
                                                <Eye className="w-4 h-4" />
                                            )}
                                        </button>
                                    </div>
                                    {mode === "signup" && (
                                        <p className="text-xs text-muted-foreground">
                                            Must be at least 6 characters long
                                        </p>
                                    )}
                                </motion.div>

                                <AnimatePresence>
                                    {error && (
                                        <motion.div
                                            initial={{ opacity: 0, y: -10, height: 0 }}
                                            animate={{ opacity: 1, y: 0, height: "auto" }}
                                            exit={{ opacity: 0, y: -10, height: 0 }}
                                            className="p-3 bg-red-500/10 border border-red-500/50 rounded-md text-red-400 text-sm flex items-start gap-2"
                                        >
                                            <Shield className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                            <span>{error}</span>
                                        </motion.div>
                                    )}
                                </AnimatePresence>

                                <Button
                                    type="submit"
                                    className="w-full bg-gradient-to-r from-neon-cyan to-neon-cyan/80 hover:from-neon-cyan/90 hover:to-neon-cyan/70 text-background font-medium shadow-lg shadow-neon-cyan/20 transition-all group"
                                    disabled={loading}
                                >
                                    <span className="flex items-center gap-2">
                                        {loading ? (
                                            <>
                                                <motion.div
                                                    className="w-4 h-4 border-2 border-background/30 border-t-background rounded-full"
                                                    animate={{ rotate: 360 }}
                                                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                                                />
                                                Processing...
                                            </>
                                        ) : (
                                            <>
                                                {mode === "login" ? "Sign In" : "Create Account"}
                                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                            </>
                                        )}
                                    </span>
                                </Button>

                                <div className="relative">
                                    <div className="absolute inset-0 flex items-center">
                                        <div className="w-full border-t border-border/50"></div>
                                    </div>
                                    <div className="relative flex justify-center text-xs uppercase">
                                        <span className="bg-background px-2 text-muted-foreground">
                                            {mode === "login" ? "New to MalWiki?" : "Already have an account?"}
                                        </span>
                                    </div>
                                </div>

                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={toggleMode}
                                    className="w-full border-neon-purple/50 text-neon-purple hover:bg-neon-purple/10 hover:border-neon-purple transition-all"
                                    disabled={loading}
                                >
                                    {mode === "login" ? "Create an account" : "Sign in instead"}
                                </Button>
                            </motion.form>
                        )}
                    </AnimatePresence>
                </div>
            </DialogContent>
        </Dialog>
    );
}