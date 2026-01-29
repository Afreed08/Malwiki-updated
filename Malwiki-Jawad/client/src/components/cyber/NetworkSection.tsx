import { motion, AnimatePresence } from "framer-motion";
import { Globe, Server, Link2, Wifi, MapPin, Edit } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";


// Export types for use in other components
export interface NetworkIOC {
  id: string;
  type: "domain" | "ip" | "url" | "hash_sha256" | "hash_md5" | "hash_imphash" | "registry" | "command" | "file";
  value: string;
  description?: string | null;
  malwareId?: string;
}

export interface NetworkSectionProps {
  iocs: NetworkIOC[];
  networkActivity?: string;
  malwareId?: string;
  isAdmin?: boolean;
}

interface IPLocation {
  ip: string;
  lat: number;
  lng: number;
  city?: string;
  country?: string;
  iocId?: string;
  description?: string | null;
  malwareId?: string;
}

// Known IP ranges and their approximate locations (major cloud providers, DNS, etc.)
const KNOWN_IP_LOCATIONS: Record<string, IPLocation> = {
  "8.8.8.8": { ip: "8.8.8.8", lat: 37.4056, lng: -122.0775, city: "Mountain View", country: "United States" },
  "8.8.4.4": { ip: "8.8.4.4", lat: 37.4056, lng: -122.0775, city: "Mountain View", country: "United States" },
  "1.1.1.1": { ip: "1.1.1.1", lat: -33.8688, lng: 151.2093, city: "Sydney", country: "Australia" },
  "1.0.0.1": { ip: "1.0.0.1", lat: -33.8688, lng: 151.2093, city: "Sydney", country: "Australia" },
  "9.9.9.9": { ip: "9.9.9.9", lat: 37.7749, lng: -122.4194, city: "San Francisco", country: "United States" },
  "208.67.222.222": { ip: "208.67.222.222", lat: 37.7749, lng: -122.4194, city: "San Francisco", country: "United States" },
};

// Multiple FREE geolocation APIs with fallback
const GEO_APIS = [
  {
    name: 'ip-api',
    fetch: async (ip: string) => {
      const response = await fetch(`http://ip-api.com/json/${ip}?fields=status,lat,lon,city,country`);
      if (!response.ok) return null;
      const data = await response.json();
      if (data.status === 'success' && data.lat && data.lon) {
        return { ip, lat: data.lat, lng: data.lon, city: data.city, country: data.country };
      }
      return null;
    }
  },
  {
    name: 'ipapi',
    fetch: async (ip: string) => {
      const response = await fetch(`https://ipapi.co/${ip}/json/`);
      if (!response.ok) return null;
      const data = await response.json();
      if (data.latitude && data.longitude && !data.error) {
        return { ip, lat: data.latitude, lng: data.longitude, city: data.city, country: data.country_name };
      }
      return null;
    }
  },
  {
    name: 'ipwhois',
    fetch: async (ip: string) => {
      const response = await fetch(`http://ipwho.is/${ip}`);
      if (!response.ok) return null;
      const data = await response.json();
      if (data.success && data.latitude && data.longitude) {
        return { ip, lat: data.latitude, lng: data.longitude, city: data.city, country: data.country };
      }
      return null;
    }
  }
];

// Estimate location based on IP range (simple heuristic for demo purposes)
function estimateIPLocation(ip: string): IPLocation {
  const parts = ip.split('.').map(Number);

  // Use IP as seed for consistent but varied locations
  const seed = parts[0] * 1000 + parts[1] * 100 + parts[2];

  // Map to different regions based on first octet
  const regions = [
    { lat: 37.7749, lng: -122.4194, city: "San Francisco", country: "United States" }, // 0-50
    { lat: 51.5074, lng: -0.1278, city: "London", country: "United Kingdom" },        // 51-100
    { lat: 35.6762, lng: 139.6503, city: "Tokyo", country: "Japan" },                 // 101-150
    { lat: 52.5200, lng: 13.4050, city: "Berlin", country: "Germany" },               // 151-200
    { lat: -33.8688, lng: 151.2093, city: "Sydney", country: "Australia" },           // 201-255
  ];

  const regionIndex = Math.floor((parts[0] / 255) * regions.length);
  const baseRegion = regions[Math.min(regionIndex, regions.length - 1)];

  // Add small random offset for variation (deterministic based on IP)
  const latOffset = ((seed % 100) - 50) / 10;
  const lngOffset = ((seed % 150) - 75) / 10;

  return {
    ip,
    lat: baseRegion.lat + latOffset,
    lng: baseRegion.lng + lngOffset,
    city: baseRegion.city,
    country: baseRegion.country,
  };
}

