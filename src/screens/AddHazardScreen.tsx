import React, { useState, useEffect } from 'react';
import { View, ScrollView, StyleSheet, Alert, Image } from 'react-native';
import { 
  TextInput, 
  Button, 
  useTheme, 
  HelperText,
  SegmentedButtons,
  Card,
  Title,
  Paragraph,
  Chip,
  Surface,
  Menu,
  Divider
} from 'react-native-paper';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';

import { RootStackParamList } from '../navigation/AppNavigator';
import { DatabaseService } from '../services/DatabaseService';
import { NotificationService } from '../services/NotificationService';
import { useApp } from '../context/AppContext';
import { Hazard, HazardCategory, RiskLevel, FlightPhase } from '../types';

type NavigationProp = StackNavigationProp<RootStackParamList, 'AddHazard'>;
type RouteProp = RouteProp<RootStackParamList, 'AddHazard'>;

const hazardCategories: HazardCategory[] = [
  'Flight Operations',
  'Maintenance',
  'Ground Operations',
  'Weather',
  'Human Factors',
  'Security',
  'Other'
];

const riskLevels: RiskLevel[] = ['Low', 'Medium', 'High', 'Critical'];

const flightPhases: FlightPhase[] = [
  'Pre-flight',
  'Taxi',
  'Takeoff',
  'Climb',
  'Cruise',
  'Descent',
  'Approach',
  'Landing',
  'Post-flight'
];

