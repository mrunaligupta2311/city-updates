import { initializeDeviceRegistration } from "./deviceRegistration";
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Keyboard, Linking, ScrollView, StatusBar,
  StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import WebView, { type WebViewProps } from 'react-native-webview';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';


const LEAFLET_HTML = `<!DOCTYPE html>
<html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css">
<style>
html,body,#map{height:100%;width:100%;margin:0;background:#e8edf2}
.leaflet-container{font-family:Arial,sans-serif}
.pin{border:0;background:transparent}
.pin span{display:block;width:15px;height:15px;border:3px solid white;border-radius:50%;box-shadow:0 2px 8px #0006}
.user-pin span{width:16px;height:16px;background:#1685ff;box-shadow:0 0 0 7px #1685ff33}
</style></head><body><div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
(function(){
 const map=L.map('map').setView([22.3072,73.1812],13);
 L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{
  maxZoom:19,attribution:'&copy; OpenStreetMap contributors'
 }).addTo(map);
 L.control.zoom({position:'bottomright'}).addTo(map);
 const layers=L.layerGroup().addTo(map);
 map.on('click',e=>send({type:'map-click',latitude:e.latlng.lat,longitude:e.latlng.lng}));
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function icon(color,cls){
  return L.divIcon({className:'pin '+cls,html:'<span style="background:'+color+'"></span>',iconSize:[23,23],iconAnchor:[11,11]});
 }
 function send(data){
  if(window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(data));
 }
 function render(d){
  layers.clearLayers();
  (d.projects||[]).forEach(p=>{
   const lat=Number(p.latitude),lng=Number(p.longitude);
   if(!Number.isFinite(lat)||!Number.isFinite(lng))return;
   const st=String(p.status||'').toUpperCase();
   const c=st==='COMPLETED'?'#15966b':st==='ONGOING'?'#e65c4f':'#d99022';
   const m=L.marker([lat,lng],{icon:icon(c,'project-pin')});
   m.bindPopup('<b>'+esc(p.project_name)+'</b><br>'+esc(p.affected_road||''));
   m.on('click',()=>send({type:'project',id:p.id}));
   layers.addLayer(m);
  });
  (d.damages||[]).forEach(x=>{
   const lat=Number(x.latitude),lng=Number(x.longitude);
   if(!Number.isFinite(lat)||!Number.isFinite(lng))return;
   L.marker([lat,lng],{icon:icon('#e53935','damage-pin')})
    .bindPopup('<b>Road damage</b><br>'+esc(x.severity)+'<br>'+esc(x.road_name)+'<br>'+esc(x.damage_type))
    .addTo(layers);
  });
  if(d.origin){
   const x=d.origin,lat=Number(x.latitude),lng=Number(x.longitude);
   if(Number.isFinite(lat)&&Number.isFinite(lng))
    L.marker([lat,lng],{icon:icon('#15966b','origin-pin')})
     .bindPopup(esc(x.name||'Starting point')).addTo(layers);
  }
  if(d.destination){
   const x=d.destination,lat=Number(x.latitude),lng=Number(x.longitude);
   if(Number.isFinite(lat)&&Number.isFinite(lng))
    L.marker([lat,lng],{icon:icon('#2459d3','destination-pin')})
     .bindPopup(esc(x.name||'Destination')).addTo(layers);
  }
  (d.routes||[]).forEach((r,i)=>{
   const pts=(r.coordinates||[]).map(p=>[Number(p.latitude),Number(p.longitude)]);
   if(pts.length<2)return;
   const active=i===d.activeRoute;
   L.polyline(pts,{color:active?'#2463eb':'#91a5c5',weight:active?6:4,
    opacity:.9,dashArray:active?null:'7 8'}).addTo(layers);
  });
  if(d.location){
   const x=d.location,lat=Number(x.latitude),lng=Number(x.longitude);
   if(Number.isFinite(lat)&&Number.isFinite(lng))
    L.marker([lat,lng],{icon:icon('#1685ff','user-pin')}).addTo(layers);
  }
 }
 function receive(e){
  let m;try{m=JSON.parse(e.data)}catch(_){return}
  if(m.type==='update')render(m.data||{});
  if(m.type==='center')map.setView([m.latitude,m.longitude],m.zoom||15);
  if(m.type==='fit'&&m.points&&m.points.length)
   map.fitBounds(L.latLngBounds(m.points.map(p=>[p.latitude,p.longitude])),{padding:[45,45],maxZoom:16});
 }
 window.addEventListener('message',receive);
 document.addEventListener('message',receive);
 send({type:'ready'});
})();
</script></body></html>`;

const API = (process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:8000').replace(/\/$/, '');
const PHOTON = 'https://photon.komoot.io/api/';
const OSRM = 'https://router.project-osrm.org/route/v1/driving/';
const HOME = { latitude: 22.3072, longitude: 73.1812, zoom: 13 };

type Point = { latitude: number; longitude: number };
type Place = Point & { name: string; detail?: string };
type NavigationStep = {
  instruction: string;
  point: Point;
};

type RouteOption = {
  coordinates: Point[]; distance: number; duration: number;
  damageCount: number; riskScore: number; steps: NavigationStep[];
  impactedProjects: Project[]; damagedRoads: DamageReport[];
};
type DamageReport = {
  id: string | number; road_name: string; damage_type: string;
  severity: string; latitude: number; longitude: number;
  remarks?: string; status?: string;
};
type Project = {
  id: string; project_name: string; affected_road: string;
  description?: string; status: string; latitude: number; longitude: number;
  source_url?: string;
};
type CivicUpdate = {
  id: string; title: string; source_url: string; source_name: string;
  category: string; excerpt?: string;
  verification_status?: string;
  last_checked_at?: string;
};

async function getJson(url: string) {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'CityUpdates/1.0 (Android)',
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.detail || body.message || `Request failed (${response.status})`);
  return body;
}

