import React from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

interface AddItemButtonProps {
    onClick: () => void;
    label: string;
    className?: string;
}

export const AddItemButton: React.FC<AddItemButtonProps> = ({ onClick, label, className = "" }) => {
    return (
        <Button
            onClick={onClick}
            className={`bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 hover:border-cyan-500/60 transition-all ${className}`}
            size="sm"
        >
            <Plus className="h-4 w-4 mr-1" />
            {label}
        </Button>
    );
};
