// client/src/components/ProfileDialog.tsx
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { motion } from "framer-motion";
import { User, Mail, Lock, Shield } from "lucide-react";

interface ProfileDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

export function ProfileDialog({ open, onOpenChange }: ProfileDialogProps) {
    const { user, updateProfile } = useAuth();
    const [email, setEmail] = useState(user?.email || "");
    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setSuccess("");
        setLoading(true);

        // Validate password change
        if (newPassword && newPassword !== confirmPassword) {
            setError("New passwords don't match");
            setLoading(false);
            return;
        }

        try {
            const updateData: any = {};

            if (email !== user?.email) {
                updateData.email = email;
            }

            if (newPassword) {
                if (!currentPassword) {
                    setError("Current password required to change password");
                    setLoading(false);
                    return;
                }
                updateData.currentPassword = currentPassword;
                updateData.newPassword = newPassword;
            }

            if (Object.keys(updateData).length === 0) {
                setError("No changes to save");
                setLoading(false);
                return;
            }

            await updateProfile(updateData);
            setSuccess("Profile updated successfully!");
            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");

            setTimeout(() => {
                onOpenChange(false);
                setSuccess("");
            }, 2000);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md glass border-neon-cyan/20">
                <DialogHeader>
                    <div className="flex items-center gap-2 mb-2">
                        <div className="relative">
                            <User className="w-6 h-6 text-neon-cyan" />
                            <div className="absolute inset-0 blur-lg bg-neon-cyan/30 animate-pulse" />
                        </div>
                        <DialogTitle className="text-2xl font-display text-neon-cyan">
                            Edit Profile
                        </DialogTitle>
                    </div>
                    <DialogDescription>
                        Update your account information
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="profile-username" className="flex items-center gap-2">
                            <User className="w-4 h-4" />
                            Username
                        </Label>
                        <Input
                            id="profile-username"
                            type="text"
                            value={user?.username || ""}
                            disabled
                            className="bg-muted/30 border-border/30 text-muted-foreground"
                        />
                        <p className="text-xs text-muted-foreground">Username cannot be changed</p>
                    </div>

                    {user?.role === "admin" && (
                        <div className="p-3 bg-neon-purple/10 border border-neon-purple/50 rounded-md flex items-center gap-2">
                            <Shield className="w-4 h-4 text-neon-purple" />
                            <span className="text-sm text-neon-purple font-medium">Admin Account</span>
                        </div>
                    )}

                    <div className="space-y-2">
                        <Label htmlFor="profile-email" className="flex items-center gap-2">
                            <Mail className="w-4 h-4" />
                            Email
                        </Label>
                        <Input
                            id="profile-email"
                            type="email"
                            placeholder="your@email.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="bg-muted/50 border-border/50 focus:border-neon-cyan/50"
                        />
                    </div>

                    <div className="border-t border-border/50 pt-4">
                        <h4 className="text-sm font-medium mb-3">Change Password</h4>

                        <div className="space-y-3">
                            <div className="space-y-2">
                                <Label htmlFor="current-password" className="flex items-center gap-2">
                                    <Lock className="w-4 h-4" />
                                    Current Password
                                </Label>
                                <Input
                                    id="current-password"
                                    type="password"
                                    placeholder="Enter current password"
                                    value={currentPassword}
                                    onChange={(e) => setCurrentPassword(e.target.value)}
                                    className="bg-muted/50 border-border/50 focus:border-neon-cyan/50"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="new-password">New Password</Label>
                                <Input
                                    id="new-password"
                                    type="password"
                                    placeholder="Enter new password"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    minLength={6}
                                    className="bg-muted/50 border-border/50 focus:border-neon-cyan/50"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="confirm-password">Confirm New Password</Label>
                                <Input
                                    id="confirm-password"
                                    type="password"
                                    placeholder="Confirm new password"
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    minLength={6}
                                    className="bg-muted/50 border-border/50 focus:border-neon-cyan/50"
                                />
                            </div>
                        </div>
                    </div>

                    {error && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="p-3 bg-red-500/10 border border-red-500/50 rounded-md text-red-400 text-sm"
                        >
                            {error}
                        </motion.div>
                    )}

                    {success && (
                        <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="p-3 bg-green-500/10 border border-green-500/50 rounded-md text-green-400 text-sm"
                        >
                            {success}
                        </motion.div>
                    )}

                    <Button
                        type="submit"
                        className="w-full bg-neon-cyan hover:bg-neon-cyan/80 text-background"
                        disabled={loading}
                    >
                        {loading ? "Saving..." : "Save Changes"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}