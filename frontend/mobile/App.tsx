import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import MapView, { Marker, Polyline, Region } from 'react-native-maps';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as Location from 'expo-location';

const VADODARA: Region = {
  latitude: 22.3072,
  longitude: 73.1812,
  latitudeDelta: 0.075,
  longitudeDelta: 0.075,
};

const PHOTON = 'https://photon.komoot.io/api/';
const OSRM = 'https://router.project-osrm.org/route/v1/driving/';

type Point = {
  latitude: number;
  longitude: number;
};

type Place = Point & {
  name: string;
};

type Project = {
  id: string;
  title: string;
  road: string;
  status: 'Ongoing' | 'Upcoming' | 'Completed';
  description: string;
  impact: string;
  start: string;
  end: string;
  latitude: number;
  longitude: number;
};

const DEMO_PROJECTS: Project[] = [
  {
    id: 'CU-001',
    title: 'Road resurfacing work',
    road: 'Alkapuri Main Road',
    status: 'Ongoing',
    description: 'Road resurfacing and pavement improvement.',
    impact: 'Possible traffic delays',
    start: '2026-11-20',
    end: '2026-12-10',
    latitude: 22.3105,
    longitude: 73.1752,
  },
  {
    id: 'CU-002',
    title: 'Drainage improvement',
    road: 'Fatehgunj Road',
    status: 'Upcoming',
    description: 'Drainage line improvement work.',
    impact: 'Temporary lane restrictions',
    start: '2026-12-05',
    end: '2026-12-25',
    latitude: 22.322,
    longitude: 73.181,
  },
  {
    id: 'CU-003',
    title: 'Road maintenance',
    road: 'Gotri Road',
    status: 'Ongoing',
    description: 'Road maintenance and repair work.',
    impact: 'Slow-moving traffic',
    start: '2026-11-18',
    end: '2026-12-08',
    latitude: 22.315,
    longitude: 73.148,
  },
  {
    id: 'CU-004',
    title: 'Footpath development',
    road: 'Race Course Road',
    status: 'Completed',
    description: 'Footpath development and pedestrian improvements.',
    impact: 'Work completed',
    start: '2026-10-10',
    end: '2026-11-15',
    latitude: 22.310,
    longitude: 73.168,
  },
  {
    id: 'CU-005',
    title: 'Road widening work',
    road: 'Waghodia Road',
    status: 'Upcoming',
    description: 'Road widening and junction improvement.',
    impact: 'Traffic diversion may be required',
    start: '2026-12-12',
    end: '2027-01-20',
    latitude: 22.295,
    longitude: 73.220,
  },
];

