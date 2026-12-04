import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../contexts/AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { AnimalService, Animal } from '../services/AnimalService';
import { ImageService } from '../services/ImageService';

export default function ProfileScreen() {
  const navigation = useNavigation();
  const { user, profile, signOut, updateProfile } = useAuth();
  const { language, setLanguage } = useLanguage();

  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [loadingAnimals, setLoadingAnimals] = useState(true);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');

  useEffect(() => {
    if (profile) {
      setName(profile.full_name || '');
      setPhone(profile.phone || '');
      setCity(profile.city || '');
      setState(profile.state || '');
    }
    loadAnimals();
  }, [profile]);

  const loadAnimals = async () => {
    setLoadingAnimals(true);
    try {
      const { data, error } = await AnimalService.getMyAnimals();
      if (!error && data) {
        setAnimals(data);
      }
    } catch (err) {
      console.error('Failed to load animals:', err);
    } finally {
      setLoadingAnimals(false);
    }
  };

  const pickAvatar = async () => {
    if (!isEditing) return;
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Please allow access to your photo library.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets && result.assets.length > 0 && result.assets[0]) {
      const asset = result.assets[0];
      setSaving(true);
      try {
        if (!user?.id) throw new Error('Not logged in');
        const upload = await ImageService.uploadUserAvatar(
          user.id,
          asset.uri,
          `avatar-${Date.now()}.jpg`
        );
        if (upload.error) throw upload.error;
        if (!upload.url) throw new Error('Upload failed');
        const { error } = await updateProfile({ avatar_url: upload.url });
        if (error) throw error;
      } catch (err: any) {
        Alert.alert('Error', err.message || 'Failed to upload photo');
      } finally {
        setSaving(false);
      }
    }
  };

  const handleSaveProfile = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Name is required');
      return;
    }
    setSaving(true);
    try {
      const { error } = await updateProfile({
        full_name: name.trim(),
        phone: phone.trim() || null,
        city: city.trim() || null,
        state: state.trim() || null,
      });
      if (error) throw error;
      setIsEditing(false);
      Alert.alert('Success', 'Profile updated successfully.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
            } catch (error) {
              Alert.alert('Error', 'Failed to sign out. Please try again.');
            }
          },
        },
      ]
    );
  };

  const displayName = profile?.full_name || user?.email?.split('@')[0] || 'User';
  const displayEmail = user?.email || profile?.email || '';
  const avatarUri = profile?.avatar_url || null;

  return (
    <View style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Profile Header */}
        <View style={styles.header}>
          <View style={styles.profileHeader}>
            <TouchableOpacity onPress={pickAvatar}>
              <View style={styles.avatarContainer}>
                {avatarUri ? (
                  <Image source={{ uri: avatarUri }} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatar, styles.avatarPlaceholder]}>
                    <Ionicons name="person" size={40} color="#9ca3af" />
                  </View>
                )}
                {isEditing && (
                  <View style={styles.cameraIcon}>
                    <Ionicons name="camera" size={14} color="#fff" />
                  </View>
                )}
              </View>
            </TouchableOpacity>

            <View style={styles.userInfo}>
              {isEditing ? (
                <TextInput
                  style={[styles.userName, styles.input]}
                  value={name}
                  onChangeText={setName}
                  placeholder="Full Name"
                />
              ) : (
                <Text style={styles.userName}>{displayName}</Text>
              )}
              <Text style={styles.userEmail}>{displayEmail}</Text>
              <Text style={styles.userRole}>
                {profile?.role === 'vet' ? 'Veterinarian' : profile?.role === 'admin' ? 'Administrator' : 'Animal Owner'}
              </Text>

              <View style={styles.statsContainer}>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>{animals.length}</Text>
                  <Text style={styles.statLabel}>
                    {language === 'hi' ? 'पशु' : language === 'cg' ? 'पशु' : 'Animals'}
                  </Text>
                </View>
              </View>
            </View>
          </View>

          <View style={styles.actionButtons}>
            {isEditing ? (
              <>
                <TouchableOpacity
                  style={[styles.actionButton, styles.cancelButton]}
                  onPress={() => {
                    setIsEditing(false);
                    if (profile) {
                      setName(profile.full_name || '');
                      setPhone(profile.phone || '');
                      setCity(profile.city || '');
                      setState(profile.state || '');
                    }
                  }}
                  disabled={saving}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.saveButton]}
                  onPress={handleSaveProfile}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.saveButtonText}>Save</Text>
                  )}
                </TouchableOpacity>
              </>
            ) : (
              <TouchableOpacity style={styles.editButton} onPress={() => setIsEditing(true)}>
                <Ionicons name="create-outline" size={16} color="#4f46e5" />
                <Text style={styles.editButtonText}>Edit Profile</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Contact Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {language === 'hi' ? 'संपर्क जानकारी' : language === 'cg' ? 'संपर्क जानकारी' : 'Contact Information'}
          </Text>
          <View style={styles.infoItem}>
            <Ionicons name="mail" size={18} color="#6b7280" style={styles.infoIcon} />
            <Text style={styles.infoText}>{displayEmail}</Text>
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="call" size={18} color="#6b7280" style={styles.infoIcon} />
            {isEditing ? (
              <TextInput
                style={[styles.infoText, styles.input]}
                value={phone}
                onChangeText={setPhone}
                placeholder="Phone Number"
                keyboardType="phone-pad"
              />
            ) : (
              <Text style={styles.infoText}>{phone || 'Not set'}</Text>
            )}
          </View>
          <View style={styles.infoItem}>
            <Ionicons name="location" size={18} color="#6b7280" style={styles.infoIcon} />
            {isEditing ? (
              <View style={{ flex: 1, flexDirection: 'row', gap: 8 }}>
                <TextInput
                  style={[styles.infoText, styles.input, { flex: 1 }]}
                  value={city}
                  onChangeText={setCity}
                  placeholder="City"
                />
                <TextInput
                  style={[styles.infoText, styles.input, { flex: 1 }]}
                  value={state}
                  onChangeText={setState}
                  placeholder="State"
                />
              </View>
            ) : (
              <Text style={styles.infoText}>
                {[city, state].filter(Boolean).join(', ') || 'Not set'}
              </Text>
            )}
          </View>
        </View>

        {/* My Animals */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              {language === 'hi' ? 'मेरे पशु' : language === 'cg' ? 'मोर पशु' : 'My Animals'}
            </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Animals' as never)}>
              <Ionicons name="add-circle" size={24} color="#4f46e5" />
            </TouchableOpacity>
          </View>

          {loadingAnimals ? (
            <ActivityIndicator size="small" color="#4f46e5" style={{ marginVertical: 16 }} />
          ) : animals.length > 0 ? (
            <View style={styles.animalsList}>
              {animals.map((animal) => (
                <TouchableOpacity
                  key={animal.id}
                  style={styles.animalCard}
                  onPress={() => navigation.navigate('Animals' as never, { screen: 'AnimalProfile', params: { animalId: animal.id } } as never)}
                >
                  {animal.profile_image ? (
                    <Image source={{ uri: animal.profile_image }} style={styles.animalImage} />
                  ) : (
                    <View style={[styles.animalImage, styles.animalImagePlaceholder]}>
                      <Ionicons name="paw" size={24} color="#9ca3af" />
                    </View>
                  )}
                  <View style={styles.animalInfo}>
                    <Text style={styles.animalName}>{animal.name}</Text>
                    <Text style={styles.animalMeta}>
                      {[animal.species, animal.breed].filter(Boolean).join(' • ') || 'Animal'}
                    </Text>
                    {animal.health_status && (
                      <Text style={styles.animalHealth}>{animal.health_status}</Text>
                    )}
                  </View>
                  <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="paw-outline" size={40} color="#d1d5db" />
              <Text style={styles.emptyText}>
                {language === 'hi' ? 'कोई पशु नहीं जोड़ा' : language === 'cg' ? 'कोई पशु ना जोड़े' : 'No animals added yet'}
              </Text>
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => navigation.navigate('Animals' as never, { screen: 'AddEditAnimal' } as never)}
              >
                <Ionicons name="add" size={18} color="#fff" />
                <Text style={styles.addButtonText}>
                  {language === 'hi' ? 'पशु जोड़ें' : language === 'cg' ? 'पशु जोड़ब' : 'Add Animal'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {language === 'hi' ? 'सेटिंग्स' : language === 'cg' ? 'सेटिंग' : 'Settings'}
          </Text>
          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => {
              if (language === 'en') setLanguage('hi');
              else if (language === 'hi') setLanguage('cg');
              else setLanguage('en');
            }}
          >
            <View style={styles.settingLeft}>
              <View style={styles.settingIcon}>
                <Ionicons name="language" size={20} color="#4f46e5" />
              </View>
              <View>
                <Text style={styles.settingTitle}>
                  {language === 'hi' ? 'भाषा' : language === 'cg' ? 'भाषा' : 'Language'}
                </Text>
                <Text style={styles.settingSubtitle}>
                  {language === 'hi' ? 'हिंदी' : language === 'cg' ? 'छत्तीसगढ़ी' : 'English'}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#9ca3af" />
          </TouchableOpacity>
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out" size={20} color="#ef4444" />
          <Text style={styles.logoutButtonText}>
            {language === 'hi' ? 'लॉग आउट' : language === 'cg' ? 'लॉग आउट' : 'Log Out'}
          </Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.versionText}>Vet Welfare App v1.0.0</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: {
    backgroundColor: '#fff',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  profileHeader: { flexDirection: 'row', marginBottom: 16 },
  avatarContainer: { position: 'relative', marginRight: 16 },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 3,
    borderColor: '#e5e7eb',
  },
  avatarPlaceholder: {
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#4f46e5',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userInfo: { flex: 1, justifyContent: 'center' },
  userName: { fontSize: 20, fontWeight: '700', color: '#111827' },
  userEmail: { fontSize: 14, color: '#6b7280', marginTop: 2 },
  userRole: { fontSize: 12, color: '#4f46e5', fontWeight: '600', marginTop: 2, textTransform: 'capitalize' },
  statsContainer: { flexDirection: 'row', marginTop: 10 },
  statItem: { alignItems: 'center', marginRight: 20 },
  statNumber: { fontSize: 18, fontWeight: '700', color: '#111827' },
  statLabel: { fontSize: 11, color: '#6b7280' },
  actionButtons: { flexDirection: 'row', justifyContent: 'flex-end' },
  actionButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginLeft: 8,
  },
  saveButton: { backgroundColor: '#4f46e5' },
  cancelButton: { backgroundColor: '#f3f4f6' },
  saveButtonText: { color: '#fff', fontWeight: '600' },
  cancelButtonText: { color: '#374151', fontWeight: '600' },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eef2ff',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  editButtonText: { color: '#4f46e5', fontWeight: '600', marginLeft: 6, fontSize: 14 },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    fontSize: 15,
    color: '#111827',
    backgroundColor: '#fff',
  },
  section: {
    backgroundColor: '#fff',
    margin: 16,
    marginBottom: 0,
    borderRadius: 12,
    padding: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 8 },
  infoItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  infoIcon: { marginRight: 12 },
  infoText: { fontSize: 14, color: '#374151', flex: 1 },
  animalsList: { marginTop: 4 },
  animalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  animalImage: { width: 48, height: 48, borderRadius: 24, marginRight: 12 },
  animalImagePlaceholder: { backgroundColor: '#f3f4f6', justifyContent: 'center', alignItems: 'center' },
  animalInfo: { flex: 1 },
  animalName: { fontSize: 15, fontWeight: '600', color: '#111827' },
  animalMeta: { fontSize: 12, color: '#6b7280', marginTop: 2, textTransform: 'capitalize' },
  animalHealth: { fontSize: 11, color: '#10b981', marginTop: 2, textTransform: 'capitalize' },
  emptyContainer: { alignItems: 'center', paddingVertical: 20 },
  emptyText: { fontSize: 14, color: '#9ca3af', marginTop: 8, marginBottom: 12 },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4f46e5',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  addButtonText: { color: '#fff', fontWeight: '600', marginLeft: 6, fontSize: 14 },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  settingLeft: { flexDirection: 'row', alignItems: 'center' },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#eef2ff',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingTitle: { fontSize: 15, fontWeight: '500', color: '#111827' },
  settingSubtitle: { fontSize: 12, color: '#6b7280', marginTop: 1 },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    margin: 16,
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  logoutButtonText: { color: '#ef4444', fontWeight: '600', marginLeft: 8, fontSize: 15 },
  footer: { alignItems: 'center', paddingBottom: 30 },
  versionText: { fontSize: 12, color: '#9ca3af' },
});
