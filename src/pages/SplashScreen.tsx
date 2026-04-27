import React, { useEffect, useState } from 'react';
import {
    ImageBackground,
    StatusBar,
    StyleSheet,
    View,
    Text,
    ActivityIndicator,
    TouchableOpacity,
    Linking,
    Platform,
    PermissionsAndroid,
    Modal,
    Dimensions,
} from 'react-native';
import LottieView from 'lottie-react-native';
import { useNavigation } from '@react-navigation/native';
import Geolocation from '@react-native-community/geolocation';
import { useDispatch } from 'react-redux';
import { setOrigin } from '../redux/weatherSlice';
import {
    responsiveHeight,
    responsiveWidth,
    responsiveFontSize,
} from 'react-native-responsive-dimensions';

const { width, height } = Dimensions.get('window');

const SplashScreen: React.FC = () => {
    const navigation = useNavigation();
    const dispatch = useDispatch();
    const [loading, setLoading] = useState<boolean>(true);
    const [showLocationModal, setShowLocationModal] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [retryCount, setRetryCount] = useState<number>(0);

    const getAddressFromCoordinates = async (latitude: number, longitude: number) => {
        try {
            // Add a timeout to the fetch request
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
            
            const response = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=18&addressdetails=1`,
                {
                    signal: controller.signal,
                    headers: {
                        'Accept-Language': 'en',
                        'User-Agent': 'WeatherApp/1.0 (your@email.com)' // Required by Nominatim usage policy
                    }
                }
            );
            
            clearTimeout(timeoutId);
            
            // Check if response is JSON
            const contentType = response.headers.get('content-type');
            if (!contentType || !contentType.includes('application/json')) {
                throw new Error('Invalid response format from geocoding service');
            }

            const data = await response.json();

            if (data.error) {
                throw new Error(data.error.message || 'Geocoding failed');
            }

            const address =
                data.display_name ||
                `${data.address?.city || data.address?.town || data.address?.village || 'Unknown location'}, ${data.address?.country || 'Unknown country'}` ||
                `Lat: ${latitude.toFixed(6)}, Lng: ${longitude.toFixed(6)}`;

            dispatch(
                setOrigin({
                    latitude,
                    longitude,
                    address,
                })
            );

            setTimeout(() => {
                navigation.navigate('HomeScreen');
            }, 1000);
        } catch (error) {
            console.error('Geocoding error:', error);
            // Fallback to coordinates if geocoding fails
            dispatch(
                setOrigin({
                    latitude,
                    longitude,
                    address: `Coordinates: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
                })
            );

            setTimeout(() => {
                navigation.navigate('HomeScreen');
            }, 1000);
        }
    };

    const getCurrentLocation = () => {
        setLoading(true);
        setError(null);

        const locationOptions = {
            enableHighAccuracy: false,
            timeout: 15000,
            maximumAge: 60000,
        };

        Geolocation.getCurrentPosition(
            (position) => {
                getAddressFromCoordinates(
                    position.coords.latitude,
                    position.coords.longitude
                );
            },
            (error) => {
                console.log('Location error:', error);
                setError('location_unavailable');
                setLoading(false);
                setShowLocationModal(true);
            },
            locationOptions
        );
    };

    const checkAndroidLocationPermission = async () => {
        try {
            const hasPermission = await PermissionsAndroid.check(
                PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
            );

            if (hasPermission) {
                return true;
            }

            const granted = await PermissionsAndroid.request(
                PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
                {
                    title: 'Location Permission',
                    message:
                        'This app needs access to your location to provide weather services',
                    buttonNeutral: 'Ask Me Later',
                    buttonNegative: 'Cancel',
                    buttonPositive: 'OK',
                }
            );

            return granted === PermissionsAndroid.RESULTS.GRANTED;
        } catch (err) {
            console.log('Android permission error:', err);
            return false;
        }
    };

    const handleRetryLocation = async () => {
        if (retryCount < 2) {
            setRetryCount(retryCount + 1);
            setShowLocationModal(false);
            setLoading(true);

            const hasPermission = await checkAndroidLocationPermission();
            if (hasPermission) {
                getCurrentLocation();
            }
        } else {
            handleProceedWithoutLocation();
        }
    };

    const handleProceedWithoutLocation = () => {
        setShowLocationModal(false);
        // Default to London coordinates
        dispatch(
            setOrigin({
                latitude: 51.5074,
                longitude: -0.1278,
                address: 'London, UK (Default)',
            })
        );
        navigation.navigate('HomeScreen');
    };

    const openAppSettings = () => {
        Linking.openSettings();
    };

    useEffect(() => {
        const initLocation = async () => {
            if (Platform.OS === 'ios') {
                Geolocation.requestAuthorization();
                getCurrentLocation();
            } else {
                const hasPermission = await checkAndroidLocationPermission();
                if (hasPermission) {
                    getCurrentLocation();
                } else {
                    setError('permission_denied');
                    setLoading(false);
                    setShowLocationModal(true);
                }
            }
        };

        const timer = setTimeout(initLocation, 1000);
        return () => clearTimeout(timer);
    }, []);

    const renderLocationModal = () => {
        let title = 'Location Access Needed';
        let message =
            'This app requires location access to provide accurate weather information.';
        let primaryButtonText = 'Grant Permission';
        let primaryAction = openAppSettings;

        if (error === 'permission_denied') {
            message =
                'Location permission was denied. Please enable it in app settings.';
            primaryButtonText = 'Grant Permission';
            primaryAction = openAppSettings;
        } else if (error === 'location_unavailable') {
            message =
                'Location services are unavailable. Please check your device settings.';
            primaryButtonText = 'Retry';
            primaryAction = handleRetryLocation;
        }

        return (
            <Modal visible={showLocationModal} transparent animationType="slide">
                <View style={styles.modalContainer}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>{title}</Text>
                        <Text style={styles.modalMessage}>{message}</Text>

                        <TouchableOpacity
                            style={styles.modalPrimaryButton}
                            onPress={primaryAction}
                        >
                            <Text style={styles.modalButtonText}>
                                {primaryButtonText}
                            </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={styles.modalSecondaryButton}
                            onPress={handleProceedWithoutLocation}
                        >
                            <Text style={styles.modalSecondaryButtonText}>
                                Continue Without Location
                            </Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>
        );
    };

    return (
        <View style={styles.container}>
            <StatusBar
                translucent
                backgroundColor="transparent"
                barStyle="dark-content"
            />
            <ImageBackground
                source={require('../../assets/images/weatherSplashscreen.jpg')}
                style={styles.image_bg}
            >
                <View style={styles.container_weather}>
                    <Text style={styles.weather_text}>
                        Welcome To WeatherApp
                    </Text>
                </View>

                {loading && (
                    <View style={styles.statusContainer}>
                        <ActivityIndicator size="large" color="#1ca672" />
                        <Text style={styles.statusText}>
                            Getting your location...
                        </Text>
                    </View>
                )}

                <View style={styles.container_lottie}>
                    <LottieView
                        source={require('../../assets/animation/Weather.json')}
                        autoPlay
                        loop
                        style={styles.weather_annimation}
                    />
                </View>
            </ImageBackground>
            {renderLocationModal()}
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    image_bg: {
        flex: 1,
        width: '100%',
        height: '100%',
    },
    weather_text: {
        fontSize: responsiveFontSize(3.3),
        color: '#fff',
        fontWeight: 'bold',
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: -1, height: 1 },
        textShadowRadius: 10,
    },
    container_weather: {
        height: responsiveHeight(30),
        width: responsiveWidth(100),
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: responsiveHeight(10),
    },
    container_lottie: {
        height: responsiveHeight(50),
        width: responsiveWidth(100),
        alignItems: 'center',
        justifyContent: 'center',
    },
    weather_annimation: {
        height: responsiveHeight(70),
        width: responsiveWidth(100),
    },
    statusContainer: {
        alignItems: 'center',
        marginTop: responsiveHeight(2),
    },
    statusText: {
        color: 'white',
        fontSize: responsiveFontSize(2),
        marginTop: responsiveHeight(1),
        textShadowColor: 'rgba(0, 0, 0, 0.75)',
        textShadowOffset: { width: -1, height: 1 },
        textShadowRadius: 10,
    },
    modalContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    modalContent: {
        backgroundColor: 'white',
        borderRadius: 12,
        padding: 20,
        width: '85%',
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: responsiveFontSize(2.2),
        fontWeight: 'bold',
        marginBottom: 10,
        color: '#333',
        textAlign: 'center',
    },
    modalMessage: {
        fontSize: responsiveFontSize(1.8),
        marginBottom: 20,
        color: '#555',
        textAlign: 'center',
    },
    modalPrimaryButton: {
        backgroundColor: '#1ca672',
        paddingVertical: 12,
        paddingHorizontal: 30,
        borderRadius: 8,
        width: '100%',
        alignItems: 'center',
        marginBottom: 10,
    },
    modalButtonText: {
        color: '#fff',
        fontSize: responsiveFontSize(1.8),
        fontWeight: 'bold',
    },
    modalSecondaryButton: {
        paddingVertical: 10,
        paddingHorizontal: 20,
        borderRadius: 8,
    },
    modalSecondaryButtonText: {
        color: '#1ca672',
        fontSize: responsiveFontSize(1.6),
    },
});

export default SplashScreen;