// IP Geolocation with multiple fallbacks - ALL FREE APIS
async function getIPLocation(ip: string): Promise<IPLocation> {
  // Check known IPs first
  if (KNOWN_IP_LOCATIONS[ip]) {
    return KNOWN_IP_LOCATIONS[ip];
  }

  // Try each API in sequence
  for (const api of GEO_APIS) {
    try {
      const location = await api.fetch(ip);
      if (location) {
        console.log(`✓ Located ${ip} using ${api.name}`);
        return location;
      }
    } catch (error) {
      console.warn(`${api.name} failed for ${ip}:`, error);
      continue;
    }
  }

  // Fallback to estimation if all APIs fail
  console.log(`Using estimated location for ${ip}`);
  return estimateIPLocation(ip);
}

// Custom InfoWindow Component styled like the reference but with Cyberpunk theme
function MapInfoWindow({
  data,
  position,
  onClose,
  onSave,
  isAdmin,
  isSaving
}: {
  data: IPLocation;
  position: { x: number; y: number };
  onClose: () => void;
  onSave: (desc: string) => void;
  isAdmin?: boolean;
  isSaving?: boolean;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [description, setDescription] = useState(data.description || "");

  // Reset local state when data changes
  useEffect(() => {
    setDescription(data.description || "");
    setIsEditing(false);
  }, [data.id, data.description]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className="absolute z-[1000] w-64 sm:w-72 pointer-events-auto"
      style={{
        left: position.x,
        top: position.y,
        transform: 'translate(-50%, -100%)', // Anchor bottom-center to the point
        marginTop: '-15px' // Space for the arrow
      }}
    >
      <div className="relative bg-black/90 backdrop-blur-xl border border-neon-cyan/30 rounded-lg shadow-2xl shadow-black/50 overflow-hidden">
        {/* Close Button - Top Right */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-muted-foreground hover:text-white transition-colors z-10"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
        </button>

        {/* Content Container */}
        <div className="p-3">
          {/* Title Section */}
          <div className="pr-6 mb-3">
            <h3 className="text-xl font-display font-bold text-neon-cyan leading-none mb-1">
              {data.ip}
            </h3>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {data.city ? `${data.city}, ` : ''}{data.country || 'Unknown Location'}
            </p>
          </div>

          {/* Body Section */}
          <div className="space-y-3">
            {isEditing ? (
              <div className="space-y-2 animate-in fade-in duration-200">
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Examples: C2 Server, Phishing Landing Page..."
                  className="min-h-[80px] bg-white/5 border-white/10 text-xs font-mono focus:border-neon-cyan/50"
                  autoFocus
                />
                <div className="flex gap-2 justify-end">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setIsEditing(false)}
                    className="h-7 text-xs hover:bg-white/10"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      onSave(description);
                      setIsEditing(false);
                    }}
                    disabled={isSaving}
                    className="h-7 text-xs bg-neon-cyan/20 text-neon-cyan hover:bg-neon-cyan/30 border border-neon-cyan/50"
                  >
                    {isSaving ? "Saving..." : "Save"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-sm text-slate-300 leading-relaxed font-light">
                {description ? (
                  <p className="whitespace-pre-wrap">{description}</p>
                ) : (
                  <p className="text-muted-foreground italic text-xs">
                    No contextual analysis available.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Footer / Attribution Section - Bottom */}
          <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[10px] text-muted-foreground">
            <span className="font-mono">
              {data.lat.toFixed(4)}, {data.lng.toFixed(4)}
            </span>
            {isAdmin && !isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-1 text-neon-cyan hover:text-neon-cyan/80 transition-colors"
              >
                <Edit className="w-3 h-3" />
                <span>Edit Info</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Triangle Arrow */}
      <div className="absolute left-1/2 bottom-0 w-4 h-4 bg-black/90 border-r border-b border-neon-cyan/30 transform origin-center rotate-45 translate-y-1/2 -translate-x-1/2 shadow-lg z-[-1]"></div>
    </motion.div>
  );
}

function GeoMap({ ips, isAdmin }: { ips: NetworkIOC[]; isAdmin?: boolean }) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [locations, setLocations] = useState<IPLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const mapInstanceRef = useRef<any>(null);
  const [progress, setProgress] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [estimatedCount, setEstimatedCount] = useState(0);

  // Custom Popover State
  const [activePopup, setActivePopup] = useState<{ data: IPLocation; position: { x: number; y: number } } | null>(null);

  const queryClient = useQueryClient();

  const updateIOCMutation = useMutation({
    mutationFn: async (data: { id: string, description: string }) => {
      const response = await fetch(`/api/iocs/${data.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description: data.description }),
      });

      if (!response.ok) {
        throw new Error('Failed to update IOC');
      }
      return response.json();
    },
    onSuccess: () => {
      if (activePopup?.data.malwareId) {
        queryClient.invalidateQueries({ queryKey: [`/api/malware/${activePopup.data.malwareId}`] });
      }
    },
  });

  const handleSaveDescription = (description: string) => {
    if (activePopup?.data.iocId) {
      updateIOCMutation.mutate({ id: activePopup.data.iocId, description });

      // Update local state immediately for responsiveness
      setActivePopup(prev => prev ? {
        ...prev,
        data: { ...prev.data, description }
      } : null);

      // Update the source location in the list so re-opening shows new data
      setLocations(prev => prev.map(loc =>
        loc.iocId === activePopup.data.iocId ? { ...loc, description } : loc
      ));
    }
  };

  useEffect(() => {
    // Fetch geolocation data for all IPs with progress tracking
    const fetchLocations = async () => {
      setLoading(true);
      setProgress(0);
      setFailedCount(0);
      setEstimatedCount(0);
      const validLocations: IPLocation[] = [];
      let failed = 0;
      let estimated = 0;

      for (let i = 0; i < ips.length; i++) {
        try {
          const location = await getIPLocation(ips[i].value);
          // Merge metadata from the IOC into the location object
          const fullLocation = {
            ...location,
            iocId: ips[i].id,
            description: ips[i].description,
            malwareId: ips[i].malwareId
          };
          validLocations.push(fullLocation);

          // Check if it was estimated
          if (!KNOWN_IP_LOCATIONS[ips[i].value]) {
            // Simple check - if city matches our estimation regions, it might be estimated
            const estimationRegions = ["San Francisco", "London", "Tokyo", "Berlin", "Sydney"];
            if (estimationRegions.some(region => location.city?.includes(region))) {
              estimated++;
            }
          }
        } catch (error) {
          console.error(`Failed to locate ${ips[i].value}:`, error);
          failed++;
          // Still add estimated location even on error
          const estimatedLoc = estimateIPLocation(ips[i].value);
          validLocations.push({
            ...estimatedLoc,
            iocId: ips[i].id,
            description: ips[i].description,
            malwareId: ips[i].malwareId
          });
          estimated++;
        }

        setProgress(((i + 1) / ips.length) * 100);

        // Small delay to avoid rate limiting (only for API calls)
        if (i < ips.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }

      setFailedCount(failed);
      setEstimatedCount(estimated);
      setLocations(validLocations);
      setLoading(false);
    };

    if (ips.length > 0) {
      fetchLocations();
    } else {
      setLoading(false);
    }
  }, [ips]);

  useEffect(() => {
    if (!mapRef.current || locations.length === 0) return;

    // Load Leaflet dynamically
    const loadLeaflet = async () => {
      const L = (window as any).L;
      if (!L || !mapRef.current) return;

      // Clear previous map
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      const container = mapRef.current;
      container.innerHTML = '';
      const mapContainer = document.createElement('div');
      mapContainer.style.width = '100%';
      mapContainer.style.height = '100%';
      // Make sure container has position relative/absolute for z-index context of map vs popup
      container.style.position = 'relative';
      container.appendChild(mapContainer);

      // Calculate bounds for all locations
      const bounds = L.latLngBounds(locations.map(loc => [loc.lat, loc.lng]));

      // Initialize map with bounds
      const map = L.map(mapContainer, {
        zoomControl: true,
        attributionControl: false,
        minZoom: 2,
        maxBoundsViscosity: 1.0,
      });

      // Set max bounds to prevent zooming out too far
      map.setMaxBounds(bounds.pad(0.5));

      mapInstanceRef.current = map;

      // Add dark theme tile layer
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 19,
        minZoom: 2,
      }).addTo(map);

      // Event listener to update popup position on map move/zoom
      map.on('move', () => {
        setActivePopup(prev => {
          if (!prev) return null;
          // Recalculate position for the CURRENT active popup data
          const newPoint = map.latLngToContainerPoint([prev.data.lat, prev.data.lng]);
          return {
            ...prev,
            position: { x: newPoint.x, y: newPoint.y }
          };
        });
      });

      // Close popup on click elsewhere on map
      map.on('click', (e: any) => {
        // Only close if we clicked the map background
        // setActivePopup(null);
      });

      // Custom icon for markers with sequential animation
      locations.forEach((loc, index) => {
        const customIcon = L.divIcon({
          className: 'custom-marker',
          html: `<div class="marker-wrapper" style="animation-delay: ${index * 0.2}s;">
            <div class="marker-pulse"></div>
            <div class="marker-dot"></div>
          </div>`,
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });

        const marker = L.marker([loc.lat, loc.lng], { icon: customIcon }).addTo(map);

        // Add click handler for details popup
        marker.on('click', (e: any) => {
          // Stop propagation to prevent map click closing it immediately
          L.DomEvent.stopPropagation(e);

          const point = map.latLngToContainerPoint([loc.lat, loc.lng]);
          setActivePopup({
            data: loc,
            position: { x: point.x, y: point.y }
          });

          // Optionally center the map on the marker?
          // map.panTo([loc.lat, loc.lng]);
        });
      });

      // Fit bounds to show all markers with padding
      map.fitBounds(bounds, {
        padding: [60, 60],
        maxZoom: 6,
      });

      // Add CSS for animations
      const style = document.createElement('style');
      style.textContent = `
        .marker-wrapper {
          position: relative;
          width: 20px;
          height: 20px;
          animation: markerAppear 0.5s ease-out forwards;
          opacity: 0;
        }
        
        @keyframes markerAppear {
          from {
            opacity: 0;
            transform: scale(0) translateY(-20px);
          }
          to {
            opacity: 1;
            transform: scale(1) translateY(0);
          }
        }
        
        .marker-pulse {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 20px;
          height: 20px;
          background: hsl(0 100% 60%);
          border-radius: 50%;
          opacity: 0.6;
          animation: pulse 2s ease-out infinite;
        }
        
        .marker-dot {
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 10px;
          height: 10px;
          background: hsl(0 100% 60%);
          border: 2px solid hsl(0 100% 100%);
          border-radius: 50%;
          box-shadow: 0 0 10px hsl(0 100% 60%), 0 0 20px hsl(0 100% 60%);
          z-index: 1;
        }
        
        @keyframes pulse {
          0% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0.6;
          }
          50% {
            transform: translate(-50%, -50%) scale(2);
            opacity: 0;
          }
          100% {
            transform: translate(-50%, -50%) scale(1);
            opacity: 0;
          }
        }
        
        .animated-line {
          filter: drop-shadow(0 0 3px hsl(189 100% 50%)) 
                  drop-shadow(0 0 6px hsl(189 100% 50%));
          animation: lineGlow 3s ease-in-out infinite;
        }
        
        @keyframes lineGlow {
          0%, 100% {
            opacity: 0.8;
            filter: drop-shadow(0 0 3px hsl(189 100% 50%)) 
                    drop-shadow(0 0 6px hsl(189 100% 50%));
          }
          50% {
            opacity: 1;
            filter: drop-shadow(0 0 6px hsl(189 100% 60%)) 
                    drop-shadow(0 0 12px hsl(189 100% 60%));
          }
        }
        
        .custom-marker {
          background: transparent;
          border: none;
        }
        
        .leaflet-popup-content-wrapper {
          border-radius: 4px;
        }
      `;
      document.head.appendChild(style);
    };

    loadLeaflet();
  }, [locations]);

  if (loading) {
    return (
      <div className="relative h-80 bg-gradient-to-br from-slate-900/50 to-slate-800/30 flex items-center justify-center">
        <div className="z-10 flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-3 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          <div className="flex flex-col items-center gap-1">
            <span className="text-sm text-slate-400">Geolocating IP addresses...</span>
            <div className="w-48 h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-cyan-400 to-cyan-600"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
            <span className="text-xs text-slate-500">{Math.round(progress)}% complete</span>
          </div>
        </div>
      </div>
    );
  }

  if (locations.length === 0) {
    return (
      <div className="relative h-80 bg-gradient-to-br from-slate-900/50 to-slate-800/30 flex items-center justify-center">
        <span className="text-sm text-slate-400 z-10">
          No valid IP addresses to display
        </span>
      </div>
    );
  }

  return (
    <div className="relative h-[500px]">
      <div ref={mapRef} className="w-full h-full rounded-md overflow-hidden relative z-0" />

      {/* Map Stats - Bottom Left */}
      <div className="absolute bottom-3 left-3 bg-slate-900/90 backdrop-blur-sm px-3 py-2 rounded-md text-xs z-[900] border border-cyan-400/30 pointer-events-none">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
          <span className="text-slate-300">
            {locations.length} IP {locations.length === 1 ? 'address' : 'addresses'} plotted
            {estimatedCount > 0 && (
              <span className="text-amber-400 ml-1">
                ({estimatedCount} estimated)
              </span>
            )}
          </span>
        </div>
      </div>

      {/* Interactive Info Window Popup */}
      <AnimatePresence>
        {activePopup && (
          <MapInfoWindow
            data={activePopup.data}
            position={activePopup.position}
            onClose={() => setActivePopup(null)}
            onSave={handleSaveDescription}
            isAdmin={isAdmin}
            isSaving={updateIOCMutation.isPending}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export function NetworkSection({ iocs, networkActivity, malwareId, isAdmin }: NetworkSectionProps) {
  const domains = iocs.filter(i => i.type === "domain");
  const ips = iocs.filter(i => i.type === "ip");
  const urls = iocs.filter(i => i.type === "url");

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [activityText, setActivityText] = useState(networkActivity || "");
  const queryClient = useQueryClient();

  useEffect(() => {
    setActivityText(networkActivity || "");
  }, [networkActivity]);

  const updateMutation = useMutation({
    mutationFn: async (text: string) => {
      if (!malwareId) throw new Error("No malware ID");
      const response = await fetch(`/api/malware/${malwareId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ networkActivity: text }),
      });
      if (!response.ok) throw new Error('Failed to update network activity');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/malware/${malwareId}`] });
      setEditDialogOpen(false);
    }
  });

  const hasNetworkData = domains.length > 0 || ips.length > 0 || urls.length > 0;

  // Load Leaflet CSS and JS
  useEffect(() => {
    if (!(window as any).L) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css';
      document.head.appendChild(link);

      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js';
      document.body.appendChild(script);
    }
  }, []);

  if (!hasNetworkData && !networkActivity && !isAdmin) {
    return (
      <div className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-md p-8 text-center">
        <Globe className="w-12 h-12 text-slate-500 mx-auto mb-3" />
        <p className="text-slate-400">No network indicators available</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Network Activity Summary */}
      {(networkActivity || isAdmin) && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-md p-4 relative group"
        >
          <div className="flex justify-between items-start mb-2">
            <h4 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <Wifi className="w-4 h-4 text-cyan-400" />
              Network Activity Summary
            </h4>
            {isAdmin && (
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-cyan-500/20 hover:text-cyan-400"
                onClick={() => setEditDialogOpen(true)}
              >
                <Edit className="w-3 h-3" />
              </Button>
            )}
          </div>
          {networkActivity ? (
            <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap">
              {networkActivity}
            </p>
          ) : (
            <p className="text-sm text-slate-500 italic">
              No network activity summary available. Click edit to add one.
            </p>
          )}
        </motion.div>
      )}

      {/* Edit Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="border-cyan-500/20 bg-slate-900/95 backdrop-blur-xl">
          <DialogHeader>
            <DialogTitle className="text-cyan-400">Edit Network Activity</DialogTitle>
            <DialogDescription>
              Update the network activity summary for this malware family.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={activityText}
                onChange={(e) => setActivityText(e.target.value)}
                placeholder="Describe the network behavior..."
                className="h-40 bg-slate-950/50 border-cyan-500/20 focus:border-cyan-500/50"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)} className="border-slate-700 hover:bg-slate-800">
              Cancel
            </Button>
            <Button
              onClick={() => updateMutation.mutate(activityText)}
              disabled={updateMutation.isPending}
              className="bg-cyan-600 hover:bg-cyan-700 text-white"
            >
              {updateMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


      {/* Geo Map with Real IP Locations */}
      {ips.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-md overflow-hidden"
        >
          <div className="p-4 border-b border-slate-700/50">
            <h4 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-purple-400" />
              Geographic Distribution
            </h4>
          </div>
          <GeoMap ips={ips} isAdmin={isAdmin} />
        </motion.div>
      )}

      {/* Network Indicators Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Domains */}
        <NetworkIndicatorPanel
          title="Domains"
          icon={Globe}
          items={domains}
          color="purple"
          delay={0.2}
        />

        {/* IPs */}
        <NetworkIndicatorPanel
          title="IP Addresses"
          icon={Server}
          items={ips}
          color="red"
          delay={0.3}
        />

        {/* URLs */}
        <NetworkIndicatorPanel
          title="URLs"
          icon={Link2}
          items={urls}
          color="cyan"
          delay={0.4}
        />
      </div>
    </div>
  );
}

interface NetworkIndicatorPanelProps {
  title: string;
  icon: typeof Globe;
  items: NetworkIOC[];
  color: "cyan" | "purple" | "red";
  delay: number;
}

function NetworkIndicatorPanel({ title, icon: Icon, items, color, delay }: NetworkIndicatorPanelProps) {
  const colorMap = {
    cyan: "text-cyan-400 border-cyan-400/30 bg-cyan-400/10",
    purple: "text-purple-400 border-purple-400/30 bg-purple-400/10",
    red: "text-red-400 border-red-400/30 bg-red-400/10",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="bg-slate-800/30 backdrop-blur-sm border border-slate-700/50 rounded-md"
      data-testid={`panel-network-${title.toLowerCase().replace(/\s+/g, "-")}`}
    >
      <div className="p-3 border-b border-slate-700/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className={cn("w-4 h-4", colorMap[color].split(" ")[0])} />
          <span className="text-sm font-medium text-slate-100">{title}</span>
        </div>
        <Badge variant="secondary" className="text-xs bg-slate-700/50 text-slate-300">
          {items.length}
        </Badge>
      </div>

      <div className="p-3 max-h-48 overflow-y-auto space-y-1.5 custom-scrollbar">
        {items.length === 0 ? (
          <p className="text-xs text-slate-400 text-center py-2">No data</p>
        ) : (
          items.map((item, index) => (
            <div
              key={item.id || index}
              className={cn(
                "px-2 py-1.5 rounded-sm text-xs font-mono truncate border transition-colors hover:bg-opacity-20",
                colorMap[color]
              )}
              title={item.value}
              data-testid={`indicator-${item.id || index}`}
            >
              {item.value}
            </div>
          ))
        )}
      </div>
    </motion.div>
  );
}

// Demo with more sample IPs
export default function Demo() {
  const sampleIOCs: NetworkIOC[] = [
    { id: "1", type: "ip", value: "8.8.8.8" },
    { id: "2", type: "ip", value: "1.1.1.1" },
    { id: "3", type: "ip", value: "13.107.42.14" },
    { id: "4", type: "ip", value: "151.101.1.140" },
    { id: "5", type: "ip", value: "104.244.42.1" },
    { id: "6", type: "ip", value: "185.199.108.153" },
    { id: "7", type: "domain", value: "malicious-site.com" },
    { id: "8", type: "domain", value: "phishing-domain.net" },
    { id: "9", type: "url", value: "https://suspicious.com/payload" },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Network Threat Intelligence</h1>
        <NetworkSection
          iocs={sampleIOCs}
          networkActivity="Multiple suspicious connections detected from compromised hosts. Command and control traffic observed across 6 IP addresses with data exfiltration patterns."
        />
      </div>
    </div>
  );
}