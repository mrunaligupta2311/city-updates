import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Keyboard, Linking, Platform, ScrollView,
  StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import MapView, { Marker, Polyline, Region } from 'react-native-maps';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';
import * as SecureStore from 'expo-secure-store';

const API = (process.env.EXPO_PUBLIC_API_URL || 'http://10.0.2.2:8000').replace(/\/$/, '');
const PHOTON = 'https://photon.komoot.io/api/';
const OSRM = 'https://router.project-osrm.org/route/v1/driving/';
const HOME: Region = {
  latitude: 22.3072, longitude: 73.1812,
  latitudeDelta: 0.075, longitudeDelta: 0.075,
};

type Point = { latitude: number; longitude: number };
type Place = Point & { name: string };
type CivicUpdate = {
  id: string;
  title: string;
  source_url: string;
  source_name: string;
  category: string;
  excerpt?: string;
  published_at?: string | null;
};

type Project = {
  id: string; project_name: string; affected_road: string;
  description?: string; status: string; traffic_impact?: string;
  start_date?: string; planned_end_date?: string;
  latitude: number; longitude: number;
  source_url?: string; is_verified?: boolean;
};

async function request(path: string, options: RequestInit = {}, token?: string) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.detail || body.message || `Request failed (${response.status})`);
  return body;
}

function coordinates(item: any): Point | null {
  const lat = Number(item.latitude ?? item.center_latitude ?? item.lat);
  const lng = Number(item.longitude ?? item.center_longitude ?? item.lng);
  if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
    return { latitude: lat, longitude: lng };
  }
  const geo = item.center_point?.coordinates || item.geometry?.coordinates;
  if (Array.isArray(geo) && typeof geo[0] === 'number') {
    return { latitude: Number(geo[1]), longitude: Number(geo[0]) };
  }
  return null;
}

