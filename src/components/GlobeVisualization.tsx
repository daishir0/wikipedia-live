'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useStore, extractLanguage, getEditSizeCategory } from '@/lib/store';
import type { GlobeMethods } from 'react-globe.gl';
import { EditEventWithMeta, GlobeCamera } from '@/types';
import * as THREE from 'three';

// Dynamic import of react-globe.gl to avoid SSR issues
const Globe = dynamic(() => import('react-globe.gl'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full w-full bg-black">
      <div className="text-white text-xl">Loading Globe...</div>
    </div>
  ),
});

// Globe radius (react-globe.gl default)
const GLOBE_RADIUS = 100;

// Convert lat/lng to 3D Cartesian coordinates
function latLngToVector3(lat: number, lng: number, altitude: number = 0): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const radius = GLOBE_RADIUS * (1 + altitude);

  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const y = radius * Math.cos(phi);
  const z = radius * Math.sin(phi) * Math.sin(theta);

  return new THREE.Vector3(x, y, z);
}

// Calculate opacity based on age (fade out over 5 seconds)
function calculateOpacity(createdAt: number, now: number): number {
  const age = now - createdAt;
  const maxAge = 5000; // 5 seconds
  if (age >= maxAge) return 0;
  return 1 - age / maxAge;
}

// Calculate altitude for animation (rises up then stays)
function calculateAltitude(createdAt: number, now: number, baseSize: number, isNew: boolean, isMajor: boolean): number {
  const age = now - createdAt;
  const riseTime = 500; // 0.5 seconds to rise

  // Enhanced altitude for special events
  let altitudeMultiplier = 1;
  if (isNew) {
    altitudeMultiplier = 1.5; // New articles get taller pillars
  } else if (isMajor) {
    altitudeMultiplier = 1.3; // Major edits get taller pillars
  }

  const maxAltitude = (0.1 + baseSize * 0.2) * altitudeMultiplier;

  if (age < riseTime) {
    // Rising phase
    return (age / riseTime) * maxAltitude;
  }
  return maxAltitude;
}

