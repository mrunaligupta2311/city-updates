import * as Location from "expo-location";
import * as SecureStore from "expo-secure-store";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";
import { Alert, Platform } from "react-native";

const API = process.env.EXPO_PUBLIC_API_URL;
const ID_KEY = "city_updates_installation_id";
const CITY_KEY = "city_updates_locked_city";
const PROMPT_KEY = "city_updates_notification_prompted";

function createId() {
  return "cu-" + Date.now().toString(36) + "-" +
    Math.random().toString(36).slice(2) +
    Math.random().toString(36).slice(2);
}

export async function initializeDeviceRegistration() {
  try {
    if (!API) throw new Error("API URL missing");

    let id = await SecureStore.getItemAsync(ID_KEY);
    if (!id) {
      id = createId();
      await SecureStore.setItemAsync(ID_KEY, id);
    }

    let city = await SecureStore.getItemAsync(CITY_KEY);
    let latitude: number | undefined;
    let longitude: number | undefined;

    // GPS is required only for the first city registration.
    if (!city) {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        console.warn("Location permission required for city verification.");
        return;
      }

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      latitude = position.coords.latitude;
      longitude = position.coords.longitude;

      const addresses = await Location.reverseGeocodeAsync({
        latitude,
        longitude,
      });

      city = addresses[0]?.city ||
        addresses[0]?.district ||
        addresses[0]?.subregion || "";

      if (!city) throw new Error("Unable to detect city.");
    }

    const response = await fetch(`${API}/api/device-installations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        installation_id: id,
        city,
        platform: Platform.OS,
        latitude,
        longitude,
      }),
    });

    if (!response.ok) {
      const message = await response.text();
      throw new Error(`City verification failed (${response.status}): ${message}`);
    }

    const result = await response.json();

    if (result.city_verified !== true || result.city !== "Vadodara") {
      throw new Error("Backend did not verify Vadodara city.");
    }

    // Save city only after successful backend verification.
    await SecureStore.setItemAsync(CITY_KEY, result.city);
    console.log("Verified and locked city:", result.city);

    const prompted = await SecureStore.getItemAsync(PROMPT_KEY);
    if (prompted) return;

    Alert.alert(
      "City Updates Notifications",
      `Enable city-wide updates for ${result.city}?`,
      [
        {
          text: "Not now",
          style: "cancel",
          onPress: () => SecureStore.setItemAsync(PROMPT_KEY, "true"),
        },
        {
          text: "Enable",
          onPress: async () => {
            await SecureStore.setItemAsync(PROMPT_KEY, "true");

            try {
              const permission =
                await Notifications.requestPermissionsAsync();

              if (!permission.granted) return;

              const projectId =
                Constants.easConfig?.projectId ||
                Constants.expoConfig?.extra?.eas?.projectId;

              if (!projectId) throw new Error("EAS project ID missing");

              const token = (
                await Notifications.getExpoPushTokenAsync({ projectId })
              ).data;

              const saved = await fetch(
                `${API}/api/device-installations/${id}/push`,
                {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    push_token: token,
                    notifications_enabled: true,
                  }),
                }
              );

              if (!saved.ok) {
                throw new Error(`Push registration HTTP ${saved.status}`);
              }

              console.log("City-wide push notifications registered.");
            } catch (error) {
              console.warn("Push registration failed:", error);
            }
          },
        },
      ]
    );
  } catch (error) {
    console.warn("Device registration failed:", error);
  }
}