const AddHazardScreen: React.FC = () => {
  const theme = useTheme();
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<RouteProp>();
  const { state } = useApp();
  
  const isEditing = !!route.params?.hazardId;
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'Flight Operations' as HazardCategory,
    riskLevel: 'Medium' as RiskLevel,
    location: '',
    aircraftType: '',
    flightPhase: undefined as FlightPhase | undefined,
    weatherConditions: '',
    tags: [] as string[],
    photos: [] as string[],
  });
  
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<string>('');
  const [categoryMenuVisible, setCategoryMenuVisible] = useState(false);
  const [flightPhaseMenuVisible, setFlightPhaseMenuVisible] = useState(false);
  const [aircraftMenuVisible, setAircraftMenuVisible] = useState(false);
  const [tagInput, setTagInput] = useState('');

  useEffect(() => {
    if (isEditing) {
      loadHazard();
    }
    getCurrentLocation();
  }, []);

  const loadHazard = async () => {
    try {
      if (route.params?.hazardId) {
        const hazard = await DatabaseService.getHazardById(route.params.hazardId);
        if (hazard) {
          setFormData({
            title: hazard.title,
            description: hazard.description,
            category: hazard.category,
            riskLevel: hazard.riskLevel,
            location: hazard.location || '',
            aircraftType: hazard.aircraftType || '',
            flightPhase: hazard.flightPhase,
            weatherConditions: hazard.weatherConditions || '',
            tags: hazard.tags || [],
            photos: hazard.photos || [],
          });
        }
      }
    } catch (error) {
      console.error('Failed to load hazard:', error);
      Alert.alert('Error', 'Failed to load hazard details');
    }
  };

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        return;
      }

      const location = await Location.getCurrentPositionAsync({});
      const address = await Location.reverseGeocodeAsync({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });

      if (address && address.length > 0) {
        const addr = address[0];
        const locationString = [addr.street, addr.city, addr.region]
          .filter(Boolean)
          .join(', ');
        setCurrentLocation(locationString);
        if (!isEditing && !formData.location) {
          setFormData(prev => ({ ...prev, location: locationString }));
        }
      }
    } catch (error) {
      console.error('Failed to get location:', error);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Description is required';
    }

    if (formData.description.length < 10) {
      newErrors.description = 'Description must be at least 10 characters';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) {
      return;
    }

    setSaving(true);
    try {
      const hazardData: Omit<Hazard, 'id'> = {
        ...formData,
        status: 'Open',
        reportedBy: state.user?.name || 'Unknown User',
        reportedDate: new Date(),
        tags: formData.tags.filter(Boolean),
      };

      if (isEditing && route.params?.hazardId) {
        await DatabaseService.updateHazard(route.params.hazardId, hazardData);
        Alert.alert('Success', 'Hazard updated successfully');
      } else {
        const hazardId = await DatabaseService.createHazard(hazardData);
        
        // Send notification for high-risk hazards
        if (formData.riskLevel === 'High' || formData.riskLevel === 'Critical') {
          await NotificationService.sendHazardAlert(
            hazardId,
            formData.title,
            formData.riskLevel
          );
        }
        
        Alert.alert('Success', 'Hazard reported successfully');
      }

      navigation.goBack();
    } catch (error) {
      console.error('Failed to save hazard:', error);
      Alert.alert('Error', 'Failed to save hazard');
    } finally {
      setSaving(false);
    }
  };

  const handleAddPhoto = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant camera roll permissions to add photos');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setFormData(prev => ({
        ...prev,
        photos: [...prev.photos, result.assets[0].uri]
      }));
    }
  };

  const handleTakePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please grant camera permissions to take photos');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setFormData(prev => ({
        ...prev,
        photos: [...prev.photos, result.assets[0].uri]
      }));
    }
  };

  const handleAddTag = () => {
    if (tagInput.trim() && !formData.tags.includes(tagInput.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, tagInput.trim()]
      }));
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleRemovePhoto = (photoToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      photos: prev.photos.filter(photo => photo !== photoToRemove)
    }));
  };

  const getRiskColor = (risk: RiskLevel) => {
    switch (risk) {
      case 'Critical': return theme.colors.riskCritical;
      case 'High': return theme.colors.riskHigh;
      case 'Medium': return theme.colors.riskMedium;
      case 'Low': return theme.colors.riskLow;
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} keyboardShouldPersistTaps="handled">
        {/* Basic Information */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Basic Information</Title>
            
            <TextInput
              mode="outlined"
              label="Hazard Title *"
              value={formData.title}
              onChangeText={(text) => setFormData(prev => ({ ...prev, title: text }))}
              error={!!errors.title}
              style={styles.input}
              placeholder="Brief, descriptive title"
            />
            <HelperText type="error" visible={!!errors.title}>
              {errors.title}
            </HelperText>

            <TextInput
              mode="outlined"
              label="Description *"
              value={formData.description}
              onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
              multiline
              numberOfLines={4}
              error={!!errors.description}
              style={styles.input}
              placeholder="Detailed description of the hazard, including what happened, when, and any contributing factors"
            />
            <HelperText type="error" visible={!!errors.description}>
              {errors.description}
            </HelperText>
          </Card.Content>
        </Card>

        {/* Classification */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Classification</Title>
            
            <Menu
              visible={categoryMenuVisible}
              onDismiss={() => setCategoryMenuVisible(false)}
              anchor={
                <Button
                  mode="outlined"
                  onPress={() => setCategoryMenuVisible(true)}
                  contentStyle={styles.menuButton}
                >
                  Category: {formData.category}
                </Button>
              }
            >
              {hazardCategories.map((category) => (
                <Menu.Item
                  key={category}
                  onPress={() => {
                    setFormData(prev => ({ ...prev, category }));
                    setCategoryMenuVisible(false);
                  }}
                  title={category}
                />
              ))}
            </Menu>

            <View style={styles.riskSection}>
              <Paragraph style={styles.sectionLabel}>Risk Level</Paragraph>
              <SegmentedButtons
                value={formData.riskLevel}
                onValueChange={(value) => setFormData(prev => ({ ...prev, riskLevel: value as RiskLevel }))}
                buttons={riskLevels.map((level) => ({
                  value: level,
                  label: level,
                  style: formData.riskLevel === level ? 
                    { backgroundColor: getRiskColor(level) + '20' } : undefined
                }))}
              />
            </View>
          </Card.Content>
        </Card>

        {/* Location & Context */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Location & Context</Title>
            
            <TextInput
              mode="outlined"
              label="Location"
              value={formData.location}
              onChangeText={(text) => setFormData(prev => ({ ...prev, location: text }))}
              style={styles.input}
              placeholder={currentLocation || "Where did this occur?"}
              right={
                <TextInput.Icon 
                  icon="crosshairs-gps" 
                  onPress={() => setFormData(prev => ({ ...prev, location: currentLocation }))}
                />
              }
            />

            <Menu
              visible={aircraftMenuVisible}
              onDismiss={() => setAircraftMenuVisible(false)}
              anchor={
                <Button
                  mode="outlined"
                  onPress={() => setAircraftMenuVisible(true)}
                  contentStyle={styles.menuButton}
                >
                  Aircraft: {formData.aircraftType || 'Not specified'}
                </Button>
              }
            >
              {state.settings.aircraftTypes.map((type) => (
                <Menu.Item
                  key={type}
                  onPress={() => {
                    setFormData(prev => ({ ...prev, aircraftType: type }));
                    setAircraftMenuVisible(false);
                  }}
                  title={type}
                />
              ))}
              <Divider />
              <Menu.Item
                onPress={() => {
                  setFormData(prev => ({ ...prev, aircraftType: '' }));
                  setAircraftMenuVisible(false);
                }}
                title="Not specified"
              />
            </Menu>

            <Menu
              visible={flightPhaseMenuVisible}
              onDismiss={() => setFlightPhaseMenuVisible(false)}
              anchor={
                <Button
                  mode="outlined"
                  onPress={() => setFlightPhaseMenuVisible(true)}
                  contentStyle={styles.menuButton}
                >
                  Flight Phase: {formData.flightPhase || 'Not specified'}
                </Button>
              }
            >
              {flightPhases.map((phase) => (
                <Menu.Item
                  key={phase}
                  onPress={() => {
                    setFormData(prev => ({ ...prev, flightPhase: phase }));
                    setFlightPhaseMenuVisible(false);
                  }}
                  title={phase}
                />
              ))}
              <Divider />
              <Menu.Item
                onPress={() => {
                  setFormData(prev => ({ ...prev, flightPhase: undefined }));
                  setFlightPhaseMenuVisible(false);
                }}
                title="Not specified"
              />
            </Menu>

            <TextInput
              mode="outlined"
              label="Weather Conditions"
              value={formData.weatherConditions}
              onChangeText={(text) => setFormData(prev => ({ ...prev, weatherConditions: text }))}
              style={styles.input}
              placeholder="Weather at time of incident"
            />
          </Card.Content>
        </Card>

        {/* Tags */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Tags</Title>
            <Paragraph style={styles.sectionDescription}>
              Add tags to help categorize and search for this hazard
            </Paragraph>
            
            <View style={styles.tagInputContainer}>
              <TextInput
                mode="outlined"
                label="Add Tag"
                value={tagInput}
                onChangeText={setTagInput}
                style={styles.tagInput}
                placeholder="Enter a tag"
                onSubmitEditing={handleAddTag}
              />
              <Button mode="contained" onPress={handleAddTag} style={styles.addTagButton}>
                Add
              </Button>
            </View>

            {formData.tags.length > 0 && (
              <View style={styles.tagsContainer}>
                {formData.tags.map((tag, index) => (
                  <Chip
                    key={index}
                    onClose={() => handleRemoveTag(tag)}
                    style={styles.tag}
                  >
                    {tag}
                  </Chip>
                ))}
              </View>
            )}
          </Card.Content>
        </Card>

        {/* Photos */}
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title>Photos</Title>
            <Paragraph style={styles.sectionDescription}>
              Add photos to document the hazard (optional)
            </Paragraph>
            
            <View style={styles.photoButtons}>
              <Button
                mode="outlined"
                onPress={handleTakePhoto}
                icon="camera"
                style={styles.photoButton}
              >
                Take Photo
              </Button>
              <Button
                mode="outlined"
                onPress={handleAddPhoto}
                icon="image"
                style={styles.photoButton}
              >
                Choose Photo
              </Button>
            </View>

            {formData.photos.length > 0 && (
              <View style={styles.photosContainer}>
                {formData.photos.map((photo, index) => (
                  <View key={index} style={styles.photoContainer}>
                    <Image source={{ uri: photo }} style={styles.photo} />
                    <Button
                      mode="text"
                      onPress={() => handleRemovePhoto(photo)}
                      icon="close"
                      compact
                      style={styles.removePhotoButton}
                    >
                      Remove
                    </Button>
                  </View>
                ))}
              </View>
            )}
          </Card.Content>
        </Card>
      </ScrollView>

      {/* Save Button */}
      <Surface style={styles.bottomBar}>
        <Button
          mode="contained"
          onPress={handleSave}
          loading={saving}
          disabled={saving}
          style={styles.saveButton}
          contentStyle={styles.saveButtonContent}
        >
          {isEditing ? 'Update Hazard' : 'Report Hazard'}
        </Button>
      </Surface>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  sectionCard: {
    margin: 16,
    marginBottom: 8,
  },
  sectionLabel: {
    marginBottom: 8,
    fontWeight: '600',
  },
  sectionDescription: {
    marginBottom: 12,
    opacity: 0.7,
  },
  input: {
    marginBottom: 8,
  },
  menuButton: {
    justifyContent: 'flex-start',
    paddingHorizontal: 12,
    marginBottom: 8,
  },
  riskSection: {
    marginTop: 16,
  },
  tagInputContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  tagInput: {
    flex: 1,
  },
  addTagButton: {
    alignSelf: 'flex-end',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    marginBottom: 4,
  },
  photoButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  photoButton: {
    flex: 1,
  },
  photosContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photoContainer: {
    alignItems: 'center',
  },
  photo: {
    width: 100,
    height: 100,
    borderRadius: 8,
    marginBottom: 4,
  },
  removePhotoButton: {
    minWidth: 100,
  },
  bottomBar: {
    padding: 16,
    elevation: 8,
  },
  saveButton: {
    marginHorizontal: 0,
  },
  saveButtonContent: {
    paddingVertical: 8,
  },
});

export default AddHazardScreen;