function AppContent() {
  const mapRef = useRef<MapView>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [region, setRegion] = useState(VADODARA);
  const [location, setLocation] = useState<Place | null>(null);
  const [projects] = useState<Project[]>(DEMO_PROJECTS);
  const [search, setSearch] = useState('');
  const [results, setResults] = useState<Place[]>([]);
  const [destination, setDestination] = useState<Place | null>(null);
  const [route, setRoute] = useState<Point[]>([]);
  const [routeInfo, setRouteInfo] = useState('');
  const [selected, setSelected] = useState<Project | null>(null);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [searching, setSearching] = useState(false);
  const [activeFilter, setActiveFilter] = useState('All');
  const [gpsMessage, setGpsMessage] = useState('');

  useEffect(() => {
    return () => {
      if (searchTimer.current) clearTimeout(searchTimer.current);
    };
  }, []);

  const filteredProjects = projects.filter((project) => {
    if (activeFilter === 'All') return true;
    return project.status === activeFilter;
  });

  function moveMap(point: Point, latitudeDelta = 0.025, longitudeDelta = 0.025) {
    const nextRegion = {
      ...point,
      latitudeDelta,
      longitudeDelta,
    };

    setRegion(nextRegion);
    mapRef.current?.animateToRegion(nextRegion, 700);
  }

  async function requestLocation() {
    setLoadingLocation(true);
    setGpsMessage('');

    try {
      const permission = await Location.requestForegroundPermissionsAsync();

      if (!permission.granted) {
        setGpsMessage('Location permission denied. Showing Vadodara.');
        return;
      }

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const point = {
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
      };

      setLocation({
        name: 'My location',
        ...point,
      });

      moveMap(point);
    } catch {
      setGpsMessage('Unable to fetch current location. Please try again.');
    } finally {
      setLoadingLocation(false);
    }
  }

  function handleSearch(value: string) {
    setSearch(value);
    setResults([]);

    if (searchTimer.current) clearTimeout(searchTimer.current);

    if (value.trim().length < 3) {
      setSearching(false);
      return;
    }

    searchTimer.current = setTimeout(() => {
      searchPlaces(value.trim());
    }, 650);
  }

  async function searchPlaces(query: string) {
    setSearching(true);

    try {
      const url =
        `${PHOTON}?q=${encodeURIComponent(query + ', Vadodara, India')}` +
        '&lat=22.3072&lon=73.1812&limit=6';

      const response = await fetch(url);

      if (!response.ok) throw new Error('Search failed');

      const data = await response.json();

      const places: Place[] = (data.features || [])
        .map((item: any) => ({
          name: [
            item.properties?.name,
            item.properties?.street,
            item.properties?.city,
          ].filter(Boolean).join(', ') || 'Unnamed place',
          longitude: Number(item.geometry?.coordinates?.[0]),
          latitude: Number(item.geometry?.coordinates?.[1]),
        }))
        .filter(
          (item: Place) =>
            Number.isFinite(item.latitude) &&
            Number.isFinite(item.longitude),
        );

      setResults(places);
    } catch {
      setGpsMessage('Place search is temporarily unavailable.');
    } finally {
      setSearching(false);
    }
  }

  async function buildRoute(place: Place) {
    Keyboard.dismiss();
    setLoadingRoute(true);
    setResults([]);
    setSelected(null);
    setDestination(place);

    const origin = location || {
      name: 'Vadodara',
      latitude: VADODARA.latitude,
      longitude: VADODARA.longitude,
    };

    try {
      const url =
        `${OSRM}${origin.longitude},${origin.latitude};` +
        `${place.longitude},${place.latitude}` +
        '?overview=full&geometries=geojson';

      const response = await fetch(url);

      if (!response.ok) throw new Error('Routing failed');

      const data = await response.json();

      if (!data.routes?.length) throw new Error('No route found');

      const selectedRoute = data.routes[0];

      const coordinates: Point[] =
        selectedRoute.geometry.coordinates.map(
          ([longitude, latitude]: number[]) => ({
            latitude,
            longitude,
          }),
        );

      setRoute(coordinates);

      const km = (selectedRoute.distance / 1000).toFixed(1);
      const minutes = Math.round(selectedRoute.duration / 60);

      setRouteInfo(`${km} km · ${minutes} min approx.`);

      const midLatitude = (origin.latitude + place.latitude) / 2;
      const midLongitude = (origin.longitude + place.longitude) / 2;

      moveMap(
        { latitude: midLatitude, longitude: midLongitude },
        Math.abs(origin.latitude - place.latitude) * 1.8 + 0.025,
        Math.abs(origin.longitude - place.longitude) * 1.8 + 0.025,
      );

      setSearch(place.name);
    } catch {
      setDestination(null);
      Alert.alert(
        'Route unavailable',
        'Routing service is temporarily unavailable. Please try again.',
      );
    } finally {
      setLoadingRoute(false);
    }
  }

  function clearRoute() {
    setRoute([]);
    setDestination(null);
    setRouteInfo('');
    setSearch('');
    setResults([]);
  }

  function selectProject(project: Project) {
    setSelected(project);
    setDestination(null);
    setRoute([]);
    setRouteInfo('');
    moveMap(
      { latitude: project.latitude, longitude: project.longitude },
      0.018,
      0.018,
    );
  }

  function statusColor(status: Project['status']) {
    if (status === 'Ongoing') return '#E65C4F';
    if (status === 'Upcoming') return '#D99022';
    return '#15966B';
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.brandIcon}>
            <Text style={styles.brandIconText}>C</Text>
          </View>
          <View>
            <Text style={styles.brand}>CITY UPDATES</Text>
            <Text style={styles.tagline}>Know what's coming to your roads.</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.gpsButton}
          onPress={requestLocation}
          disabled={loadingLocation}
        >
          {loadingLocation ? (
            <ActivityIndicator size="small" color="#2459D3" />
          ) : (
            <Text style={styles.gpsText}>◎ GPS</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrapper}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            style={styles.searchInput}
            placeholder="Search roads, areas or places..."
            placeholderTextColor="#98A2B3"
            value={search}
            onChangeText={handleSearch}
            returnKeyType="search"
            onSubmitEditing={() => {
              if (search.trim().length >= 3) searchPlaces(search.trim());
            }}
          />
          {searching || loadingRoute ? (
            <ActivityIndicator size="small" color="#2459D3" />
          ) : search.length > 0 ? (
            <TouchableOpacity onPress={clearRoute}>
              <Text style={styles.clearSearch}>✕</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {results.length > 0 && (
          <View style={styles.results}>
            {results.map((place, index) => (
              <TouchableOpacity
                key={`${place.latitude}-${index}`}
                style={styles.resultItem}
                onPress={() => buildRoute(place)}
              >
                <Text style={styles.resultIcon}>⌖</Text>
                <Text style={styles.resultText} numberOfLines={2}>
                  {place.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      <View style={styles.filterRow}>
        {['All', 'Ongoing', 'Upcoming', 'Completed'].map((filter) => (
          <TouchableOpacity
            key={filter}
            onPress={() => setActiveFilter(filter)}
            style={[
              styles.filterChip,
              activeFilter === filter && styles.filterChipActive,
            ]}
          >
            <Text
              style={[
                styles.filterText,
                activeFilter === filter && styles.filterTextActive,
              ]}
            >
              {filter}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.mapContainer}>
        {Platform.OS === 'web' ? (
          <View style={styles.webMapFallback}>
            <Text style={styles.webMapIcon}>⌖</Text>
            <Text style={styles.webMapTitle}>Open City Updates on your phone</Text>
            <Text style={styles.webMapDescription}>
              The interactive native map is available in the Android and iOS app.
            </Text>
          </View>
        ) : (
          <MapView
            ref={mapRef}
            style={StyleSheet.absoluteFill}
            initialRegion={VADODARA}
            onRegionChangeComplete={setRegion}
            mapType="standard"
            showsUserLocation={Boolean(location)}
            showsMyLocationButton={false}
            showsCompass
            toolbarEnabled={false}
            loadingEnabled
          >
            {filteredProjects.map((project) => (
              <Marker
                key={project.id}
                coordinate={{
                  latitude: project.latitude,
                  longitude: project.longitude,
                }}
                pinColor={statusColor(project.status)}
                title={project.title}
                description={`${project.road} · ${project.status}`}
                onPress={() => selectProject(project)}
              />
            ))}

            {destination && (
              <Marker
                coordinate={destination}
                pinColor="#2459D3"
                title="Destination"
              />
            )}

            {route.length > 0 && (
              <Polyline
                coordinates={route}
                strokeColor="#2459D3"
                strokeWidth={5}
              />
            )}
          </MapView>
        )}

        <View style={styles.mapLabel}>
          <View style={styles.liveDot} />
          <Text style={styles.mapLabelText}>VADODARA</Text>
        </View>

        <TouchableOpacity
          style={styles.recenter}
          onPress={requestLocation}
          disabled={loadingLocation}
        >
          <Text style={styles.recenterText}>◎</Text>
        </TouchableOpacity>

        <View style={styles.attribution}>
          <Text style={styles.attributionText}>Map data © map provider</Text>
        </View>
      </View>

      <View style={styles.bottomPanel}>
        {loadingRoute ? (
          <View style={styles.loadingPanel}>
            <ActivityIndicator color="#2459D3" />
            <Text style={styles.loadingText}>Finding the best route...</Text>
          </View>
        ) : selected ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.detailContent}
          >
            <View style={styles.panelHeading}>
              <View style={{ flex: 1 }}>
                <Text style={styles.eyebrow}>PROJECT DETAILS</Text>
                <Text style={styles.panelTitle}>{selected.title}</Text>
              </View>
              <TouchableOpacity onPress={() => setSelected(null)}>
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.statusBadge,
                { backgroundColor: `${statusColor(selected.status)}18` },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: statusColor(selected.status) },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: statusColor(selected.status) },
                ]}
              >
                {selected.status}
              </Text>
            </View>

            <Text style={styles.detailText}>Road: {selected.road}</Text>
            <Text style={styles.detailText}>{selected.description}</Text>
            <Text style={styles.detailText}>Impact: {selected.impact}</Text>
            <Text style={styles.detailText}>
              Timeline: {selected.start} to {selected.end}
            </Text>

            <Text style={styles.demoNotice}>
              Sample project data · Not an official municipal update
            </Text>
          </ScrollView>
        ) : destination && route.length > 0 ? (
          <View>
            <View style={styles.panelHeading}>
              <View style={{ flex: 1 }}>
                <Text style={styles.eyebrow}>YOUR ROUTE</Text>
                <Text style={styles.panelTitle} numberOfLines={1}>
                  {destination.name}
                </Text>
              </View>
              <TouchableOpacity onPress={clearRoute}>
                <Text style={styles.closeButton}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.routeInfo}>{routeInfo}</Text>
            <Text style={styles.demoNotice}>
              Estimated route · Public routing service
            </Text>
          </View>
        ) : (
          <View>
            <View style={styles.panelHeading}>
              <View style={{ flex: 1 }}>
                <Text style={styles.eyebrow}>CITY ROADWORK</Text>
                <Text style={styles.panelTitle}>Roadwork around you</Text>
              </View>
              <Text style={styles.projectCount}>{filteredProjects.length} projects</Text>
            </View>

            <Text style={styles.panelDescription}>
              Explore construction updates and plan your journey.
            </Text>

            {gpsMessage ? (
              <Text style={styles.notice}>{gpsMessage}</Text>
            ) : null}

            <Text style={styles.demoNotice}>
              Demo data only · Live municipal data is not connected.
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.projectList}
            >
              {filteredProjects.map((project) => (
                <TouchableOpacity
                  key={project.id}
                  style={styles.projectCard}
                  onPress={() => selectProject(project)}
                >
                  <View style={styles.projectCardTop}>
                    <View
                      style={[
                        styles.statusDot,
                        { backgroundColor: statusColor(project.status) },
                      ]}
                    />
                    <Text
                      style={[
                        styles.projectStatus,
                        { color: statusColor(project.status) },
                      ]}
                    >
                      {project.status}
                    </Text>
                  </View>
                  <Text style={styles.projectTitle} numberOfLines={1}>
                    {project.title}
                  </Text>
                  <Text style={styles.projectRoad} numberOfLines={1}>
                    {project.road}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    paddingHorizontal: 17,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandIcon: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: '#2459D3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandIconText: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
  },
  brand: {
    color: '#17243B',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1,
  },
  tagline: {
    color: '#7B8798',
    fontSize: 10,
    marginTop: 3,
  },
  gpsButton: {
    minWidth: 75,
    height: 37,
    borderRadius: 20,
    backgroundColor: '#EAF1FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gpsText: {
    color: '#2459D3',
    fontWeight: '800',
    fontSize: 12,
  },
  searchWrapper: {
    paddingHorizontal: 15,
    paddingBottom: 9,
    zIndex: 10,
    backgroundColor: '#FFFFFF',
  },
  searchBox: {
    height: 47,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5EAF1',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  searchIcon: {
    fontSize: 24,
    color: '#64748B',
  },
  searchInput: {
    flex: 1,
    color: '#17243B',
    fontSize: 13,
    paddingVertical: 0,
  },
  clearSearch: {
    fontSize: 17,
    color: '#667085',
    padding: 5,
  },
  results: {
    position: 'absolute',
    top: 52,
    left: 15,
    right: 15,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5EAF1',
    borderRadius: 12,
    elevation: 8,
    shadowColor: '#000000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    zIndex: 20,
  },
  resultItem: {
    paddingHorizontal: 13,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderColor: '#F0F2F5',
  },
  resultIcon: {
    fontSize: 19,
    color: '#2459D3',
  },
  resultText: {
    color: '#344054',
    fontSize: 12,
    flex: 1,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 7,
    paddingHorizontal: 15,
    paddingBottom: 10,
    backgroundColor: '#FFFFFF',
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: '#F1F4F8',
  },
  filterChipActive: {
    backgroundColor: '#2459D3',
  },
  filterText: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '700',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  mapContainer: {
    flex: 1,
    minHeight: 180,
    overflow: 'hidden',
    backgroundColor: '#E8EEF5',
  },
  webMapFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },
  webMapIcon: {
    fontSize: 42,
    color: '#2459D3',
  },
  webMapTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#17243B',
    marginTop: 10,
    textAlign: 'center',
  },
  webMapDescription: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 7,
  },
  mapLabel: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    elevation: 3,
  },
  liveDot: {
    height: 7,
    width: 7,
    borderRadius: 5,
    backgroundColor: '#15966B',
  },
  mapLabelText: {
    fontSize: 10,
    color: '#344054',
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  recenter: {
    position: 'absolute',
    right: 14,
    bottom: 17,
    width: 43,
    height: 43,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  recenterText: {
    color: '#2459D3',
    fontSize: 25,
  },
  attribution: {
    position: 'absolute',
    right: 7,
    bottom: 3,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 5,
    paddingVertical: 3,
    borderRadius: 4,
  },
  attributionText: {
    color: '#667085',
    fontSize: 8,
  },
  bottomPanel: {
    backgroundColor: '#FFFFFF',
    paddingTop: 13,
    paddingBottom: 8,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderColor: '#E9EDF3',
    minHeight: 185,
    maxHeight: 255,
  },
  panelHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  eyebrow: {
    color: '#8A94A6',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
    marginBottom: 4,
  },
  panelTitle: {
    color: '#17243B',
    fontSize: 16,
    fontWeight: '900',
  },
  projectCount: {
    color: '#2459D3',
    fontSize: 11,
    fontWeight: '800',
  },
  panelDescription: {
    color: '#7B8798',
    fontSize: 11,
    marginTop: 5,
  },
  demoNotice: {
    color: '#98A2B3',
    fontSize: 9,
    marginTop: 7,
  },
  notice: {
    color: '#B45309',
    fontSize: 10,
    marginTop: 6,
  },
  projectList: {
    gap: 9,
    paddingTop: 10,
    paddingBottom: 5,
  },
  projectCard: {
    width: 180,
    borderWidth: 1,
    borderColor: '#E8EDF4',
    borderRadius: 11,
    padding: 11,
    backgroundColor: '#FFFFFF',
  },
  projectCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 5,
  },
  projectStatus: {
    fontSize: 9,
    fontWeight: '800',
  },
  projectTitle: {
    color: '#26354B',
    fontSize: 11,
    fontWeight: '800',
    marginTop: 8,
  },
  projectRoad: {
    color: '#7B8798',
    fontSize: 10,
    marginTop: 4,
  },
  detailContent: {
    paddingBottom: 8,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
    marginVertical: 8,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  detailText: {
    color: '#475467',
    fontSize: 11,
    marginVertical: 3,
  },
  closeButton: {
    color: '#667085',
    fontSize: 20,
    padding: 5,
  },
  routeInfo: {
    color: '#2459D3',
    fontSize: 13,
    fontWeight: '800',
    marginTop: 8,
  },
  loadingPanel: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 35,
  },
  loadingText: {
    color: '#64748B',
    fontSize: 12,
  },
});
