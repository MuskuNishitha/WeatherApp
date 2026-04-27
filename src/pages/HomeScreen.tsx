import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Linking,
    ActivityIndicator,
    StatusBar,
    RefreshControl,
    Dimensions,
    Animated,
    Easing,
    Image,
    FlatList,
    BackHandler,
    Alert,
    ToastAndroid
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useSelector, useDispatch } from 'react-redux';
import { setOrigin } from '../redux/weatherSlice';
import { WEATHER_API_KEY, NEWS_API_KEY } from '../../config/Baseurl';
import { responsiveFontSize, responsiveHeight, responsiveWidth } from 'react-native-responsive-dimensions';
import LinearGradient from 'react-native-linear-gradient';
import { RootState } from '../redux/store';

type WeatherData = {
    temp: number;
    condition: string;
    description: string;
    city: string;
    country: string;
    humidity: number;
    windSpeed: number;
    forecast: Array<{
        date: string;
        temp: number;
        tempMin: number;
        tempMax: number;
        condition: string;
        icon: string;
    }>;
};

type NewsArticle = {
    title: string;
    description: string;
    url: string;
    urlToImage: string;
    publishedAt: string;
    source: {
        name: string;
    };
};

const { width, height } = Dimensions.get('window');

const HomeScreen = ({ navigation }: any) => {
    const { origin, tempUnit, newsCategories } = useSelector((store: RootState) => store.weather);
    const dispatch = useDispatch();
    const [weather, setWeather] = useState<WeatherData | null>(null);
    console.log(weather, "weather.....");
    const [news, setNews] = useState<NewsArticle[]>([]);
    const [filteredNews, setFilteredNews] = useState<NewsArticle[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [locationError, setLocationError] = useState<string | null>(null);
    const fadeAnim = useState(new Animated.Value(0))[0];

    const fetchWeather = useCallback(async (lat: number, lon: number) => {
        try {
            const response = await fetch(
                `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${WEATHER_API_KEY}&units=metric`
            );

            if (!response.ok) throw new Error('Weather API error');
            const data = await response.json();

            const forecastResponse = await fetch(
                `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${WEATHER_API_KEY}&units=metric`
            );

            if (!forecastResponse.ok) throw new Error('Forecast API error');
            const forecastData = await forecastResponse.json();

            // Group forecasts by date
            const forecastsByDate: { [key: string]: any[] } = {};

            forecastData.list.forEach((item: any) => {
                const date = new Date(item.dt * 1000).toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric'
                });

                if (!forecastsByDate[date]) {
                    forecastsByDate[date] = [];
                }
                forecastsByDate[date].push(item);
            });

            // Process each day's forecasts
            const dailyForecast = Object.keys(forecastsByDate)
                .slice(0, 5) // Take next 5 days
                .map(date => {
                    const dayForecasts = forecastsByDate[date];

                    // Find midday forecast for condition/icon
                    const middayForecast = dayForecasts.find((item: any) => {
                        const hour = new Date(item.dt * 1000).getHours();
                        return hour >= 10 && hour <= 14;
                    }) || dayForecasts[Math.floor(dayForecasts.length / 2)]; // Fallback to middle forecast

                    // Calculate min/max temperatures
                    const minTemps = dayForecasts.map((item: any) => item.main.temp_min);
                    const maxTemps = dayForecasts.map((item: any) => item.main.temp_max);

                    return {
                        date,
                        temp: Math.round(dayForecasts.reduce((sum: number, item: any) => sum + item.main.temp, 0) / dayForecasts.length),
                        tempMin: Math.min(...minTemps),
                        tempMax: Math.max(...maxTemps),
                        condition: middayForecast.weather[0].main,
                        icon: middayForecast.weather[0].icon
                    };
                });

            setWeather({
                temp: Math.round(data.main.temp),
                condition: data.weather[0].main,
                description: data.weather[0].description,
                city: data.name,
                country: data.sys.country,
                humidity: data.main.humidity,
                windSpeed: data.wind.speed,
                forecast: dailyForecast
            });

            return Math.round(data.main.temp);
        } catch (err) {
            console.error('Failed to fetch weather data:', err);
            setLocationError('Failed to fetch weather data');
            return null;
        }
    }, []);

    const fetchNews = useCallback(async () => {
        try {
            // For demo purposes, we'll use the provided news data
            const demoNewsData = {
                "status": "ok",
                "totalResults": 69,
                "articles": [
                    {
                        "source": { "id": null, "name": "Slate Magazine" },
                        "author": "Kristin Wong",
                        "title": "Our Son Destroyed Our Neighbor's Expensive Prized Possession. My Wife and I Disagree About Who Should Pay.",
                        "description": "All I know is, I didn't break it.",
                        "url": "https://slate.com/advice/2025/09/money-advice-paid-prized-possession.html",
                        "urlToImage": "https://compote.slate.com/images/122f8fc1-ef85-4568-94f1-0d0e1f2ffb2c.jpeg?crop=1560%2C1040%2Cx0%2Cy0&width=1560",
                        "publishedAt": "2025-09-10T14:50:00Z",
                        "content": "Pay Dirt is Slates money advice column.Have a question? Send it to Kristin and Ilyce here. (Its anonymous!)\r\nDear Pay Dirt,\r\nA month ago, our 10-year-old son Adam accidentally kicked a soccer ball in… [+3082 chars]"
                    },
                    {
                        "source": { "id": null, "name": "ScienceAlert" },
                        "author": "Universe Today",
                        "title": "Microbe That Can Eat Mars Dust And Make Oxygen Could Be a Great Space Pet",
                        "description": "Extremophiles are a favorite tool of astrobiologists.",
                        "url": "https://www.sciencealert.com/microbe-that-can-eat-mars-dust-and-make-oxygen-could-be-a-great-space-pet",
                        "urlToImage": "https://www.sciencealert.com/images/2025/09/Chroococcidiopsis_header.jpg",
                        "publishedAt": "2025-09-10T14:26:15Z",
                        "content": "Extremophiles are a favorite tool of astrobiologists. But not only are they good for understanding the kinds of extreme environments that life can survive in, sometimes they are useful as actual tool… [+4974 chars]"
                    },
                    {
                        "source": { "id": null, "name": "Futurism" },
                        "author": "Victor Tangermann",
                        "title": "Scientist Watching to See If Mysterious Object Visiting Our Solar System Releases Any Probes",
                        "description": "Harvard astronomer Avi Loeb argued interstellar object 3I/ATLAS \"could either visit us or release some mini-probes that arrive to Earth.\"",
                        "url": "https://futurism.com/mysterious-object-visiting-solar-system-releases-probes",
                        "urlToImage": "https://wordpress-assets.futurism.com/2025/09/mysterious-object-visiting-solar-system-releases-probes.jpg",
                        "publishedAt": "2025-09-10T13:09:20Z",
                        "content": "Ever since a mysterious interstellar object, since dubbed 3I/ATLAS, was first spotted screaming into our solar system this year, famed Harvard astrophysicist Avi Loeb has been raising the possibility… [+2917 chars]"
                    },
                    {
                        "source": { "id": null, "name": "Nature.com" },
                        "author": null,
                        "title": "Efficient sequence alignment against millions of prokaryotic genomes with LexicMap",
                        "description": "LexicMap uses a fixed set of probes to efficiently query gene sequences for fast and low-memory alignment.",
                        "url": "https://www.nature.com/articles/s41587-025-02812-8",
                        "urlToImage": "https://media.springernature.com/m685/springer-static/image/art%3A10.1038%2Fs41587-025-02812-8/MediaObjects/41587_2025_2812_Fig1_HTML.png",
                        "publishedAt": "2025-09-10T10:01:12Z",
                        "content": null
                    },
                    {
                        "source": { "id": null, "name": "Space.com" },
                        "author": "Nola Taylor Tillman",
                        "title": "The weird ringed dwarf planet Quaoar may have an extra moon, astronomers discover",
                        "description": "\"The profile of the occultation was most consistent with it being a new satellite — a new moon — going around Quaoar.\"",
                        "url": "https://www.space.com/astronomy/dwarf-planets/the-weird-ringed-dwarf-planet-quaoar-may-have-an-extra-moon-astronomers-discover",
                        "urlToImage": "https://cdn.mos.cms.futurecdn.net/nskhjyeGLg7Psb4XKVAMYH.jpg",
                        "publishedAt": "2025-09-10T10:00:00Z",
                        "content": "The odd dwarf planet Quaoar might have a brand-new moon. Observations of the tiny world, made by a pair of astronomers in California, suggest it possesses either a second satellite or a third ring.\r\n… [+8983 chars]"
                    }
                ]
            };

            const articles = demoNewsData.articles.map((article: any) => ({
                title: article.title || 'No title',
                description: article.description || 'No description available',
                url: article.url,
                urlToImage: article.urlToImage,
                publishedAt: article.publishedAt,
                source: article.source?.name || 'Unknown source',
            }));

            setNews(articles);
            return articles;
        } catch (err) {
            console.error('Failed to fetch news:', err);
            setLocationError('Failed to fetch news');
            return [];
        }
    }, [newsCategories]);

    const filterNewsByWeather = useCallback((temp: number, articles: NewsArticle[]) => {
        if (!articles.length) return articles;

        let filtered: NewsArticle[] = [];
        const tempCelsius = tempUnit === 'fahrenheit' ? (temp - 32) * 5 / 9 : temp;

        // Cold weather: show depressing news
        if (tempCelsius < 10) {
            filtered = articles.filter(article =>
                article.title.toLowerCase().includes('death') ||
                article.title.toLowerCase().includes('tragedy') ||
                article.title.toLowerCase().includes('accident') ||
                article.title.toLowerCase().includes('murder') ||
                article.title.toLowerCase().includes('sad') ||
                article.title.toLowerCase().includes('depress') ||
                article.title.toLowerCase().includes('crisis') ||
                article.title.toLowerCase().includes('disaster')
            );
        }
        // Cool weather: show positive news
        else if (tempCelsius >= 10 && tempCelsius < 25) {
            filtered = articles.filter(article =>
                article.title.toLowerCase().includes('win') ||
                article.title.toLowerCase().includes('success') ||
                article.title.toLowerCase().includes('happy') ||
                article.title.toLowerCase().includes('joy') ||
                article.title.toLowerCase().includes('celebration') ||
                article.title.toLowerCase().includes('achievement') ||
                article.title.toLowerCase().includes('victory') ||
                article.title.toLowerCase().includes('triumph')
            );
        }
        // Hot weather: show fear-related news
        else {
            filtered = articles.filter(article =>
                article.title.toLowerCase().includes('fear') ||
                article.title.toLowerCase().includes('scary') ||
                article.title.toLowerCase().includes('terror') ||
                article.title.toLowerCase().includes('horror') ||
                article.title.toLowerCase().includes('danger') ||
                article.title.toLowerCase().includes('threat') ||
                article.title.toLowerCase().includes('panic') ||
                article.title.toLowerCase().includes('anxiety')
            );
        }

        return filtered.length > 0 ? filtered : articles.slice(0, 5);
    }, [tempUnit]);

    const fetchDataWithLocation = useCallback(async (lat: number, lon: number) => {
        try {
            const temp = await fetchWeather(lat, lon);
            const newsArticles = await fetchNews();

            if (temp !== null && newsArticles.length > 0) {
                const filtered = filterNewsByWeather(temp, newsArticles);
                setFilteredNews(filtered);
            } else if (newsArticles.length > 0) {
                setFilteredNews(newsArticles);
            }
        } catch (error) {
            console.error('Error fetching data:', error);
            setLocationError('Failed to load data');
        }
    }, [fetchWeather, fetchNews, filterNewsByWeather]);

    const initializeData = useCallback(async () => {
        setLoading(true);
        setLocationError(null);

        try {
            if (origin && origin.latitude && origin.longitude) {
                await fetchDataWithLocation(origin.latitude, origin.longitude);
            } else {
                setLocationError('Using default location');
                await fetchDataWithLocation(51.5074, -0.1278); // London coordinates
            }
        } catch (error: any) {
            console.error('Data initialization error:', error);
            setLocationError('Failed to load data');
        } finally {
            setLoading(false);
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 500,
                easing: Easing.ease,
                useNativeDriver: true,
            }).start();
        }
    }, [origin, fetchDataWithLocation, fadeAnim]);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await initializeData();
        } catch (error) {
            console.error('Error refreshing data:', error);
        }
        setRefreshing(false);
    }, [initializeData]);

    const convertTemp = useCallback((temp: number) => {
        if (tempUnit === 'fahrenheit') {
            return Math.round((temp * 9 / 5) + 32);
        }
        return Math.round(temp);
    }, [tempUnit]);

    const getWeatherIcon = useCallback((condition: string, iconCode?: string) => {
        if (iconCode) {
            const mainCondition = iconCode.charAt(0);
            const isDay = iconCode.charAt(1) === 'd';
            switch (mainCondition) {
                case '2': // Thunderstorm
                    return { icon: 'flash-on', color: '#F1C40F' };
                case '3': // Drizzle
                    return { icon: 'grain', color: '#3498DB' };
                case '5': // Rain
                    return { icon: 'beach-access', color: '#3498DB' };
                case '6': // Snow
                    return { icon: 'ac-unit', color: '#AED6F1' };
                case '7': // Atmosphere
                    return { icon: 'blur-on', color: '#D0D3D4' };
                case '8':
                    if (iconCode === '800') { // Clear
                        return { icon: isDay ? 'wb-sunny' : 'brightness-3', color: '#FFB347' };
                    } else { // Clouds
                        return { icon: 'cloud', color: '#BDC3C7' };
                    }
                case '9': // Extreme
                    return { icon: 'warning', color: '#E74C3C' };
                default:
                    return { icon: 'wb-cloudy', color: '#BDC3C7' };
            }
        }

        switch (condition.toLowerCase()) {
            case 'clear':
                return { icon: 'wb-sunny', color: '#FFB347' };
            case 'clouds':
                return { icon: 'cloud', color: '#BDC3C7' };
            case 'rain':
            case 'drizzle':
                return { icon: 'grain', color: '#3498DB' };
            case 'snow':
                return { icon: 'ac-unit', color: '#AED6F1' };
            case 'thunderstorm':
                return { icon: 'flash-on', color: '#F1C40F' };
            case 'mist':
            case 'fog':
            case 'haze':
                return { icon: 'blur-on', color: '#D0D3D4' };
            default:
                return { icon: 'wb-cloudy', color: '#BDC3C7' };
        }
    }, []);

    const formatDate = useCallback((dateString: string) => {
        const date = new Date(dateString);
        const now = new Date();
        const diffTime = Math.abs(now.getTime() - date.getTime());
        const diffHours = Math.floor(diffTime / (1000 * 60 * 60));

        if (diffHours < 24) {
            return `${diffHours} hours ago`;
        } else {
            return date.toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
            });
        }
    }, []);

    useEffect(() => {
        initializeData();
    }, [initializeData]);

    const LoadingSkeleton = () => (
        <View style={styles.skeletonContainer}>
            <View style={styles.skeletonHeader} />
            <View style={styles.skeletonWeather}>
                <View style={styles.skeletonTemp} />
                <View style={styles.skeletonCondition} />
            </View>
            <View style={styles.skeletonForecast}>
                {[1, 2, 3, 4, 5].map((item) => (
                    <View key={item} style={styles.skeletonForecastItem} />
                ))}
            </View>
            <View style={styles.skeletonNews}>
                {[1, 2, 3].map((item) => (
                    <View key={item} style={styles.skeletonNewsItem} />
                ))}
            </View>
        </View>
    );

    const renderNewsItem = useCallback(({ item, index }: { item: NewsArticle; index: number }) => (
        <TouchableOpacity
            style={styles.newsItem}
            onPress={() => Linking.openURL(item.url)}
            activeOpacity={0.7}
        >
            {item.urlToImage ? (
                <Image
                    source={{ uri: item.urlToImage }}
                    style={styles.newsImage}
                    resizeMode="cover"
                />
            ) : (
                <View style={[styles.newsImage, styles.newsImagePlaceholder]}>
                    <Icon name="article" size={30} color="#ccc" />
                </View>
            )}

            <View style={styles.newsContent}>
                <Text style={styles.newsTitle} numberOfLines={2}>
                    {item.title}
                </Text>
                <Text style={styles.newsDescription} numberOfLines={3}>
                    {item.description}
                </Text>
                <View style={styles.newsFooter}>
                    <Text style={styles.newsSource}>{item.source}</Text>
                    <Text style={styles.newsDate}>
                        {formatDate(item.publishedAt)}
                    </Text>
                </View>
            </View>
            <Icon name="arrow-forward" size={20} color="#4c669f" style={styles.newsArrow} />
        </TouchableOpacity>
    ), [formatDate]);

    const backPressCount = useRef(0);

    useEffect(() => {
        const backAction = () => {
            if (backPressCount.current === 0) {
                ToastAndroid.show('Press back again to exit', ToastAndroid.SHORT);
                backPressCount.current += 1;
                setTimeout(() => {
                    backPressCount.current = 0;
                }, 2000);
                return true;
            } else if (backPressCount.current === 1) {
                BackHandler.exitApp();
                return true;
            }
        };

        const backHandler = BackHandler.addEventListener(
            'hardwareBackPress',
            backAction
        );

        return () => backHandler.remove();
    }, []);

    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <LoadingSkeleton />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#4c669f" />
            <LinearGradient
                colors={['#4c669f', '#3b5998', '#192f6a']}
                style={styles.background}
            />

            <Animated.View style={[styles.animatedContainer, { opacity: fadeAnim }]}>
                <View style={styles.header}>
                    <Text style={styles.headerTitle}>WeatherNews</Text>
                    <TouchableOpacity
                        onPress={() => navigation.navigate('Setting')}
                        style={styles.settingsButton}
                    >
                        <Icon name="settings" size={24} color="#fff" />
                    </TouchableOpacity>
                </View>

                <ScrollView
                    style={styles.content}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={onRefresh}
                            colors={['#fff']}
                            tintColor="#fff"
                        />
                    }
                    showsVerticalScrollIndicator={false}
                >
                    {locationError && (
                        <View style={styles.errorBanner}>
                            <Icon name="error-outline" size={16} color="#fff" />
                            <Text style={styles.errorText}>{locationError}</Text>
                        </View>
                    )}

                    {weather && (
                        <LinearGradient
                            colors={['rgba(255, 255, 255, 0.95)', 'rgba(255, 255, 255, 0.85)']}
                            style={styles.weatherSection}
                        >
                            <View style={styles.locationRow}>
                                <Icon name="location-on" size={18} color="#4c669f" />
                                <Text style={styles.cityName}>
                                    {weather.city}, {weather.country}
                                </Text>
                                <TouchableOpacity
                                    onPress={initializeData}
                                    style={styles.refreshLocationButton}
                                >
                                    <Icon name="refresh" size={18} color="#4c669f" />
                                </TouchableOpacity>
                            </View>

                            <View style={styles.currentWeather}>
                                {(() => {
                                    const { icon, color } = getWeatherIcon(weather.condition);
                                    return (
                                        <Icon
                                            name={icon}
                                            size={64}
                                            color={color}
                                            style={styles.weatherIcon}
                                        />
                                    );
                                })()}
                                <View style={styles.temperatureContainer}>
                                    <Text style={styles.temperature}>
                                        {convertTemp(weather.temp)}°{tempUnit === 'celsius' ? 'C' : 'F'}
                                    </Text>
                                    <Text style={styles.weatherCondition}>{weather.condition}</Text>
                                    <Text style={styles.weatherDescription}>
                                        {weather.description}
                                    </Text>
                                </View>
                            </View>

                            <View style={styles.weatherDetails}>
                                <View style={styles.detailItem}>
                                    <Icon name="opacity" size={20} color="#4c669f" />
                                    <Text style={styles.detailText}>{weather.humidity}%</Text>
                                    <Text style={styles.detailLabel}>Humidity</Text>
                                </View>
                                <View style={styles.detailItem}>
                                    <Icon name="air" size={20} color="#4c669f" />
                                    <Text style={styles.detailText}>{weather.windSpeed} m/s</Text>
                                    <Text style={styles.detailLabel}>Wind</Text>
                                </View>
                            </View>

                            <Text style={styles.forecastTitle}>5-Day Forecast</Text>
                            {weather.forecast && weather.forecast.length > 0 ? (
                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    style={styles.forecastContainer}
                                    contentContainerStyle={styles.forecastContentContainer}
                                >
                                    {weather.forecast.map((day, index) => {
                                        const { icon, color } = getWeatherIcon(day.condition, day.icon);
                                        return (
                                            <View key={index} style={styles.forecastDay}>
                                                <Text style={styles.forecastDate}>{day.date}</Text>
                                                <Icon
                                                    name={icon}
                                                    size={28}
                                                    color={color}
                                                    style={styles.forecastIcon}
                                                />
                                                <View style={styles.forecastTemps}>
                                                    <Text style={styles.forecastTempHigh}>
                                                        {convertTemp(day.tempMax)}°
                                                    </Text>
                                                    <Text style={styles.forecastTempLow}>
                                                        {convertTemp(day.tempMin)}°
                                                    </Text>
                                                </View>
                                                <Text style={styles.forecastCondition} numberOfLines={1}>
                                                    {day.condition}
                                                </Text>
                                            </View>
                                        );
                                    })}
                                </ScrollView>
                            ) : (
                                <Text style={styles.noForecastText}>No forecast data available</Text>
                            )}
                        </LinearGradient>
                    )}

                    <View style={styles.newsSection}>
                        <View style={styles.sectionHeader}>
                            <Text style={styles.sectionTitle}>
                                {weather ? `News for ${weather.description} weather` : 'Top News'}
                            </Text>
                            <View style={styles.newsCountBadge}>
                                <Text style={styles.newsCount}>{filteredNews.length}</Text>
                            </View>
                        </View>

                        {filteredNews.length > 0 ? (
                            <FlatList
                                data={filteredNews}
                                renderItem={renderNewsItem}
                                keyExtractor={(item, index) => index.toString()}
                                scrollEnabled={false}
                            />
                        ) : (
                            <View style={styles.noNewsContainer}>
                                <Icon name="article" size={48} color="#ccc" />
                                <Text style={styles.noNewsText}>No news articles available</Text>
                                <Text style={styles.noNewsSubtext}>Pull down to refresh</Text>
                            </View>
                        )}
                    </View>
                </ScrollView>
            </Animated.View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    background: {
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        height: height,
    },
    animatedContainer: {
        flex: 1,
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
        color: '#666',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: responsiveWidth(5),
        paddingTop: responsiveHeight(7),
        backgroundColor: 'transparent',
    },
    headerTitle: {
        fontSize: responsiveFontSize(3.2),
        fontWeight: 'bold',
        color: '#fff',
        letterSpacing: 1,
    },
    settingsButton: {
        padding: responsiveWidth(2),
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
    },
    content: {
        flex: 1,
    },
    errorBanner: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255, 107, 107, 0.8)',
        padding: responsiveWidth(3),
        margin: responsiveWidth(4),
        borderRadius: 8,
        borderLeftWidth: 4,
        borderLeftColor: '#ff3838',
    },
    errorText: {
        color: 'white',
        marginLeft: responsiveWidth(2),
        fontSize: responsiveFontSize(1.8),
        flex: 1,
    },
    weatherSection: {
        backgroundColor: 'transparent',
        padding: responsiveWidth(5),
        margin: responsiveWidth(4),
        borderRadius: 20,
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.5)',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 4,
        },
        shadowOpacity: 0.1,
        shadowRadius: 12,
        elevation: 5,
    },
    locationRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: responsiveHeight(2),
    },
    cityName: {
        fontSize: responsiveFontSize(2.2),
        fontWeight: '600',
        marginLeft: responsiveWidth(2),
        color: '#2D3436',
        flex: 1,
    },
    refreshLocationButton: {
        padding: responsiveWidth(1),
    },
    currentWeather: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: responsiveHeight(2),
    },
    weatherIcon: {
        marginRight: responsiveWidth(5),
    },
    temperatureContainer: {
        flex: 1,
    },
    temperature: {
        fontSize: responsiveFontSize(5),
        fontWeight: 'bold',
        color: '#2D3436',
    },
    weatherCondition: {
        fontSize: responsiveFontSize(2.2),
        fontWeight: '600',
        color: '#4c669f',
        marginTop: responsiveHeight(0.5),
    },
    weatherDescription: {
        fontSize: responsiveFontSize(1.8),
        color: '#636E72',
        textTransform: 'capitalize',
    },
    weatherDetails: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        marginVertical: responsiveHeight(2),
        paddingVertical: responsiveHeight(1.5),
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.8)',
    },
    detailItem: {
        alignItems: 'center',
    },
    detailText: {
        fontSize: responsiveFontSize(2.2),
        fontWeight: 'bold',
        color: '#2D3436',
        marginTop: responsiveHeight(0.5),
    },
    detailLabel: {
        fontSize: responsiveFontSize(1.6),
        color: '#636E72',
        marginTop: responsiveHeight(0.3),
    },
    forecastTitle: {
        fontSize: responsiveFontSize(2.2),
        fontWeight: 'bold',
        color: '#2D3436',
        marginBottom: responsiveHeight(1.5),
    },
    noForecastText: {
        textAlign: 'center',
        color: '#636E72',
        marginVertical: responsiveHeight(2),
        fontSize: responsiveFontSize(1.8),
    },
    forecastContainer: {
        marginHorizontal: -responsiveWidth(1.5),
    },
    forecastContentContainer: {
        paddingHorizontal: responsiveWidth(1),
    },
    forecastDay: {
        alignItems: 'center',
        padding: responsiveWidth(3),
        marginHorizontal: responsiveWidth(1.5),
        borderRadius: 16,
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        minWidth: responsiveWidth(22),
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.8)',
    },
    forecastDate: {
        fontSize: responsiveFontSize(1.6),
        fontWeight: '600',
        color: '#2D3436',
        marginBottom: responsiveHeight(1),
        textAlign: 'center',
    },
    forecastIcon: {
        marginBottom: responsiveHeight(1),
    },
    forecastTemps: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        // width: '100%',
        paddingHorizontal: responsiveWidth(1),
    },
    forecastTempHigh: {
        fontSize: responsiveFontSize(1.2),
        fontWeight: 'bold',
        color: '#2D3436',
    },
    forecastTempLow: {
        // fontSize: responsiveFontSize(1.8),
        fontSize: responsiveFontSize(1.2),
        color: '#636E72',
    },
    forecastCondition: {
        fontSize: responsiveFontSize(1.4),
        color: '#636E72',
        marginTop: responsiveHeight(0.5),
        textAlign: 'center',
    },
    newsSection: {
        backgroundColor: 'white',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: responsiveWidth(5),
        minHeight: responsiveHeight(40),
        borderTopWidth: 2,
        borderLeftWidth: 1,
        borderRightWidth: 1,
        borderColor: 'rgba(0, 0, 0, 0.05)',
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: responsiveHeight(2),
    },
    sectionTitle: {
        fontSize: responsiveFontSize(2.2),
        fontWeight: 'bold',
        color: '#2D3436',
        flex: 1,
    },
    newsCountBadge: {
        backgroundColor: '#4c669f',
        borderRadius: 12,
        paddingHorizontal: responsiveWidth(2),
        paddingVertical: responsiveHeight(0.5),
    },
    newsCount: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: responsiveFontSize(1.6),
    },
    newsItem: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F8F9FA',
        borderRadius: 12,
        padding: responsiveWidth(3),
        marginBottom: responsiveHeight(1.5),
        borderWidth: 1,
        borderLeftWidth: 5,
        borderLeftColor: "#9999ff",
        borderColor: '#E9ECEF',
        shadowColor: '#000',
        shadowOffset: {
            width: 0,
            height: 1,
        },
        shadowOpacity: 0.1,
        shadowRadius: 3,
        elevation: 2,
    },
    newsImage: {
        width: responsiveWidth(20),
        height: responsiveWidth(20),
        borderRadius: 8,
        marginRight: responsiveWidth(3),
    },
    newsImagePlaceholder: {
        backgroundColor: '#f0f0f0',
        justifyContent: 'center',
        alignItems: 'center',
    },
    newsContent: {
        flex: 1,
        marginRight: responsiveWidth(2),
    },
    newsTitle: {
        fontSize: responsiveFontSize(1.9),
        fontWeight: 'bold',
        color: '#2D3436',
        marginBottom: responsiveHeight(0.5),
    },
    newsDescription: {
        fontSize: responsiveFontSize(1.7),
        color: '#636E72',
        marginBottom: responsiveHeight(0.8),
        lineHeight: responsiveHeight(2.2),
    },
    newsFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    newsSource: {
        fontSize: responsiveFontSize(1.5),
        color: '#4c669f',
        fontWeight: '600',
    },
    newsDate: {
        fontSize: responsiveFontSize(1.5),
        color: '#636E72',
    },
    newsArrow: {
        alignSelf: 'center',
    },
    noNewsContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: responsiveHeight(5),
    },
    noNewsText: {
        fontSize: responsiveFontSize(1.9),
        color: '#636E72',
        marginTop: responsiveHeight(1.5),
    },
    noNewsSubtext: {
        fontSize: responsiveFontSize(1.7),
        color: '#BBB',
        marginTop: responsiveHeight(0.5),
    },
    skeletonContainer: {
        padding: responsiveWidth(5),
    },
    skeletonHeader: {
        height: responsiveHeight(4),
        width: responsiveWidth(50),
        backgroundColor: '#E0E0E0',
        borderRadius: 8,
        marginBottom: responsiveHeight(3),
    },
    skeletonWeather: {
        padding: responsiveWidth(5),
        backgroundColor: '#E0E0E0',
        borderRadius: 16,
        marginBottom: responsiveHeight(3),
    },
    skeletonTemp: {
        height: responsiveHeight(6),
        width: responsiveWidth(30),
        backgroundColor: '#C0C0C0',
        borderRadius: 8,
        marginBottom: responsiveHeight(1.5),
    },
    skeletonCondition: {
        height: responsiveHeight(2.5),
        width: responsiveWidth(20),
        backgroundColor: '#C0C0C0',
        borderRadius: 8,
    },
    skeletonForecast: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: responsiveHeight(3),
    },
    skeletonForecastItem: {
        height: responsiveHeight(12),
        width: responsiveWidth(18),
        backgroundColor: '#E0E0E0',
        borderRadius: 12,
    },
    skeletonNews: {
        marginTop: responsiveHeight(3),
    },
    skeletonNewsItem: {
        height: responsiveHeight(12),
        backgroundColor: '#E0E0E0',
        borderRadius: 12,
        marginBottom: responsiveHeight(1.5),
    },
});

export default HomeScreen;