function AppContent() {
  const map = useRef<MapView>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [token, setToken] = useState('');
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [user, setUser] = useState<any>(null);

  const [region, setRegion] = useState(HOME);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(false);
  const [civicUpdates, setCivicUpdates] = useState<CivicUpdate[]>([]);
  const [loadingCivicUpdates, setLoadingCivicUpdates] = useState(false);
  const [projectError, setProjectError] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [selected, setSelected] = useState<Project | null>(null);

  const [location, setLocation] = useState<Place | null>(null);
  const [search, setSearch] = useState('');
  const [places, setPlaces] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [destination, setDestination] = useState<Place | null>(null);
  const [route, setRoute] = useState<Point[]>([]);
  const [routeInfo, setRouteInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const [tab, setTab] = useState<'MAP' | 'REPORT' | 'ACCOUNT'>('MAP');
  const [road, setRoad] = useState('');
  const [damageType, setDamageType] = useState('POTHOLE');
  const [severity, setSeverity] = useState('MEDIUM');
  const [remarks, setRemarks] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [reportBusy, setReportBusy] = useState(false);

  const loadProjects = useCallback(async () => {
    setLoadingProjects(true);
    setProjectError('');
    try {
      const data = await request('/api/projects?city=Vadodara&limit=100');
      const rows = Array.isArray(data) ? data : data.projects || data.items || data.data || [];
      const mapped = rows.map((item: any) => {
        const point = coordinates(item);
        if (!point) return null;
        return {
          ...item,
          id: String(item.id),
          project_name: item.project_name || item.title || 'Infrastructure project',
          affected_road: item.affected_road || item.road_name || item.location_name || 'Location unavailable',
          status: String(item.status || 'UPCOMING').toUpperCase(),
          ...point,
        } as Project;
      }).filter(Boolean) as Project[];
      setProjects(mapped);
    } catch (error: any) {
      setProjectError(error.message || 'Unable to load projects.');
      setProjects([]);
    } finally {
      setLoadingProjects(false);
    }
  }, []);

  const loadCivicUpdates = useCallback(async () => {
    setLoadingCivicUpdates(true);
    try {
      const data = await request('/api/civic-updates?limit=30');
      setCivicUpdates(Array.isArray(data.updates) ? data.updates : []);
    } catch {
      setCivicUpdates([]);
    } finally {
      setLoadingCivicUpdates(false);
    }
  }, []);

  const loadUser = useCallback(async (accessToken: string) => {
    const data = await request('/api/auth/me', {}, accessToken);
    setUser(data.user || data);
  }, []);

  useEffect(() => {
    (async () => {
      if (Platform.OS === 'web') return;
      try {
        const saved = await SecureStore.getItemAsync('city_updates_token');
        if (saved) {
          setToken(saved);
          await loadUser(saved);
        }
      } catch {
        await SecureStore.deleteItemAsync('city_updates_token');
        setToken('');
      }
    })();
  }, [loadUser]);

  useEffect(() => {
    if (token) { loadProjects(); loadCivicUpdates(); }
  }, [token, loadProjects, loadCivicUpdates]);

  async function authenticate() {
    if (!email.trim() || !password.trim() || (authMode === 'register' && !name.trim())) {
      Alert.alert('Required fields', 'Please complete all required fields.');
      return;
    }
    setAuthLoading(true);
    try {
      const data = await request(
        authMode === 'login' ? '/api/auth/login' : '/api/auth/register',
        {
          method: 'POST',
          body: JSON.stringify(
            authMode === 'login'
              ? { email: email.trim(), password }
              : { name: name.trim(), email: email.trim(), password }
          ),
        }
      );
      if (authMode === 'register') {
        Alert.alert('Account created', data.message || 'Registration successful. Please login.');
        setAuthMode('login');
        setPassword('');
        return;
      }
      const access = data.access_token || data.accessToken || data.token;
      if (!access) throw new Error(data.message || 'The API did not return an access token.');
      if (Platform.OS !== 'web') await SecureStore.setItemAsync('city_updates_token', access);
      setToken(access);
      await loadUser(access);
      setPassword('');
    } catch (error: any) {
      Alert.alert('Authentication failed', error.message);
    } finally {
      setAuthLoading(false);
    }
  }

  async function logout() {
    try {
      await request('/api/auth/logout', { method: 'POST' }, token);
    } catch {}
    if (Platform.OS !== 'web') await SecureStore.deleteItemAsync('city_updates_token');
    setToken('');
    setUser(null);
    setProjects([]);
    setTab('MAP');
  }

  async function locate() {
    setBusy(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) throw new Error('Location permission was denied.');
      const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const point = { latitude: current.coords.latitude, longitude: current.coords.longitude };
      setLocation({ ...point, name: 'My location' });
      map.current?.animateToRegion({ ...point, latitudeDelta: 0.02, longitudeDelta: 0.02 }, 700);
    } catch (error: any) {
      Alert.alert('Location', error.message);
    } finally {
      setBusy(false);
    }
  }

  async function searchPlaces(value: string) {
    setSearching(true);
    try {
      const response = await fetch(`${PHOTON}?q=${encodeURIComponent(value + ', Vadodara, India')}&lat=22.3072&lon=73.1812&limit=7`);
      if (!response.ok) throw new Error('Place search unavailable');
      const data = await response.json();
      setPlaces((data.features || []).map((feature: any) => ({
        name: [feature.properties?.name, feature.properties?.street, feature.properties?.city].filter(Boolean).join(', ') || 'Place',
        longitude: Number(feature.geometry.coordinates[0]),
        latitude: Number(feature.geometry.coordinates[1]),
      })).filter((p: Place) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude)));
    } catch (error: any) {
      Alert.alert('Search', error.message);
    } finally {
      setSearching(false);
    }
  }

  function onSearch(value: string) {
    setSearch(value);
    setPlaces([]);
    if (timer.current) clearTimeout(timer.current);
    if (value.trim().length >= 3) {
      timer.current = setTimeout(() => searchPlaces(value.trim()), 550);
    }
  }

  async function buildRoute(place: Place) {
    Keyboard.dismiss();
    setBusy(true);
    const origin = location || { latitude: HOME.latitude, longitude: HOME.longitude };
    try {
      const url = `${OSRM}${origin.longitude},${origin.latitude};${place.longitude},${place.latitude}?overview=full&geometries=geojson`;
      const response = await fetch(url);
      const data = await response.json();
      if (!response.ok || !data.routes?.length) throw new Error('No route could be found.');
      const selectedRoute = data.routes[0];
      setRoute(selectedRoute.geometry.coordinates.map(([lng, lat]: number[]) => ({ latitude: lat, longitude: lng })));
      setDestination(place);
      setSelected(null);
      setRouteInfo(`${(selectedRoute.distance / 1000).toFixed(1)} km · ${Math.round(selectedRoute.duration / 60)} min estimated`);
      setPlaces([]);
      setSearch(place.name);
      map.current?.fitToCoordinates(
        [origin, place],
        { edgePadding: { top: 100, right: 60, bottom: 260, left: 60 }, animated: true }
      );
    } catch (error: any) {
      Alert.alert('Route unavailable', error.message);
    } finally {
      setBusy(false);
    }
  }

  async function submitReport() {
    if (!road.trim() || !remarks.trim() || !location) {
      Alert.alert('Missing information', 'Road name, description and current GPS location are required.');
      return;
    }
    setReportBusy(true);
    try {
      await request('/api/road-damage', {
        method: 'POST',
        body: JSON.stringify({
          road_name: road.trim(),
          damage_type: damageType,
          severity,
          remarks: remarks.trim(),
          photo_url: photoUrl.trim() || null,
          latitude: location.latitude,
          longitude: location.longitude,
        }),
      }, token);
      Alert.alert('Report submitted', 'Your road issue has been sent to City Updates.');
      setRoad('');
      setRemarks('');
      setPhotoUrl('');
      setTab('MAP');
    } catch (error: any) {
      Alert.alert('Submission failed', error.message);
    } finally {
      setReportBusy(false);
    }
  }

  const statusColor = (status: string) =>
    status === 'ONGOING' ? '#E65C4F' : status === 'COMPLETED' ? '#15966B' : '#D99022';

  const visibleProjects = projects.filter(p => filter === 'ALL' || p.status === filter);

  if (!token) {
    return (
      <SafeAreaView style={styles.safe}>
        <StatusBar barStyle="dark-content" />
        <View style={styles.authPage}>
          <View style={styles.logo}><Text style={styles.logoText}>C</Text></View>
          <Text style={styles.brand}>CITY UPDATES</Text>
          <Text style={styles.muted}>Know what's coming to your roads.</Text>
          <View style={styles.authCard}>
            <Text style={styles.heading}>{authMode === 'login' ? 'Welcome back' : 'Create your account'}</Text>
            {authMode === 'register' && <TextInput style={styles.input} placeholder="Full name" value={name} onChangeText={setName} />}
            <TextInput style={styles.input} placeholder="Email address" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
            <TextInput style={styles.input} placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} />
            <TouchableOpacity style={styles.primary} onPress={authenticate} disabled={authLoading}>
              {authLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>{authMode === 'login' ? 'Sign in' : 'Create account'}</Text>}
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
              <Text style={styles.link}>{authMode === 'login' ? 'New citizen? Create an account' : 'Already registered? Sign in'}</Text>
            </TouchableOpacity>
          </View>
          <Text style={styles.small}>Citizen access · Vadodara</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.logoSmall}><Text style={styles.logoText}>C</Text></View>
          <View><Text style={styles.brand}>CITY UPDATES</Text><Text style={styles.muted}>Vadodara civic updates</Text></View>
        </View>
        <TouchableOpacity style={styles.gps} onPress={locate} disabled={busy}>
          {busy ? <ActivityIndicator color="#2459D3" /> : <Text style={styles.gpsText}>◎ GPS</Text>}
        </TouchableOpacity>
      </View>

      <View style={styles.tabs}>
        {(['MAP', 'REPORT', 'ACCOUNT'] as const).map(item => (
          <TouchableOpacity key={item} onPress={() => setTab(item)} style={[styles.tab, tab === item && styles.tabActive]}>
            <Text style={[styles.tabText, tab === item && styles.tabTextActive]}>{item === 'MAP' ? 'Map' : item === 'REPORT' ? 'Report issue' : 'Account'}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'MAP' && (
        <>
          <View style={styles.searchWrap}>
            <TextInput style={styles.search} placeholder="Search roads, areas or places..." value={search} onChangeText={onSearch} />
            {searching && <ActivityIndicator />}
            {places.length > 0 && <View style={styles.results}>
              {places.map((p, i) => <TouchableOpacity key={i} style={styles.result} onPress={() => buildRoute(p)}>
                <Text style={styles.bodyText}>⌖  {p.name}</Text>
              </TouchableOpacity>)}
            </View>}
          </View>
          <View style={styles.filters}>
            {['ALL', 'ONGOING', 'UPCOMING', 'COMPLETED'].map(f => (
              <TouchableOpacity key={f} onPress={() => setFilter(f)} style={[styles.chip, filter === f && styles.chipActive]}>
                <Text style={[styles.chipText, filter === f && styles.chipTextActive]}>{f === 'ALL' ? 'All' : f[0] + f.slice(1).toLowerCase()}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.mapArea}>
            {Platform.OS !== 'web' ? <MapView ref={map} style={StyleSheet.absoluteFill} initialRegion={HOME} onRegionChangeComplete={setRegion} showsUserLocation={!!location} showsCompass>
              {visibleProjects.map(p => <Marker key={p.id} coordinate={{ latitude: p.latitude, longitude: p.longitude }} pinColor={statusColor(p.status)} title={p.project_name} description={p.affected_road} onPress={() => { setSelected(p); setRoute([]); setDestination(null); }} />)}
              {destination && <Marker coordinate={destination} title={destination.name} pinColor="#2459D3" />}
              {route.length > 0 && <Polyline coordinates={route} strokeColor="#2459D3" strokeWidth={5} />}
            </MapView> : <View style={styles.webMap}><Text style={styles.heading}>Open City Updates on your phone</Text><Text style={styles.muted}>Interactive maps are available in the Android and iOS app.</Text></View>}
            <View style={styles.mapLabel}><Text style={styles.mapLabelText}>VADODARA</Text></View>
          </View>
          <View style={styles.panel}>
            {selected ? <>
              <View style={styles.rowBetween}><Text style={styles.heading}>{selected.project_name}</Text><TouchableOpacity onPress={() => setSelected(null)}><Text style={styles.link}>Close</Text></TouchableOpacity></View>
              <Text style={styles.bodyText}>{selected.affected_road}</Text>
              <Text style={{ color: statusColor(selected.status), fontWeight: '800', marginTop: 7 }}>{selected.status}</Text>
              <Text style={styles.bodyText}>{selected.description || 'No additional description provided.'}</Text>
              <Text style={styles.small}>Source: {selected.source_url || 'Not provided'} · {selected.is_verified ? 'Verified' : 'Not verified'}</Text>
            </> : destination ? <>
              <View style={styles.rowBetween}><Text style={styles.heading}>{destination.name}</Text><TouchableOpacity onPress={() => { setRoute([]); setDestination(null); setSearch(''); }}><Text style={styles.link}>Clear</Text></TouchableOpacity></View>
              <Text style={styles.bodyText}>{routeInfo}</Text>
              <Text style={styles.small}>Estimated route only; not live traffic information.</Text>
            </> : <>
              <View style={styles.rowBetween}><Text style={styles.heading}>Roadwork around you</Text><Text style={styles.link}>{visibleProjects.length} projects</Text></View>
              {loadingProjects ? <ActivityIndicator style={{ margin: 18 }} /> :
                projectError ? <Text style={styles.error}>{projectError}</Text> :
                visibleProjects.length === 0 ? <Text style={styles.muted}>No verified projects with map coordinates are currently available.</Text> :
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {visibleProjects.map(p => <TouchableOpacity key={p.id} style={styles.projectCard} onPress={() => { setSelected(p); map.current?.animateToRegion({ latitude: p.latitude, longitude: p.longitude, latitudeDelta: .015, longitudeDelta: .015 }); }}>
                    <Text style={{ color: statusColor(p.status), fontWeight: '800', fontSize: 11 }}>{p.status}</Text>
                    <Text style={styles.cardTitle} numberOfLines={2}>{p.project_name}</Text>
                    <Text style={styles.small}>{p.affected_road}</Text>
                  </TouchableOpacity>)}
                </ScrollView>}

              <View style={[styles.rowBetween, { marginTop: 15 }]}>
                <Text style={styles.heading}>Official Civic Updates</Text>
                <Text style={styles.small}>VMC</Text>
              </View>
              {loadingCivicUpdates ? <ActivityIndicator style={{ margin: 12 }} /> :
                civicUpdates.length === 0 ?
                  <Text style={styles.muted}>No matching official updates available.</Text> :
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {civicUpdates.map(item => (
                      <TouchableOpacity
                        key={item.id}
                        style={styles.civicCard}
                        onPress={() => Linking.openURL(item.source_url).catch(() =>
                          Alert.alert('Unable to open source document')
                        )}
                      >
                        <Text style={styles.civicCategory}>
                          {item.category.replace(/_/g, ' ')}
                        </Text>
                        <Text style={styles.cardTitle} numberOfLines={3}>
                          {item.title}
                        </Text>
                        {!!item.excerpt && (
                          <Text style={styles.small} numberOfLines={3}>
                            {item.excerpt}
                          </Text>
                        )}
                        <Text style={styles.link}>View official source ↗</Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>}
            </>}
          </View>
        </>
      )}

      {tab === 'REPORT' && (
        <ScrollView contentContainerStyle={styles.formPage}>
          <Text style={styles.heading}>Report a road issue</Text>
          <Text style={styles.muted}>Share a pothole or damaged road location with the civic team.</Text>
          <TextInput style={styles.input} placeholder="Road / area name" value={road} onChangeText={setRoad} />
          <Text style={styles.label}>Issue type</Text>
          <View style={styles.optionRow}>{['POTHOLE', 'CRACK', 'WATERLOGGING', 'OTHER'].map(v => <TouchableOpacity key={v} onPress={() => setDamageType(v)} style={[styles.chip, damageType === v && styles.chipActive]}><Text style={[styles.chipText, damageType === v && styles.chipTextActive]}>{v}</Text></TouchableOpacity>)}</View>
          <Text style={styles.label}>Severity</Text>
          <View style={styles.optionRow}>{['LOW', 'MEDIUM', 'HIGH'].map(v => <TouchableOpacity key={v} onPress={() => setSeverity(v)} style={[styles.chip, severity === v && styles.chipActive]}><Text style={[styles.chipText, severity === v && styles.chipTextActive]}>{v}</Text></TouchableOpacity>)}</View>
          <TextInput style={[styles.input, styles.multiline]} placeholder="Describe the issue..." multiline value={remarks} onChangeText={setRemarks} />
          <TextInput style={styles.input} placeholder="Photo URL (required)" autoCapitalize="none" value={photoUrl} onChangeText={setPhotoUrl} />
          <TouchableOpacity style={styles.secondary} onPress={locate}><Text style={styles.gpsText}>{location ? 'GPS location captured ✓' : 'Capture current GPS location'}</Text></TouchableOpacity>
          <TouchableOpacity style={styles.primary} onPress={submitReport} disabled={reportBusy}>
            {reportBusy ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Submit report</Text>}
          </TouchableOpacity>
        </ScrollView>
      )}

      {tab === 'ACCOUNT' && (
        <View style={styles.accountPage}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{(user?.name || user?.email || 'C')[0].toUpperCase()}</Text></View>
          <Text style={styles.heading}>{user?.name || 'Citizen account'}</Text>
          <Text style={styles.muted}>{user?.email || email}</Text>
          <Text style={styles.small}>Citizen account · Vadodara</Text>
          <TouchableOpacity style={styles.secondary} onPress={() => { loadProjects(); loadCivicUpdates(); }}><Text style={styles.gpsText}>Refresh all updates</Text></TouchableOpacity>
          <TouchableOpacity style={styles.danger} onPress={logout}><Text style={styles.dangerText}>Sign out</Text></TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return <SafeAreaProvider><AppContent /></SafeAreaProvider>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#fff' },
  authPage: { flex: 1, justifyContent: 'center', padding: 24, alignItems: 'center' },
  logo: { width: 58, height: 58, borderRadius: 18, backgroundColor: '#2459D3', alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  logoSmall: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#2459D3', alignItems: 'center', justifyContent: 'center' },
  logoText: { color: '#fff', fontSize: 24, fontWeight: '900' },
  brand: { color: '#17243B', fontSize: 16, fontWeight: '900', letterSpacing: 1 },
  muted: { color: '#7B8798', fontSize: 12, marginTop: 5 },
  authCard: { width: '100%', maxWidth: 420, marginTop: 30, padding: 20, borderWidth: 1, borderColor: '#E8EDF4', borderRadius: 18 },
  heading: { color: '#17243B', fontSize: 18, fontWeight: '900', marginBottom: 8 },
  input: { width: '100%', borderWidth: 1, borderColor: '#E1E7EF', backgroundColor: '#FAFBFD', borderRadius: 11, paddingHorizontal: 13, paddingVertical: 13, color: '#17243B', marginTop: 12, fontSize: 13 },
  primary: { backgroundColor: '#2459D3', borderRadius: 11, padding: 15, alignItems: 'center', marginTop: 15 },
  primaryText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  link: { color: '#2459D3', fontWeight: '800', fontSize: 12, marginTop: 14 },
  small: { color: '#98A2B3', fontSize: 10, marginTop: 8 },
  header: { paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  gps: { backgroundColor: '#EAF1FF', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10 },
  gpsText: { color: '#2459D3', fontWeight: '800', fontSize: 12 },
  tabs: { flexDirection: 'row', paddingHorizontal: 14, gap: 8, paddingBottom: 9 },
  tab: { flex: 1, alignItems: 'center', padding: 10, borderRadius: 9, backgroundColor: '#F1F4F8' },
  tabActive: { backgroundColor: '#2459D3' },
  tabText: { color: '#64748B', fontSize: 11, fontWeight: '700' },
  tabTextActive: { color: '#fff' },
  searchWrap: { paddingHorizontal: 14, zIndex: 5 },
  search: { borderWidth: 1, borderColor: '#E5EAF1', borderRadius: 11, padding: 12, color: '#17243B', backgroundColor: '#F8FAFC' },
  results: { position: 'absolute', top: 50, left: 14, right: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: '#E5EAF1', borderRadius: 10, elevation: 8 },
  result: { padding: 12, borderBottomWidth: 1, borderColor: '#F0F2F5' },
  bodyText: { color: '#475467', fontSize: 12, marginTop: 7 },
  filters: { flexDirection: 'row', gap: 6, padding: 12 },
  chip: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 18, backgroundColor: '#F1F4F8' },
  chipActive: { backgroundColor: '#2459D3' },
  chipText: { fontSize: 9, color: '#64748B', fontWeight: '800' },
  chipTextActive: { color: '#fff' },
  mapArea: { flex: 1, minHeight: 180, backgroundColor: '#E8EEF5', overflow: 'hidden' },
  webMap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  mapLabel: { position: 'absolute', top: 12, left: 12, backgroundColor: '#fff', padding: 9, borderRadius: 8 },
  mapLabelText: { color: '#344054', fontSize: 10, fontWeight: '900' },
  panel: { minHeight: 150, maxHeight: 310, padding: 14, borderTopWidth: 1, borderColor: '#E9EDF3', backgroundColor: '#fff' },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  civicCard: { width: 220, borderWidth: 1, borderColor: '#E8EDF4', borderRadius: 11, padding: 11, marginRight: 9, marginTop: 10 },
  civicCategory: { color: '#2459D3', fontSize: 9, fontWeight: '900' },
  projectCard: { width: 180, borderWidth: 1, borderColor: '#E8EDF4', borderRadius: 11, padding: 11, marginRight: 9, marginTop: 10 },
  cardTitle: { color: '#26354B', fontSize: 12, fontWeight: '800', marginTop: 8 },
  error: { color: '#B42318', fontSize: 12, marginTop: 10 },
  formPage: { padding: 18, paddingBottom: 40 },
  label: { color: '#475467', fontWeight: '800', fontSize: 12, marginTop: 17 },
  optionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 8 },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
  secondary: { borderWidth: 1, borderColor: '#D7E2F5', backgroundColor: '#F4F7FF', borderRadius: 11, padding: 14, alignItems: 'center', marginTop: 14 },
  accountPage: { flex: 1, alignItems: 'center', padding: 24, paddingTop: 55 },
  avatar: { width: 68, height: 68, borderRadius: 34, backgroundColor: '#EAF1FF', alignItems: 'center', justifyContent: 'center', marginBottom: 15 },
  avatarText: { color: '#2459D3', fontWeight: '900', fontSize: 28 },
  danger: { backgroundColor: '#FFF1F0', borderRadius: 11, padding: 14, width: '100%', alignItems: 'center', marginTop: 12 },
  dangerText: { color: '#B42318', fontWeight: '800' },
});
