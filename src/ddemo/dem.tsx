// src/pages/HomeScreen.tsx
import Geolocation, {
  GeolocationResponse,
  GeolocationError,
} from '@react-native-community/geolocation';
import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  PermissionsAndroid,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ToastAndroid,
  Alert,
  Modal,
} from 'react-native';
import MapView, { Marker, Region } from 'react-native-maps';
import {
  responsiveHeight,
  responsiveWidth,
} from 'react-native-responsive-dimensions';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon1 from 'react-native-vector-icons/FontAwesome6';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import FooterScreen from './FooterScreen';
import { useSelector, useDispatch } from 'react-redux';
import {
  setOrigin,
  setLoginData,
  setRecentTourInfo,
} from '../redux/partner/PartnerSlice';
import axios from 'axios';
import { Baseurl } from '../config/BaseUrl';
import io, { Socket } from 'socket.io-client';
import LoadingPage from './LoadingPage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width, height } = Dimensions.get('window');
const landscape = width > height;

type Location = { latitude: number; longitude: number };
type TourData = {
  _id?: string;
  travellerName?: string;
  travellerPhone?: string;
  origin?: string;
  destination?: string;
  travelCost?: string;
};

type RootState = {
  Partner: {
    origin?: Location;
    loginData?: any;
    allTours?: any;
    travellerInfo?: any;
    isAuth?: boolean;
  };
};

