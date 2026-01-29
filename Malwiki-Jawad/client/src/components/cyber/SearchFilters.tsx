import { motion } from "framer-motion";
import { Search, Filter, X, ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface SearchFiltersProps {
  onSearch: (query: string) => void;
  onFilterChange: (filters: FilterState) => void;
  searchQuery?: string;
  filters?: FilterState;
}

export interface FilterState {
  category?: string;
  severity?: string;
  platform?: string;
  year?: string;
}

const CATEGORIES = [
  { value: "all", label: "All Categories" },
  { value: "ransomware", label: "Ransomware" },
  { value: "wiper", label: "Wiper" },
  { value: "rat", label: "RAT" },
  { value: "apt", label: "APT" },
  { value: "loader", label: "Loader" },
  { value: "trojan", label: "Trojan" },
  { value: "botnet", label: "Botnet" },
  { value: "infostealer", label: "Infostealer" },
];

const SEVERITIES = [
  { value: "all", label: "All Severities" },
  { value: "critical", label: "Critical (80-100)" },
  { value: "high", label: "High (60-79)" },
  { value: "medium", label: "Medium (40-59)" },
  { value: "low", label: "Low (0-39)" },
];

const PLATFORMS = [
  { value: "all", label: "All Platforms" },
  { value: "windows", label: "Windows" },
  { value: "linux", label: "Linux" },
  { value: "macos", label: "macOS" },
  { value: "android", label: "Android" },
  { value: "ios", label: "iOS" },
  { value: "multi", label: "Multi-platform" },
];

const YEARS = [
  { value: "all", label: "All Years" },
  { value: "2024", label: "2024" },
  { value: "2023", label: "2023" },
  { value: "2022", label: "2022" },
  { value: "2021", label: "2021" },
  { value: "2020", label: "2020" },
  { value: "older", label: "Before 2020" },
];

export function SearchFilters({ onSearch, onFilterChange, searchQuery = "", filters = {} }: SearchFiltersProps) {
  const [localQuery, setLocalQuery] = useState(searchQuery);
  const [showFilters, setShowFilters] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const handleSearchChange = (value: string) => {
    setLocalQuery(value);
    onSearch(value);
  };

  const handleFilterChange = (key: keyof FilterState, value: string) => {
    const newFilters = { ...filters, [key]: value === "all" ? undefined : value };
    onFilterChange(newFilters);
  };

  const clearFilters = () => {
    onFilterChange({});
  };

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className={cn(
          "relative flex-1 transition-all duration-300",
          searchFocused && "scale-[1.01]"
        )}>
          <Search className={cn(
            "absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 transition-colors",
            searchFocused ? "text-neon-cyan" : "text-muted-foreground"
          )} />
          <Input
            type="search"
            placeholder="Search malware families..."
            value={localQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            className={cn(
              "pl-12 h-12 text-base bg-card border-border/50",
              "focus:border-neon-cyan/50 focus:ring-2 focus:ring-neon-cyan/20",
              searchFocused && "glow-cyan"
            )}
            data-testid="input-search"
          />
          {localQuery && (
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-2 top-1/2 -translate-y-1/2"
              onClick={() => handleSearchChange("")}
              data-testid="button-clear-search"
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>

        <Button
          variant={showFilters ? "default" : "outline"}
          onClick={() => setShowFilters(!showFilters)}
          className={cn(
            "h-12 gap-2",
            showFilters && "bg-neon-cyan text-black hover:bg-neon-cyan/90"
          )}
          data-testid="button-toggle-filters"
        >
          <Filter className="w-4 h-4" />
          Filters
          {activeFilterCount > 0 && (
            <Badge variant="secondary" className="ml-1">
              {activeFilterCount}
            </Badge>
          )}
        </Button>
      </div>

      {/* Filter Row */}
      {showFilters && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="glass-card rounded-md p-4"
        >
          <div className="flex flex-wrap gap-4">
            {/* Category Filter */}
            <div className="w-full sm:w-auto sm:flex-1 min-w-[150px]">
              <label className="text-xs text-muted-foreground mb-1.5 block">Category</label>
              <Select
                value={filters.category || "all"}
                onValueChange={(value) => handleFilterChange("category", value)}
              >
                <SelectTrigger className="bg-muted/50" data-testid="select-category">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Severity Filter */}
            <div className="w-full sm:w-auto sm:flex-1 min-w-[150px]">
              <label className="text-xs text-muted-foreground mb-1.5 block">Severity</label>
              <Select
                value={filters.severity || "all"}
                onValueChange={(value) => handleFilterChange("severity", value)}
              >
                <SelectTrigger className="bg-muted/50" data-testid="select-severity">
                  <SelectValue placeholder="Select severity" />
                </SelectTrigger>
                <SelectContent>
                  {SEVERITIES.map((sev) => (
                    <SelectItem key={sev.value} value={sev.value}>
                      {sev.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Platform Filter */}
            <div className="w-full sm:w-auto sm:flex-1 min-w-[150px]">
              <label className="text-xs text-muted-foreground mb-1.5 block">Platform</label>
              <Select
                value={filters.platform || "all"}
                onValueChange={(value) => handleFilterChange("platform", value)}
              >
                <SelectTrigger className="bg-muted/50" data-testid="select-platform">
                  <SelectValue placeholder="Select platform" />
                </SelectTrigger>
                <SelectContent>
                  {PLATFORMS.map((plat) => (
                    <SelectItem key={plat.value} value={plat.value}>
                      {plat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Year Filter */}
            <div className="w-full sm:w-auto sm:flex-1 min-w-[150px]">
              <label className="text-xs text-muted-foreground mb-1.5 block">Year</label>
              <Select
                value={filters.year || "all"}
                onValueChange={(value) => handleFilterChange("year", value)}
              >
                <SelectTrigger className="bg-muted/50" data-testid="select-year">
                  <SelectValue placeholder="Select year" />
                </SelectTrigger>
                <SelectContent>
                  {YEARS.map((year) => (
                    <SelectItem key={year.value} value={year.value}>
                      {year.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Clear Button */}
            {activeFilterCount > 0 && (
              <div className="flex items-end">
                <Button
                  variant="ghost"
                  onClick={clearFilters}
                  className="text-muted-foreground hover:text-neon-red"
                  data-testid="button-clear-filters"
                >
                  <X className="w-4 h-4 mr-1" />
                  Clear all
                </Button>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Active Filters Tags */}
      {activeFilterCount > 0 && !showFilters && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-wrap gap-2"
        >
          {filters.category && (
            <Badge variant="outline" className="text-neon-cyan border-neon-cyan/30" data-testid="badge-filter-category">
              {CATEGORIES.find(c => c.value === filters.category)?.label}
              <button
                onClick={() => handleFilterChange("category", "all")}
                className="ml-1 hover:text-neon-red"
                data-testid="button-remove-category"
              >
                <X className="w-3 h-3" />
              </button>
            </Badge>
          )}
          {filters.severity && (
            <Badge variant="outline" className="text-neon-purple border-neon-purple/30" data-testid="badge-filter-severity">
              {SEVERITIES.find(s => s.value === filters.severity)?.label}
              <button
                onClick={() => handleFilterChange("severity", "all")}
                className="ml-1 hover:text-neon-red"
                data-testid="button-remove-severity"
              >
                <X className="w-3 h-3" />
              </button>
            </Badge>
          )}
          {filters.platform && (
            <Badge variant="outline" className="text-yellow-500 border-yellow-500/30" data-testid="badge-filter-platform">
              {PLATFORMS.find(p => p.value === filters.platform)?.label}
              <button
                onClick={() => handleFilterChange("platform", "all")}
                className="ml-1 hover:text-neon-red"
                data-testid="button-remove-platform"
              >
                <X className="w-3 h-3" />
              </button>
            </Badge>
          )}
          {filters.year && (
            <Badge variant="outline" className="text-neon-green border-neon-green/30" data-testid="badge-filter-year">
              {YEARS.find(y => y.value === filters.year)?.label}
              <button
                onClick={() => handleFilterChange("year", "all")}
                className="ml-1 hover:text-neon-red"
                data-testid="button-remove-year"
              >
                <X className="w-3 h-3" />
              </button>
            </Badge>
          )}
        </motion.div>
      )}
    </div>
  );
}
