import * as Location from 'expo-location';

export type LocationResult =
  | { status: 'ok'; place: string }
  | { status: 'denied'; canAskAgain: boolean }
  | { status: 'unavailable' };

const describe = ({ address }: { address: Location.LocationGeocodedAddress }) => {
  const street = [address.street, address.streetNumber].filter(Boolean).join(' ');
  const parts = [
    address.name && address.name !== address.streetNumber ? address.name : null,
    street && street !== address.name ? street : null,
    address.district,
    address.city ?? address.subregion,
  ].filter((part): part is string => !!part);
  const unique = parts.filter((part, index) => parts.indexOf(part) === index);
  return (unique.join(', ') || address.formattedAddress || '').slice(0, 255);
};

export const currentPlace = async (): Promise<LocationResult> => {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') {
    return { status: 'denied', canAskAgain: permission.canAskAgain };
  }

  try {
    const position =
      (await Location.getLastKnownPositionAsync({ maxAge: 60_000, requiredAccuracy: 200 })) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    const [address] = await Location.reverseGeocodeAsync({
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    });
    const place = address ? describe({ address }) : '';
    return place ? { status: 'ok', place } : { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
};