const HomeScreen: React.FC = () => {
  const { origin, loginData } = useSelector((store: RootState) => store.Partner);
  const dispatch = useDispatch();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const [status, setStatus] = useState<string>(loginData?.status ? 'duty' : 'off');
  const [showLoading, setShowLoading] = useState<boolean>(false);
  const [rideOrderList, setRideOrderList] = useState<any[]>([]);
  const [showTourModal, setShowTourModal] = useState<boolean>(false);
  const [currentTour, setCurrentTour] = useState<TourData | null>(null);
  const [todaysEarnings, setTodaysEarnings] = useState<number>(0);

  const socketRef = useRef<Socket | null>(null);

  // Permissions
  const requestLocationPermission = async (): Promise<boolean> => {
    try {
      if (Platform.OS === 'android') {
        const hasPermission = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        );

        if (hasPermission) return true;

        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
          {
            title: 'Location Permission',
            message: 'This app needs access to your location to function properly',
            buttonNeutral: 'Ask Me Later',
            buttonNegative: 'Cancel',
            buttonPositive: 'OK',
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      }
      return true;
    } catch (err) {
      console.warn('Permission error:', err);
      return false;
    }
  };

  // Get current location
  const getCurrentLocation = (): Promise<Location> => {
    return new Promise((resolve, reject) => {
      Geolocation.getCurrentPosition(
        (position: GeolocationResponse) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          });
        },
        (error: GeolocationError) => {
          console.log('Location error:', error);
          reject(error);
        },
        { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
      );
    });
  };

  const getLastKnownLocation = (): Promise<Location> => {
    return new Promise((resolve, reject) => {
      Geolocation.getLastKnownPosition(
        (position: GeolocationResponse) => {
          if (position) {
            resolve({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            });
          } else reject(new Error('No last known location'));
        },
        error => reject(error),
      );
    });
  };

  const getLocationWithFallback = async (): Promise<Location> => {
    try {
      return await getCurrentLocation();
    } catch (error) {
      console.log('Fresh location failed, trying last known location:', error);
      try {
        const lastLocation = await getLastKnownLocation();
        ToastAndroid.show('Using last known location', ToastAndroid.SHORT);
        return lastLocation;
      } catch (lastError) {
        console.log('Last known location also failed:', lastError);
        if (origin && origin.latitude && origin.longitude) {
          ToastAndroid.show('Using previous location', ToastAndroid.SHORT);
          return origin;
        }
        throw error;
      }
    }
  };

  const getLocationErrorMessages = (error: any) => {
    switch (error.code) {
      case 1:
        return 'Location permission denied. Please enable in app settings.';
      case 2:
        return 'Location unavailable. Please check your GPS and move to an open area.';
      case 3:
        return 'GPS signal weak. Please move to an open area and try again.';
      default:
        return 'Unable to get location. Please check your GPS and try again.';
    }
  };

  // Duty toggle
  const handleDutyToggle = async (newStatus: 'duty' | 'off') => {
    try {
      setShowLoading(true);
      const hasPermission = await requestLocationPermission();
      if (!hasPermission) {
        ToastAndroid.show('Location permission required', ToastAndroid.SHORT);
        setShowLoading(false);
        return;
      }

      let location: Location;
      try {
        location = await getLocationWithFallback();
      } catch (error) {
        ToastAndroid.show(getLocationErrorMessages(error), ToastAndroid.LONG);
        setShowLoading(false);
        return;
      }

      const formData = {
        status: newStatus === 'duty',
        availibility: newStatus === 'duty',
        lat: location.latitude,
        lang: location.longitude,
      };
      await updatePartnerStatus(formData, newStatus);
    } catch (error) {
      console.error('Duty toggle error:', error);
      ToastAndroid.show('Failed to update status', ToastAndroid.SHORT);
    } finally {
      setShowLoading(false);
    }
  };

  const updatePartnerStatus = async (formData: any, newStatus: string) => {
    try {
      const Tempdata = JSON.parse(await AsyncStorage.getItem('loginData')!);
      const config = { headers: { 'Content-Type': 'application/json' }, timeout: 10000 };
      const url = `${Baseurl}/api/v1/partner/update/${Tempdata.loginData._id}`;
      const resp = await axios.put(url, formData, config);
      if (resp.data.success) {
        setStatus(newStatus);
        dispatch(setLoginData({ ...loginData, status: newStatus }));
        dispatch(setOrigin({ latitude: formData.lat, longitude: formData.lang }));
        ToastAndroid.show(
          newStatus === 'duty' ? 'You are now on duty' : 'You are now off duty',
          ToastAndroid.SHORT,
        );
      } else {
        ToastAndroid.show('Failed to update status', ToastAndroid.SHORT);
      }
    } catch (error) {
      console.error('API call error:', error);
    }
  };

  const showTourPopup = (tourData: TourData) => {
    setCurrentTour(tourData);
    setShowTourModal(true);
  };

  const handleTourResponse = async (response: 'accept' | 'reject') => {
    if (!currentTour) return;
    if (response === 'accept') {
      ToastAndroid.show('Tour accepted successfully!', ToastAndroid.SHORT);
      navigation.navigate('acceptancePage');
    } else {
      ToastAndroid.show('Tour rejected', ToastAndroid.SHORT);
    }
    setShowTourModal(false);
    setCurrentTour(null);
  };

  useEffect(() => {
    let isMounted = true;
    let intervalId: NodeJS.Timer;
    let socket: Socket;

    const initializeData = async () => {
      try {
        if (status !== 'duty') {
          if (intervalId) clearInterval(intervalId);
          if (socket) socket.disconnect();
          return;
        }

        const storedData = await AsyncStorage.getItem('loginData');
        if (!storedData) return;
        const Tempdata = JSON.parse(storedData);

        socket = io(`${Baseurl}`);
        socketRef.current = socket;

        const getOrder = async () => {
          if (!isMounted || status !== 'duty') return;
          try {
            const res = await axios.post(`${Baseurl}/api/v1/tour/today-tour`, {
              riderId: Tempdata.loginData._id,
              vehicleType: Tempdata.loginData.vehicleType,
            });
            if (res.data?.success && isMounted) {
              setRideOrderList(res.data.tour);
            }
          } catch (err) {
            console.error('Error fetching ride order:', err);
          }
        };

        await getOrder();
        intervalId = setInterval(getOrder, 5000);
      } catch (error) {
        console.error('Error initializing data:', error);
      }
    };

    initializeData();

    return () => {
      isMounted = false;
      if (intervalId) clearInterval(intervalId);
      if (socket) socket.disconnect();
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [status]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {showLoading && <LoadingPage />}

      <Modal
        visible={showTourModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowTourModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>🎯 New Tour Request!</Text>
            <View style={styles.tourDetails}>
              {currentTour && (
                <>
                  <View style={styles.detailRow}>
                    <Icon name="account" size={20} color="#333" />
                    <Text style={styles.detailText}>{currentTour.travellerName}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Icon name="phone" size={20} color="#333" />
                    <Text style={styles.detailText}>{currentTour.travellerPhone}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Icon name="map-marker" size={20} color="#e74c3c" />
                    <Text style={styles.detailText}>{currentTour.origin}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Icon name="flag-checkered" size={20} color="#27ae60" />
                    <Text style={styles.detailText}>{currentTour.destination}</Text>
                  </View>
                  <View style={styles.detailRow}>
                    <Icon name="cash" size={20} color="#f39c12" />
                    <Text style={styles.detailText}>{currentTour.travelCost}</Text>
                  </View>
                </>
              )}
            </View>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalButton, styles.rejectButton]}
                onPress={() => handleTourResponse('reject')}
              >
                <Text style={styles.buttonText}>Reject</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.acceptButton]}
                onPress={() => handleTourResponse('accept')}
              >
                <Text style={styles.buttonText}>Accept</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Header & Map & Footer remain same as your original code */}
    </View>
  );
};

export default HomeScreen;
