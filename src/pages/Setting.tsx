import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useDispatch, useSelector } from 'react-redux';
import { setTempUnit, setNewsCategories } from '../redux/weatherSlice';
import LinearGradient from 'react-native-linear-gradient';
import { RootState } from '../redux/store';

const { width, height } = Dimensions.get('window');

const Setting = ({ navigation }: any) => {
  const dispatch = useDispatch();
  const { tempUnit, newsCategories } = useSelector((store: RootState) => store.weather);
  
  const [localTempUnit, setLocalTempUnit] = useState(tempUnit);
  const [localNewsCategories, setLocalNewsCategories] = useState(newsCategories);

  useEffect(() => {
    setLocalTempUnit(tempUnit);
    setLocalNewsCategories(newsCategories);
  }, [tempUnit, newsCategories]);

  const handleSaveSettings = () => {
    dispatch(setTempUnit(localTempUnit));
    dispatch(setNewsCategories(localNewsCategories));
    
    Alert.alert(
      "Settings Saved",
      "Your preferences have been updated successfully.",
      [{ text: "OK", onPress: () => navigation.goBack() }]
    );
  };

  const toggleTempUnit = () => {
    const newUnit = localTempUnit === 'celsius' ? 'fahrenheit' : 'celsius';
    setLocalTempUnit(newUnit);
  };

  const toggleNewsCategory = (category: string) => {
    setLocalNewsCategories(prev => ({
      ...prev,
      [category]: !prev[category]
    }));
  };

  const resetToDefaults = () => {
    Alert.alert(
      "Reset Settings",
      "Are you sure you want to reset all settings to default?",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Reset", 
          onPress: () => {
            setLocalTempUnit('celsius');
            setLocalNewsCategories({
              general: true,
              technology: true,
              science: true,
              business: false,
              health: false,
              sports: false,
              entertainment: false,
            });
          } 
        }
      ]
    );
  };

  const categoryLabels: { [key: string]: string } = {
    general: "General",
    technology: "Technology",
    science: "Science",
    business: "Business",
    health: "Health",
    sports: "Sports",
    entertainment: "Entertainment"
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <LinearGradient
        colors={['#4c669f', '#3b5998', '#192f6a']}
        style={styles.background}
      />
      
      <LinearGradient
        colors={['rgba(76, 102, 159, 0.8)', 'rgba(59, 89, 152, 0.8)']}
        style={styles.header}
      >
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Icon name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings</Text>
        <TouchableOpacity onPress={handleSaveSettings} style={styles.saveButton}>
          <Text style={styles.saveButtonText}>Save</Text>
        </TouchableOpacity>
      </LinearGradient>
      
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Temperature Unit</Text>
          <View style={styles.settingCard}>
            <View style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Icon name="device-thermostat" size={20} color="#4c669f" />
                <Text style={styles.settingLabel}>Use Fahrenheit</Text>
              </View>
              <Switch
                value={localTempUnit === 'fahrenheit'}
                onValueChange={toggleTempUnit}
                trackColor={{ false: '#767577', true: '#81b0ff' }}
                thumbColor={localTempUnit === 'fahrenheit' ? '#4c669f' : '#f4f3f4'}
              />
            </View>
            <Text style={styles.settingDescription}>
              Current setting: {localTempUnit === 'celsius' ? 'Celsius' : 'Fahrenheit'}
            </Text>
          </View>
        </View>
        
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>News Categories</Text>
          <Text style={styles.sectionSubtitle}>Select categories you're interested in</Text>
          
          <View style={styles.settingCard}>
            {Object.entries(localNewsCategories).map(([category, enabled]) => (
              <View key={category} style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Icon 
                    name={enabled ? "check-box" : "check-box-outline-blank"} 
                    size={20} 
                    color={enabled ? "#4c669f" : "#ccc"} 
                  />
                  <Text style={[styles.settingLabel, !enabled && styles.disabledLabel]}>
                    {categoryLabels[category]}
                  </Text>
                </View>
                <Switch
                  value={enabled}
                  onValueChange={() => toggleNewsCategory(category)}
                  trackColor={{ false: '#767577', true: '#81b0ff' }}
                  thumbColor={enabled ? '#4c669f' : '#f4f3f4'}
                />
              </View>
            ))}
          </View>
        </View>
        
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Icon name="info" size={20} color="#4c669f" />
              <Text style={styles.infoText}>Weather News App v1.0</Text>
            </View>
            <View style={styles.infoRow}>
              <Icon name="person" size={20} color="#4c669f" />
              <Text style={styles.infoText}>Developed by Musku Nishitha</Text>
            </View>
            <View style={styles.infoRow}>
              <Icon name="email" size={20} color="#4c669f" />
              <Text style={styles.infoText}>admin@i2global.in</Text>
            </View>
          </View>
          
          <Text style={styles.appDescription}>
            This app filters news based on current weather conditions to provide a personalized experience.
            When it's cold, you'll see more serious news; when it's hot, news about concerning topics;
            and when it's pleasant, you'll get uplifting stories.
          </Text>
        </View>
        
        <TouchableOpacity 
          style={styles.resetButton}
          onPress={resetToDefaults}
        >
          <Text style={styles.resetButtonText}>Reset to Default Settings</Text>
        </TouchableOpacity>
      </ScrollView>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 50,
    backgroundColor: 'transparent',
  },
  backButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  saveButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 12,
  },
  settingCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingLabel: {
    fontSize: 16,
    color: '#2D3436',
    marginLeft: 12,
  },
  disabledLabel: {
    color: '#999',
  },
  settingDescription: {
    fontSize: 14,
    color: '#636E72',
    marginTop: 8,
    fontStyle: 'italic',
  },
  infoCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  infoText: {
    fontSize: 16,
    color: '#2D3436',
    marginLeft: 12,
  },
  appDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 20,
    textAlign: 'justify',
  },
  resetButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 40,
  },
  resetButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});

export default Setting;