function AppContent() {
  useEffect(() => {
    initializeDeviceRegistration();
  }, []);

  const map = useRef<WebView<{}>>(null);
  const mapReadyRef = useRef(false);
  const mapQueueRef = useRef<string[]>([]);

  const sendMapCommand = useCallback((payload: object) => {
    const message = JSON.stringify(payload);
    if (mapReadyRef.current) map.current?.postMessage(message);
    else mapQueueRef.current.push(message);
  }, []);

  const centerMap = useCallback((point: Point, zoom = 15) => {
    sendMapCommand({ type: 'center', latitude: point.latitude, longitude: point.longitude, zoom });
  }, [sendMapCommand]);

  const fitMap = useCallback((points: Point[]) => {
    if (points.length) sendMapCommand({ type: 'fit', points });
  }, [sendMapCommand]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [location, setLocation] = useState<Place | null>(null);
  const [locationStatus, setLocationStatus] = useState('Location not enabled');
  const [search, setSearch] = useState('');
  const [fromSearch, setFromSearch] = useState('');
  const [searchTarget, setSearchTarget] = useState<'FROM' | 'TO'>('TO');
  const [manualOrigin, setManualOrigin] = useState<Place | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [pickingPin, setPickingPin] = useState(false);
  const [destination, setDestination] = useState<Place | null>(null);
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [activeRoute, setActiveRoute] = useState(0);
  const [busy, setBusy] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [updates, setUpdates] = useState<CivicUpdate[]>([]);
  const [filter, setFilter] = useState('ALL');
  const [selected, setSelected] = useState<Project | null>(null);
  const [damages, setDamages] = useState<DamageReport[]>([]);
  const [showReport, setShowReport] = useState(false);
  const [reportRoad, setReportRoad] = useState('');
  const [reportType, setReportType] = useState('POTHOLE');
  const [reportSeverity, setReportSeverity] = useState('MEDIUM');
  const [reportRemarks, setReportRemarks] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [navigating, setNavigating] = useState(false);
  const [navInstruction, setNavInstruction] = useState('');
  const watch = useRef<Location.LocationSubscription | null>(null);
  const navStepIndex = useRef(0);
  const navStepsRef = useRef<NavigationStep[]>([]);
  const navCoordinatesRef = useRef<Point[]>([]);
  const navDestinationRef = useRef<Place | null>(null);
  const reroutingRef = useRef(false);
  const offRouteCountRef = useRef(0);
  const lastRerouteRef = useRef(0);

  const loadPublicData = useCallback(async () => {
    try {
      const data = await getJson(`${API}/api/projects?city=Vadodara&limit=100`);
      setProjects((data.projects || []).filter((p: Project) =>
        Number.isFinite(Number(p.latitude)) && Number.isFinite(Number(p.longitude))
      ));
    } catch { setProjects([]); }

    try {
      const data = await getJson(`${API}/api/civic-updates?limit=30`);
      setUpdates(data.updates || []);
    } catch { setUpdates([]); }

    try {
      const data = await getJson(`${API}/api/road-damage`);
      const rows = data.reports || [];
      setDamages(rows.filter((r: DamageReport) =>
        Number.isFinite(Number(r.latitude)) &&
        Number.isFinite(Number(r.longitude)) &&
        !['RESOLVED', 'CLOSED'].includes(String(r.status || '').toUpperCase())
      ));
    } catch { setDamages([]); }
  }, []);

  const locate = useCallback(async () => {
    setBusy(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setLocationStatus('Location permission denied — search still works');
        Alert.alert('Location permission', 'Allow location access to get directions from your current position. You can still search places without it.');
        return null;
      }
      const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const point = { latitude: current.coords.latitude, longitude: current.coords.longitude };
      setLocation({ ...point, name: 'My location' });
      setLocationStatus('Using your current location');
      centerMap(point, 15);
      return { ...point, name: 'My location' };
    } catch (error: any) {
      setLocationStatus('Could not get current location');
      Alert.alert('Location unavailable', error.message || 'Please try again.');
      return null;
    } finally { setBusy(false); }
  }, []);

  useEffect(() => {
    loadPublicData();
    locate().catch(() => {});
    return () => {
      if (timer.current) clearTimeout(timer.current);
      watch.current?.remove();
    };
  }, [loadPublicData, locate]);

  async function searchPlaces(value: string) {
    setSearching(true);
    try {
      let found: Place[] = [];

      // Primary geocoder: Photon.
      try {
        const data = await getJson(
          `${PHOTON}?q=${encodeURIComponent(value)}&limit=15&lang=en${location ? `&lat=${location.latitude}&lon=${location.longitude}&zoom=14` : ''}`
        );
        found = (data.features || []).map((f: any) => {
          const props = f.properties || {};
          const name = props.name || props.street || props.city || props.county || 'Place';
          const detail = [
            props.street && props.street !== name ? props.street : null,
            props.city, props.state, props.country
          ].filter(Boolean).filter((v: string, i: number, a: string[]) => a.indexOf(v) === i).join(', ');

          return {
            name, detail,
            longitude: Number(f.geometry?.coordinates?.[0]),
            latitude: Number(f.geometry?.coordinates?.[1]),
          };
        }).filter((p: Place) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
      } catch {
        // Fallback below.
      }

      // Fallback geocoder: OpenStreetMap Nominatim.
      if (!found.length) {
        const data = await getJson(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=8&accept-language=en&q=${encodeURIComponent(value)}`
        );

        found = (data || []).map((item: any) => ({
          name: item.name || item.display_name?.split(',')[0] || 'Place',
          detail: item.display_name || '',
          latitude: Number(item.lat),
          longitude: Number(item.lon),
        })).filter((p: Place) =>
          Number.isFinite(p.latitude) && Number.isFinite(p.longitude)
        );
      }

      if (location && found.length) {
        const rad = (n: number) => n * Math.PI / 180;
        const distance = (a: Point, b: Point) => {
          const dLat = rad(b.latitude - a.latitude);
          const dLng = rad(b.longitude - a.longitude);
          const x = Math.sin(dLat / 2) ** 2 +
            Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) *
            Math.sin(dLng / 2) ** 2;
          return 6371000 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
        };
        found.sort((a, b) => distance(location, a) - distance(location, b));
      }
      setPlaces(found);
      if (!found.length) Alert.alert('No results', 'Try a place, road, landmark or locality/area name.');
    } catch (error: any) {
      Alert.alert('Search unavailable', error.message || 'Please try again later.');
    } finally {
      setSearching(false);
    }
  }

  function onSearch(value: string, target: 'FROM' | 'TO' = 'TO') {
    setSearchTarget(target);
    if (target === 'FROM') setFromSearch(value);
    else setSearch(value);
    setPlaces([]);
    if (timer.current) clearTimeout(timer.current);
    if (value.trim().length >= 2) timer.current = setTimeout(() => searchPlaces(value.trim()), 1000);
  }

  function selectPlace(place: Place) {
    Keyboard.dismiss();
    setPlaces([]);
    if (searchTarget === 'FROM') {
      setManualOrigin(place);
      setFromSearch(place.name);
      setRoutes([]);
      setDestination(null);
      centerMap(place, 15);
      return;
    }
    setSearch(place.name);
    buildRoute(place, manualOrigin || location || undefined);
  }

  async function buildRoute(place: Place, originOverride?: Point) {
    Keyboard.dismiss();
    let origin = originOverride || manualOrigin || location;
    if (!origin) origin = await locate();
    if (!origin) {
      Alert.alert('Starting point required', 'Enable location permission to calculate directions from your current position.');
      return;
    }
    setBusy(true);
    setPlaces([]);
    try {
      const url = `${OSRM}${origin.longitude},${origin.latitude};${place.longitude},${place.latitude}?alternatives=3&steps=true&overview=full&geometries=geojson`;
      const data = await getJson(url);
      if (!data.routes?.length) throw new Error('No driving route found for this destination.');
      const options: RouteOption[] = data.routes.map((r: any) => ({
        coordinates: (r.geometry?.coordinates || []).map(([lng, lat]: number[]) => ({
          latitude: lat, longitude: lng,
        })),
        distance: Number(r.distance),
        duration: Number(r.duration),
        damageCount: 0,
        riskScore: 0,
        impactedProjects: [],
        damagedRoads: [],
        steps: [
          ...(r.legs || []).flatMap((leg: any) =>
            (leg.steps || []).map((step: any) => {
              const m = step.maneuver || {};
              const coords = m.location || [place.longitude, place.latitude];
              return {
                instruction: `${String(m.type || 'Continue').replace(/_/g, ' ')}${m.modifier ? ` ${m.modifier}` : ''}${step.name ? ` onto ${step.name}` : ''}`,
                point: { latitude: Number(coords[1]), longitude: Number(coords[0]) },
              };
            })
          ),
          {
            instruction: 'You have arrived at your destination.',
            point: place,
          },
        ],
      })).filter((r: RouteOption) => r.coordinates.length > 1);
      if (!options.length) throw new Error('No usable route returned.');

      const meters = (a: Point, b: Point) => {
        const rad = (n: number) => n * Math.PI / 180;
        const dLat = rad(b.latitude - a.latitude);
        const dLng = rad(b.longitude - a.longitude);
        const x = Math.sin(dLat / 2) ** 2 +
          Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) *
          Math.sin(dLng / 2) ** 2;
        return 6371000 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
      };

      await Promise.all(options.map(async route => {
        try {
          // Keep the request within the backend's 10,000-coordinate limit.
          const stride = Math.max(1, Math.ceil(route.coordinates.length / 10000));
          const sampled = route.coordinates.filter((_, i) => i % stride === 0);
          const last = route.coordinates[route.coordinates.length - 1];
          if (sampled[sampled.length - 1] !== last) sampled.push(last);

          const coordinates = sampled.map(point => [point.longitude, point.latitude]);
          try {
            const response = await fetch(`${API}/api/road-damage/route-impact`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ route_coordinates: coordinates, buffer_meters: 300, city: 'Vadodara' }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error('Road damage API unavailable');
            route.damagedRoads = result.damaged_roads || [];
            route.damageCount = Number(result.count ?? route.damagedRoads.length);
          } catch {
            const fallbackStride = Math.max(1, Math.floor(route.coordinates.length / 80));
            const fallbackSample = route.coordinates.filter((_, i) => i % fallbackStride === 0);
            route.damagedRoads = damages.filter(d => fallbackSample.some(point => meters(point, d) <= 300));
            route.damageCount = route.damagedRoads.length;
          }

          try {
            const response = await fetch(`${API}/api/projects/route-impact`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ route_coordinates: coordinates, buffer_meters: 300, city: 'Vadodara' }),
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error('Construction API unavailable');
            route.impactedProjects = result.impacts || [];
          } catch {
            const fallbackStride = Math.max(1, Math.floor(route.coordinates.length / 80));
            const fallbackSample = route.coordinates.filter((_, i) => i % fallbackStride === 0);
            route.impactedProjects = projects.filter(project =>
              fallbackSample.some(point => meters(point, project) <= 300)
            );
          }

          const damageRisk = route.damagedRoads.reduce((sum, report) => {
            const severity = String(report.severity || '').toUpperCase();
            return sum + (['HIGH', 'CRITICAL'].includes(severity) ? 3 :
              severity === 'MEDIUM' ? 2 : 1);
          }, 0);
          route.riskScore = damageRisk + route.impactedProjects.length * 3;
        } catch {
          // Fallback: compare against the publicly loaded damage markers.
          const stride = Math.max(1, Math.floor(route.coordinates.length / 80));
          const sample = route.coordinates.filter((_, i) => i % stride === 0);
          const nearby = damages.filter(d =>
            sample.some(point => meters(point, d) <= 300)
          );
          route.damagedRoads = nearby;
          route.impactedProjects = projects.filter(project => sample.some(point => meters(point, project) <= 300));
          route.damageCount = nearby.length;
          const damageRisk = nearby.reduce((sum, d) => {
            const severity = String(d.severity || '').toUpperCase();
            return sum + (['HIGH', 'CRITICAL'].includes(severity) ? 3 :
              severity === 'MEDIUM' ? 2 : 1);
          }, 0);
          route.riskScore = damageRisk + route.impactedProjects.length * 3;
        }
      }));
      options.sort((a, b) => a.riskScore - b.riskScore || a.duration - b.duration);
      setRoutes(options);
      setActiveRoute(0);
      setDestination(place);

      if (originOverride && navDestinationRef.current) {
        navStepsRef.current = options[0].steps;
        navCoordinatesRef.current = options[0].coordinates;
        navDestinationRef.current = place;
        navStepIndex.current = 0;
        offRouteCountRef.current = 0;
        setNavInstruction(`New route calculated. ${options[0].steps[0]?.instruction || 'Continue along the highlighted route.'}`);
      }
      setSelected(null);
      setSearch(place.name);
      fitMap(options[0].coordinates);
    } catch (error: any) {
      if (originOverride) {
        setNavInstruction('Automatic rerouting failed. Please stop navigation and calculate directions again.');
      } else {
        Alert.alert('Directions unavailable', error.message || 'Could not calculate the route.');
      }
    } finally { setBusy(false); }
  }

  function chooseRoute(index: number) {
    stopNavigation();
    setActiveRoute(index);
    const route = routes[index];
    if (route) fitMap(route.coordinates);
  }

  async function submitAnonymousReport() {
    if (!location) {
      Alert.alert('Location required', 'Allow device location before reporting damage.');
      return;
    }
    if (reportRoad.trim().length < 2 || reportRemarks.trim().length < 2) {
      Alert.alert('Details required', 'Enter the road name and a short description.');
      return;
    }
    setReportBusy(true);
    try {
      const response = await fetch(`${API}/api/road-damage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          road_name: reportRoad.trim(),
          latitude: location.latitude,
          longitude: location.longitude,
          damage_type: reportType,
          severity: reportSeverity,
          remarks: reportRemarks.trim(),
          photo_url: null,
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.detail || `Request failed (${response.status})`);
      setShowReport(false);
      setReportRoad('');
      setReportRemarks('');
      Alert.alert('Report submitted', 'Your anonymous report was submitted.');
      await loadPublicData();
    } catch (error: any) {
      Alert.alert('Report failed', error.message || 'Please try again.');
    } finally {
      setReportBusy(false);
    }
  }

  async function startNavigation() {
    if (!active || !destination) return;
    let current = location;
    if (!current) current = await locate();
    if (!current) return;

    if (manualOrigin) {
      const rad = (n: number) => n * Math.PI / 180;
      const dLat = rad(current.latitude - manualOrigin.latitude);
      const dLng = rad(current.longitude - manualOrigin.longitude);
      const a = Math.sin(dLat / 2) ** 2 +
        Math.cos(rad(manualOrigin.latitude)) * Math.cos(rad(current.latitude)) *
        Math.sin(dLng / 2) ** 2;
      const distance = 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

      if (distance > 50) {
        setManualOrigin(null);
        setFromSearch('My location');
        await buildRoute(destination, current);
        Alert.alert('Route updated', 'Route is now calculated from your current GPS location. Tap Start navigation again.');
        return;
      }
    }

    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        Alert.alert('Location required', 'Allow location access to navigate.');
        return;
      }
      watch.current?.remove();
      navStepIndex.current = 0;
      navStepsRef.current = active.steps;
      navCoordinatesRef.current = active.coordinates;
      navDestinationRef.current = destination;
      offRouteCountRef.current = 0;
      reroutingRef.current = false;
      lastRerouteRef.current = 0;

      watch.current = await Location.watchPositionAsync({
        accuracy: Location.Accuracy.High,
        timeInterval: 2000,
        distanceInterval: 5,
      }, position => {
        const point = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
        setLocation({ ...point, name: 'My location' });
        centerMap(point, 17);

        const distanceMeters = (a: Point, b: Point) => {
          const rad = (n: number) => n * Math.PI / 180;
          const dLat = rad(b.latitude - a.latitude);
          const dLng = rad(b.longitude - a.longitude);
          const x = Math.sin(dLat / 2) ** 2 +
            Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) *
            Math.sin(dLng / 2) ** 2;
          return 6371000 * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
        };

        const target = navDestinationRef.current;
        const steps = navStepsRef.current;
        const routeCoordinates = navCoordinatesRef.current;

        if (target && distanceMeters(point, target) <= 35) {
          watch.current?.remove();
          watch.current = null;
          setNavigating(false);
          setNavInstruction('You have arrived at your destination.');
          navStepIndex.current = Math.max(0, steps.length - 1);
          return;
        }

        // Advance instructions when approaching the next maneuver.
        let index = navStepIndex.current;
        while (
          index < steps.length - 1 &&
          distanceMeters(point, steps[index + 1].point) <= 45
        ) {
          index += 1;
        }

        if (index !== navStepIndex.current) {
          navStepIndex.current = index;
          setNavInstruction(steps[index]?.instruction || 'Continue along the route.');
        }

        // Detect sustained deviation from the selected route.
        if (routeCoordinates.length > 1 && !reroutingRef.current) {
          const stride = Math.max(1, Math.floor(routeCoordinates.length / 250));
          const sampled = routeCoordinates.filter((_, i) => i % stride === 0);
          const nearest = Math.min(...sampled.map(p => distanceMeters(point, p)));

          if (nearest > 90) {
            offRouteCountRef.current += 1;
          } else {
            offRouteCountRef.current = 0;
          }

          const now = Date.now();
          if (
            offRouteCountRef.current >= 3 &&
            now - lastRerouteRef.current >= 20000 &&
            target
          ) {
            reroutingRef.current = true;
            lastRerouteRef.current = now;
            offRouteCountRef.current = 0;
            setNavInstruction('You are off route. Recalculating directions...');

            buildRoute(target, point)
              .catch(() => {
                setNavInstruction('Route recalculation failed. Follow the displayed route or stop navigation.');
              })
              .finally(() => {
                reroutingRef.current = false;
              });
          }
        }
      });
      setNavigating(true);
      setNavInstruction(active.steps[0]?.instruction || 'Continue along the highlighted route.');
    } catch (error: any) {
      Alert.alert('Navigation unavailable', error.message || 'Could not start navigation.');
    }
  }

  function stopNavigation() {
    watch.current?.remove();
    watch.current = null;
    setNavigating(false);
    setNavInstruction('');
    navStepIndex.current = 0;
    navStepsRef.current = [];
    navCoordinatesRef.current = [];
    navDestinationRef.current = null;
    offRouteCountRef.current = 0;
    reroutingRef.current = false;
    if (location) centerMap(location, 15);
  }

  const color = (status: string) =>
    status === 'ONGOING' ? '#E65C4F' : status === 'COMPLETED' ? '#15966B' : '#D99022';
  const visible = projects.filter(p => filter === 'ALL' || p.status?.toUpperCase() === filter);
  const active = routes[activeRoute];

  // Keep all map markers synchronized whenever location or map data changes.
  useEffect(() => {
    sendMapCommand({
      type: 'update',
      data: {
        projects: projects.filter(p => filter === 'ALL' || p.status?.toUpperCase() === filter),
        damages,
        destination,
        origin: manualOrigin,
        routes,
        activeRoute,
        location,
      },
    });
  }, [visible, damages, destination, manualOrigin, routes, activeRoute, location, sendMapCommand]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.logo}><Text style={styles.logoText}>C</Text></View>
          <View>
            <Text style={styles.brand}>CITY UPDATES</Text>
            <Text style={styles.subtitle}>Explore. Navigate. Stay informed.</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.gpsButton} onPress={locate} disabled={busy}>
          {busy ? <ActivityIndicator color="#2459D3" size="small" /> :
            <Text style={styles.gpsText}>◎ My location</Text>}
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>A</Text>
          <TextInput style={styles.searchInput} placeholder="From: My location"
            placeholderTextColor="#929DB0" value={fromSearch}
            onFocus={() => setSearchTarget('FROM')} onChangeText={v => onSearch(v, 'FROM')} returnKeyType="search"
            onSubmitEditing={() => fromSearch.trim().length >= 2 && searchPlaces(fromSearch.trim())} />
          <TouchableOpacity onPress={() => {
            setManualOrigin(null); setFromSearch(''); setPlaces([]); setRoutes([]); setDestination(null);
          }}><Text style={styles.clear}>◎</Text></TouchableOpacity>
        </View>
        <View style={[styles.searchBox, { marginTop: 7 }]}>
          <Text style={styles.searchIcon}>B</Text>
          <TextInput style={styles.searchInput} placeholder="To: Search destination"
            placeholderTextColor="#929DB0" value={search} onFocus={() => setSearchTarget('TO')} onChangeText={v => onSearch(v, 'TO')}
            returnKeyType="search"
            onSubmitEditing={() => search.trim().length >= 2 && searchPlaces(search.trim())} />
          {searching ? <ActivityIndicator size="small" color="#2459D3" /> :
            search.length > 0 ? <TouchableOpacity onPress={() => {
              setSearch(''); setPlaces([]); setRoutes([]); setDestination(null);
            }}><Text style={styles.clear}>✕</Text></TouchableOpacity> : null}
        </View>
        <View style={styles.pinActions}>
          <TouchableOpacity
            style={styles.pinAction}
            onPress={() => {
              Keyboard.dismiss();
              setSearchTarget('FROM');
              setPickingPin(true);
            }}>
            <Text style={styles.pinActionText}>⌖ Pin A on map</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.pinAction}
            onPress={() => {
              Keyboard.dismiss();
              setSearchTarget('TO');
              setPickingPin(true);
            }}>
            <Text style={styles.pinActionText}>⌖ Pin B on map</Text>
          </TouchableOpacity>
        </View>
        {places.length > 0 && <View style={styles.results}>
          <ScrollView keyboardShouldPersistTaps="handled" nestedScrollEnabled>
            {places.map((place, i) => <TouchableOpacity key={`${place.latitude}-${place.longitude}-${i}`}
              style={styles.result} onPress={() => selectPlace(place)}>
              <View style={styles.resultIcon}><Text style={styles.resultIconText}>⌖</Text></View>
              <View style={styles.resultCopy}>
                <Text style={styles.resultName}>{place.name}</Text>
                <Text style={styles.resultDetail}>{place.detail || 'Location result'}</Text>
              </View>
            </TouchableOpacity>)}
          </ScrollView>
        </View>}
      </View>

      <View style={styles.filters}>
        {['ALL', 'ONGOING', 'UPCOMING', 'COMPLETED'].map(v =>
          <TouchableOpacity key={v} onPress={() => setFilter(v)}
            style={[styles.chip, filter === v && styles.chipActive]}>
            <Text style={[styles.chipText, filter === v && styles.chipTextActive]}>
              {v === 'ALL' ? 'All updates' : v[0] + v.slice(1).toLowerCase()}
            </Text>
          </TouchableOpacity>)}
      </View>

      <View style={styles.mapArea}>
        <WebView
          ref={map}
          style={StyleSheet.absoluteFill}
          originWhitelist={['*']}
          source={{ html: LEAFLET_HTML }}
          javaScriptEnabled
          domStorageEnabled
          onError={(event) => Alert.alert(
            'Map loading error',
            event.nativeEvent.description || 'WebView could not load the map.'
          )}
          onHttpError={(event) => Alert.alert(
            'Map network error',
            `HTTP ${event.nativeEvent.statusCode}: ${event.nativeEvent.description || 'Request failed'}`
          )}
          onMessage={async (event: import('react-native-webview').WebViewMessageEvent) => {
            try {
              const message = JSON.parse(event.nativeEvent.data);
              if (message.type === 'ready') {
                mapReadyRef.current = true;
                mapQueueRef.current.splice(0).forEach(item => map.current?.postMessage(item));
                map.current?.postMessage(JSON.stringify({
                  type: 'update',
                  data: { projects: projects.filter(p => filter === 'ALL' || p.status?.toUpperCase() === filter), damages, destination, origin: manualOrigin, routes, activeRoute, location }
                }));
              } else if (message.type === 'map-click' && pickingPin) {
                const point = { latitude: Number(message.latitude), longitude: Number(message.longitude) };
                if (!Number.isFinite(point.latitude) || !Number.isFinite(point.longitude)) return;
                setPickingPin(false);
                const reverse = await fetch(`https://photon.komoot.io/reverse?lat=${point.latitude}&lon=${point.longitude}&lang=en`);
                const result = await reverse.json();
                const feature = result.features?.[0]?.properties || {};
                const name = [feature.name, feature.street, feature.district, feature.city || feature.town].filter(Boolean).join(', ') || 'Selected map location';
                selectPlace({ ...point, name, detail: name });
              } else if (message.type === 'project') {
                const project = visible.find(p => String(p.id) === String(message.id));
                if (project) {
                  stopNavigation();
                  setSelected(project);
                  setRoutes([]);
                  setDestination(null);
                }
              }
            } catch {}
          }}
          scrollEnabled={false}
          bounces={false}
          overScrollMode="never"
        />
        <View style={styles.mapTag}><View style={styles.dot} />
          <Text style={styles.mapTagText}>MAP VIEW</Text></View>
        <TouchableOpacity style={[styles.mapLocate, { bottom: 65 }]} onPress={() => setPickingPin(v => !v)}>
          <Text style={styles.mapLocateText}>{pickingPin ? '✕' : '⌖'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.mapLocate} onPress={locate}>
          <Text style={styles.mapLocateText}>◎</Text>
        </TouchableOpacity>
        {pickingPin && <View style={[styles.mapTag, { top: 42, left: 12, right: "auto" }]}><Text style={styles.mapTagText}>TAP MAP TO SELECT {searchTarget}</Text></View>}
      </View>

      <View style={styles.panel}>
        {showReport ? <>
          <View style={styles.panelHeader}>
            <Text style={styles.panelTitle}>Report road damage</Text>
            <TouchableOpacity onPress={() => setShowReport(false)}>
              <Text style={styles.action}>Cancel</Text>
            </TouchableOpacity>
          </View>
          <TextInput style={styles.reportInput} placeholder="Road name / location"
            placeholderTextColor="#929DB0" value={reportRoad} onChangeText={setReportRoad} />
          <View style={styles.reportRow}>
            {['POTHOLE', 'CRACK', 'WATERLOGGING', 'OTHER'].map(v =>
              <TouchableOpacity key={v} onPress={() => setReportType(v)}
                style={[styles.reportChip, reportType === v && styles.reportChipActive]}>
                <Text style={[styles.reportChipText, reportType === v && styles.reportChipTextActive]}>{v}</Text>
              </TouchableOpacity>)}
          </View>
          <View style={styles.reportRow}>
            {['LOW', 'MEDIUM', 'HIGH'].map(v =>
              <TouchableOpacity key={v} onPress={() => setReportSeverity(v)}
                style={[styles.reportChip, reportSeverity === v && styles.reportChipActive]}>
                <Text style={[styles.reportChipText, reportSeverity === v && styles.reportChipTextActive]}>{v}</Text>
              </TouchableOpacity>)}
          </View>
          <TextInput style={[styles.reportInput, styles.reportRemarks]}
            placeholder="Describe the damage" placeholderTextColor="#929DB0"
            value={reportRemarks} onChangeText={setReportRemarks} multiline />
          <TouchableOpacity style={styles.primaryButton}
            onPress={submitAnonymousReport} disabled={reportBusy}>
            {reportBusy ? <ActivityIndicator color="#fff" /> :
              <Text style={styles.primaryButtonText}>Submit anonymously</Text>}
          </TouchableOpacity>
          <Text style={styles.disclaimer}>No name, email or account required.</Text>
        </> : selected ? <>
          <View style={styles.panelHeader}>
            <Text style={styles.panelTitle}>{selected.project_name}</Text>
            <TouchableOpacity onPress={() => setSelected(null)}><Text style={styles.action}>Close</Text></TouchableOpacity>
          </View>
          <Text style={styles.body}>{selected.affected_road}</Text>
          <Text style={{ color: color(selected.status?.toUpperCase()), fontSize: 12, fontWeight: '800', marginTop: 8 }}>
            {selected.status}
          </Text>
          <Text style={styles.body}>{selected.description || 'No additional description.'}</Text>
          {selected.source_url ? <TouchableOpacity onPress={() => Linking.openURL(selected.source_url!)}>
            <Text style={styles.action}>View official source ↗</Text></TouchableOpacity> : null}
        </> : destination && active ? <>
          <View style={styles.panelHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>DIRECTIONS</Text>
              <Text style={styles.panelTitle} numberOfLines={1}>{manualOrigin?.name || 'My location'} → {destination.name}</Text>
            </View>
            <TouchableOpacity onPress={() => { stopNavigation(); setRoutes([]); setDestination(null); setSearch(''); }}>
              <Text style={styles.action}>Clear</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.summary}>
            <View><Text style={styles.distance}>{(active.distance / 1000).toFixed(1)} km</Text><Text style={styles.meta}>Distance</Text></View>
            <View><Text style={styles.distance}>{Math.round(active.duration / 60)} min</Text><Text style={styles.meta}>Estimated time</Text></View>
            <View><Text style={styles.distance}>{routes.length}</Text><Text style={styles.meta}>Routes</Text></View>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {routes.map((r, i) => <TouchableOpacity key={i} onPress={() => chooseRoute(i)}
              style={[styles.routeChoice, activeRoute === i && styles.routeActive]}>
              <Text style={[styles.routeTitle, activeRoute === i && styles.routeTitleActive]}>
                {i === 0 ? 'Safer route' : `Alternative ${i}`}
              </Text>
              <Text style={styles.routeMeta}>
                {(r.distance / 1000).toFixed(1)} km · {Math.round(r.duration / 60)} min
              </Text>
              <Text style={styles.routeMeta}>
                {r.damageCount} road issues · {r.impactedProjects.length} roadworks
              </Text>
            </TouchableOpacity>)}
          </ScrollView>
          <View style={styles.routeSummary}>
            <View style={styles.routeSummaryItem}>
              <Text style={styles.routeSummaryNumber}>{active.damageCount}</Text>
              <Text style={styles.routeSummaryLabel}>Road issues</Text>
            </View>
            <View style={styles.routeSummaryItem}>
              <Text style={styles.routeSummaryNumber}>
                {active.damagedRoads.filter(x => String(x.damage_type).toUpperCase().includes('POTHOLE')).length}
              </Text>
              <Text style={styles.routeSummaryLabel}>Potholes</Text>
            </View>
            <View style={styles.routeSummaryItem}>
              <Text style={styles.routeSummaryNumber}>{active.impactedProjects.length}</Text>
              <Text style={styles.routeSummaryLabel}>Construction</Text>
            </View>
          </View>
          <Text style={styles.disclaimer}>
            Mapped project and road-damage counts are route-buffer results. Official VMC notices below are citywide context and are not confirmed route closures.
          </Text>
          <ScrollView style={{ maxHeight: 145 }} nestedScrollEnabled>
          <Text style={styles.subheading}>Construction on this route ({active.impactedProjects.length})</Text>
          {active.impactedProjects.length ? active.impactedProjects.map((item, i) => (
            <View key={String(item.id || i)} style={styles.impactItem}>
              <Text style={styles.projectTitle}>{item.project_name || 'Verified roadwork'}</Text>
              <Text style={styles.projectRoad}>{item.affected_road || 'Vadodara'} · {item.status || 'Status unavailable'}</Text>
            </View>
          )) : <Text style={styles.empty}>No mapped construction geometry detected on this route.</Text>}
          <Text style={[styles.subheading, { marginTop: 9 }]}>Road issues ({active.damagedRoads.length})</Text>
          {active.damagedRoads.length ? active.damagedRoads.map((item, i) => (
            <View key={String(item.id || i)} style={styles.impactItem}>
              <Text style={styles.projectTitle}>{item.road_name || item.damage_type || 'Reported road issue'}</Text>
              <Text style={styles.projectRoad}>{item.damage_type} · {item.severity} · {item.status || 'Reported'}</Text>
            </View>
          )) : <Text style={styles.empty}>No reported road issues detected on this route.</Text>}
          </ScrollView>
          {navigating ? <>
            <Text style={styles.navInstruction}>{navInstruction}</Text>
            <TouchableOpacity style={styles.stopButton} onPress={stopNavigation}>
              <Text style={styles.stopButtonText}>Stop navigation</Text>
            </TouchableOpacity>
          </> : <View style={styles.navActions}>
            <TouchableOpacity style={styles.primaryButton} onPress={startNavigation}>
              <Text style={styles.primaryButtonText}>Start navigation</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryButton} onPress={() => {
              const url = `https://www.google.com/maps/dir/?api=1&destination=${destination.latitude},${destination.longitude}&travelmode=driving`;
              Linking.openURL(url);
            }}>
              <Text style={styles.secondaryButtonText}>Google Maps</Text>
            </TouchableOpacity>
          </View>}
        </> : <>
          <View style={styles.panelHeader}>
            <View><Text style={styles.eyebrow}>CITY INTELLIGENCE</Text>
              <Text style={styles.panelTitle}>Roadwork & civic updates</Text></View>
            <Text style={styles.meta}>{visible.length} projects</Text>
          </View>
          {visible.length === 0 ? <Text style={styles.empty}>No mapped project locations available right now.</Text> :
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {visible.map(p => <TouchableOpacity key={String(p.id)} style={styles.projectCard}
                onPress={() => { setSelected(p); centerMap({ latitude: Number(p.latitude), longitude: Number(p.longitude) }, 15); }}>
                <Text style={{ color: color(p.status?.toUpperCase()), fontWeight: '900', fontSize: 10 }}>
                  {p.status}
                </Text>
                <Text style={styles.projectTitle} numberOfLines={2}>{p.project_name}</Text>
                <Text style={styles.projectRoad} numberOfLines={1}>{p.affected_road}</Text>
              </TouchableOpacity>)}
            </ScrollView>}
          <View style={styles.reportHeader}>
            <View>
              <Text style={styles.subheading}>Road damage reports</Text>
              <Text style={styles.meta}>{damages.length} unresolved reports</Text>
            </View>
            <TouchableOpacity style={styles.reportButton} onPress={() => setShowReport(true)}>
              <Text style={styles.reportButtonText}>+ Report damage</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.panelHeader, { marginTop: 12 }]}>
            <Text style={styles.subheading}>Official civic updates</Text>
            <Text style={styles.sourceTag}>VMC</Text>
          </View>
          {updates.length === 0 ? <Text style={styles.empty}>No official updates available.</Text> :
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {updates.map(u => <TouchableOpacity key={u.id} style={styles.updateCard}
                onPress={() => Linking.openURL(u.source_url)}>
                <Text style={styles.category}>{(u.category || '').replace(/_/g, ' ')}</Text>
                <Text style={styles.projectTitle} numberOfLines={2}>{u.title}</Text>
                <Text style={styles.projectRoad} numberOfLines={2}>{u.excerpt || u.source_name}</Text>
                <Text style={styles.action}>Official source ↗</Text>
              </TouchableOpacity>)}
            </ScrollView>}
        </>}
      </View>
      <View style={styles.footer}>
        <Text style={styles.footerText}>{locationStatus} · Search and routes by OpenStreetMap services</Text>
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return <SafeAreaProvider><AppContent /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  header: { paddingHorizontal: 17, paddingTop: 8, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 39, height: 39, borderRadius: 13, backgroundColor: '#2459D3', alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#fff', fontSize: 23, fontWeight: '900' },
  brand: { color: '#17243B', fontSize: 15, fontWeight: '900', letterSpacing: 1 },
  subtitle: { color: '#8792A5', fontSize: 10, marginTop: 3 },
  gpsButton: { backgroundColor: '#EEF4FF', borderRadius: 20, paddingHorizontal: 13, paddingVertical: 10, minWidth: 104, alignItems: 'center' },
  gpsText: { color: '#2459D3', fontWeight: '800', fontSize: 11 },
  searchWrap: { paddingHorizontal: 14, zIndex: 10 },
  pinActions: { flexDirection: 'row', gap: 8, marginTop: 7 },
  pinAction: { flex: 1, borderWidth: 1, borderColor: '#D9E1EE', borderRadius: 9, paddingVertical: 7, alignItems: 'center' },
  pinActionText: { color: '#2459D3', fontSize: 10, fontWeight: '800' },
  routeSummary: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: '#F5F7FB', borderRadius: 11, paddingVertical: 10, marginTop: 9 },
  routeSummaryItem: { alignItems: 'center', flex: 1 },
  routeSummaryNumber: { color: '#17243B', fontSize: 18, fontWeight: '900' },
  routeSummaryLabel: { color: '#7D899B', fontSize: 9, marginTop: 3 },
  searchBox: { minHeight: 49, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 13, borderRadius: 14, backgroundColor: '#F5F7FB', borderWidth: 1, borderColor: '#E7ECF4' },
  searchIcon: { color: '#2459D3', fontSize: 24 },
  searchInput: { flex: 1, color: '#17243B', fontSize: 13, paddingVertical: 11 },
  clear: { color: '#7C8798', fontSize: 16, padding: 5 },
  results: { position: 'absolute', top: 54, left: 14, right: 14, maxHeight: 300, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E7ECF4', borderRadius: 13, elevation: 10, overflow: 'hidden' },
  result: { minHeight: 59, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 13, borderBottomWidth: 1, borderBottomColor: '#F0F2F6' },
  resultIcon: { width: 34, height: 34, borderRadius: 11, backgroundColor: '#EEF4FF', alignItems: 'center', justifyContent: 'center' },
  resultIconText: { color: '#2459D3', fontSize: 18 },
  resultCopy: { flex: 1 },
  resultName: { color: '#25334A', fontSize: 12, fontWeight: '800' },
  resultDetail: { color: '#8A95A7', fontSize: 10, marginTop: 3 },
  filters: { flexDirection: 'row', gap: 6, paddingHorizontal: 14, paddingVertical: 10 },
  chip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 18, backgroundColor: '#F1F4F8' },
  chipActive: { backgroundColor: '#2459D3' },
  chipText: { color: '#64748B', fontSize: 9, fontWeight: '800' },
  chipTextActive: { color: '#fff' },
  mapArea: { flex: 1, minHeight: 190, backgroundColor: '#E8EEF5', overflow: 'hidden' },
  mapTag: { position: 'absolute', top: 12, left: 12, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#fff', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 8, elevation: 2 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#20B47A' },
  mapTagText: { color: '#4A5870', fontSize: 9, fontWeight: '900', letterSpacing: .8 },
  mapLocate: { position: 'absolute', right: 13, bottom: 15, width: 42, height: 42, borderRadius: 14, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', elevation: 3 },
  mapLocateText: { color: '#2459D3', fontSize: 23 },
  panel: { paddingHorizontal: 15, paddingTop: 14, paddingBottom: 8, maxHeight: 360, minHeight: 125, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E9EDF3' },
  panelHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  eyebrow: { color: '#2459D3', fontSize: 9, fontWeight: '900', letterSpacing: 1.2, marginBottom: 4 },
  panelTitle: { color: '#17243B', fontSize: 16, fontWeight: '900', flexShrink: 1 },
  action: { color: '#2459D3', fontSize: 11, fontWeight: '800', marginTop: 7 },
  body: { color: '#637087', fontSize: 11, marginTop: 7, lineHeight: 17 },
  summary: { flexDirection: 'row', gap: 28, paddingVertical: 12 },
  distance: { color: '#17243B', fontSize: 18, fontWeight: '900' },
  meta: { color: '#8A95A7', fontSize: 9, marginTop: 3 },
  routeChoice: { minWidth: 142, padding: 10, marginRight: 8, borderWidth: 1, borderColor: '#E3E9F2', borderRadius: 11 },
  routeActive: { borderColor: '#2459D3', backgroundColor: '#EEF4FF' },
  routeTitle: { color: '#344258', fontSize: 10, fontWeight: '900' },
  routeTitleActive: { color: '#2459D3' },
  routeMeta: { color: '#7D899B', fontSize: 9, marginTop: 4 },
  disclaimer: { color: '#9AA4B3', fontSize: 9, marginTop: 7 },
  impactItem: { paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: '#EEF1F5' },
  empty: { color: '#8792A5', fontSize: 11, marginVertical: 10 },
  projectCard: { width: 185, padding: 11, marginRight: 9, marginTop: 11, borderRadius: 12, borderWidth: 1, borderColor: '#E8EDF4' },
  projectTitle: { color: '#26354B', fontSize: 11, fontWeight: '800', marginTop: 7, lineHeight: 15 },
  projectRoad: { color: '#8994A6', fontSize: 9, marginTop: 5, lineHeight: 13 },
  subheading: { color: '#25334A', fontSize: 13, fontWeight: '900' },
  sourceTag: { color: '#2459D3', fontSize: 9, fontWeight: '900', backgroundColor: '#EEF4FF', overflow: 'hidden', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8 },
  updateCard: { width: 205, padding: 11, marginRight: 9, marginTop: 9, borderRadius: 12, borderWidth: 1, borderColor: '#E8EDF4' },
  category: { color: '#2459D3', fontSize: 8, fontWeight: '900', letterSpacing: .5 },
  footer: { paddingHorizontal: 14, paddingVertical: 6, backgroundColor: '#fff' },
  footerText: { color: '#9AA4B3', fontSize: 8, textAlign: 'center' },
  reportHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  reportButton: { backgroundColor: '#FFF0EF', paddingHorizontal: 12, paddingVertical: 9, borderRadius: 10 },
  reportButtonText: { color: '#D93632', fontSize: 10, fontWeight: '900' },
  reportInput: { borderWidth: 1, borderColor: '#E3E9F2', borderRadius: 10, paddingHorizontal: 11, paddingVertical: 9, color: '#17243B', fontSize: 11, marginTop: 9 },
  reportRemarks: { minHeight: 55, textAlignVertical: 'top' },
  reportRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  reportChip: { paddingHorizontal: 9, paddingVertical: 7, borderRadius: 8, backgroundColor: '#F1F4F8' },
  reportChipActive: { backgroundColor: '#2459D3' },
  reportChipText: { color: '#64748B', fontSize: 8, fontWeight: '800' },
  reportChipTextActive: { color: '#fff' },
  primaryButton: { backgroundColor: '#2459D3', borderRadius: 10, paddingHorizontal: 15, paddingVertical: 11, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  primaryButtonText: { color: '#fff', fontSize: 11, fontWeight: '900' },
  secondaryButton: { borderWidth: 1, borderColor: '#D9E1EE', borderRadius: 10, paddingHorizontal: 13, paddingVertical: 11, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  secondaryButtonText: { color: '#2459D3', fontSize: 10, fontWeight: '900' },
  navActions: { flexDirection: 'row', gap: 8 },
  navInstruction: { color: '#17243B', backgroundColor: '#EEF4FF', borderRadius: 10, padding: 11, fontSize: 12, fontWeight: '800', marginTop: 10 },
  stopButton: { backgroundColor: '#FFF0EF', borderRadius: 10, padding: 11, alignItems: 'center', marginTop: 9 },
  stopButtonText: { color: '#D93632', fontWeight: '900', fontSize: 11 },
});