export default function GlobeVisualization() {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(Date.now());
  const [isReady, setIsReady] = useState(false);
  const editEvents = useStore((state) => state.editEvents);
  const filter = useStore((state) => state.filter);
  const setSelectedEvent = useStore((state) => state.setSelectedEvent);
  const setGlobeCamera = useStore((state) => state.setGlobeCamera);

  // Create a map of events for click handler
  const eventMap = useMemo(() => {
    const map = new Map<string, EditEventWithMeta>();
    editEvents.forEach((event) => {
      map.set(event.id, event);
    });
    return map;
  }, [editEvents]);

  // Update time every 50ms for smooth animations
  useEffect(() => {
    const interval = setInterval(() => {
      setNow(Date.now());
    }, 50);
    return () => clearInterval(interval);
  }, []);

  // Convert edit events to point data with animation
  const pointsData = useMemo(() => {
    return editEvents
      .filter((event) => {
        // Apply language filter
        if (filter.languages.length > 0) {
          const lang = extractLanguage(event.wiki);
          if (!filter.languages.includes(lang)) {
            return false;
          }
        }
        return true;
      })
      .map((event) => {
        const opacity = calculateOpacity(event.createdAt, now);
        const sizeCategory = getEditSizeCategory(event);
        const isNew = sizeCategory === 'new';
        const byteDiff = event.lengthNew - event.lengthOld;
        const isMajor = byteDiff >= 500;
        const altitude = calculateAltitude(event.createdAt, now, event.size, isNew, isMajor);

        // Bot edits are more subtle (smaller, less opaque)
        const botMultiplier = event.bot ? 0.6 : 1;

        return {
          id: event.id,
          lat: event.position.lat,
          lng: event.position.lng,
          altitude,
          color: event.color,
          radius: event.size * 0.8 * botMultiplier * (isNew ? 1.3 : isMajor ? 1.15 : 1),
          opacity: opacity * botMultiplier,
          isNew,
          isMajor,
          isBot: event.bot,
          title: event.title,
        };
      })
      .filter((point) => point.opacity > 0);
  }, [editEvents, now, filter.languages]);

  // Handle point click
  const handlePointClick = useCallback((point: { id: string }) => {
    const event = eventMap.get(point.id);
    if (event) {
      setSelectedEvent(event);
    }
  }, [eventMap, setSelectedEvent]);

  // Labels for NEW articles and MAJOR edits
  const labelsData = useMemo(() => {
    return pointsData
      .filter((point) => point.isNew || point.isMajor)
      .map((point) => ({
        id: `label-${point.id}`,
        lat: point.lat,
        lng: point.lng,
        text: point.isNew ? '✨ NEW' : '📈',
        color: point.color,
        size: point.isNew ? 1.5 : 1.2,
        altitude: point.altitude + 0.05,
      }));
  }, [pointsData]);

  // Configure globe when ready
  const handleGlobeReady = useCallback(() => {
    setIsReady(true);
  }, []);

  // Set up globe when element is available
  useEffect(() => {
    if (isReady && globeRef.current && containerRef.current) {
      // Enable auto-rotation
      const controls = globeRef.current.controls();
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.3;

      // Create getScreenPosition function for 3D to 2D projection
      const globe = globeRef.current;
      const container = containerRef.current;

      const globeCamera: GlobeCamera = {
        getScreenPosition: (lat: number, lng: number, altitude: number) => {
          const camera = globe.camera();
          if (!camera) return null;

          // Convert lat/lng to 3D position
          const position = latLngToVector3(lat, lng, altitude);

          // Check if the point is visible (facing the camera)
          const cameraPos = camera.position.clone();
          const pointToCamera = cameraPos.sub(position).normalize();
          const surfaceNormal = position.clone().normalize();
          const dotProduct = pointToCamera.dot(surfaceNormal);

          // If dot product is negative, point is on the far side of the globe
          const visible = dotProduct > -0.1;

          // Project 3D position to 2D screen coordinates
          const projected = position.clone().project(camera);

          // Convert from normalized device coordinates (-1 to 1) to screen coordinates
          const rect = container.getBoundingClientRect();
          const x = ((projected.x + 1) / 2) * rect.width;
          const y = ((-projected.y + 1) / 2) * rect.height;

          return { x, y, visible };
        },
      };

      setGlobeCamera(globeCamera);
    }

    return () => {
      setGlobeCamera(null);
    };
  }, [isReady, setGlobeCamera]);

  return (
    <div ref={containerRef} className="relative w-full h-full bg-black">
      <Globe
        ref={globeRef}
        globeImageUrl="//unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
        bumpImageUrl="//unpkg.com/three-globe/example/img/earth-topology.png"
        backgroundImageUrl="//unpkg.com/three-globe/example/img/night-sky.png"
        onGlobeReady={handleGlobeReady}
        // Points (light beams)
        pointsData={pointsData}
        pointLat="lat"
        pointLng="lng"
        pointAltitude="altitude"
        pointColor={(d) => {
          const point = d as { color: string; opacity: number };
          // Add opacity to color
          const hex = point.color;
          const opacity = Math.floor(point.opacity * 255)
            .toString(16)
            .padStart(2, '0');
          return `${hex}${opacity}`;
        }}
        pointRadius="radius"
        pointsMerge={false}
        onPointClick={(point) => handlePointClick(point as { id: string })}
        // Labels
        labelsData={labelsData}
        labelLat="lat"
        labelLng="lng"
        labelText="text"
        labelSize="size"
        labelDotRadius={0}
        labelColor={(d) => {
          const label = d as { color: string };
          return label.color;
        }}
        labelAltitude="altitude"
        labelResolution={2}
        // Atmosphere
        atmosphereColor="lightskyblue"
        atmosphereAltitude={0.15}
        // Performance
        animateIn={false}
        waitForGlobeReady={true}
      />
    </div>
  );
}
