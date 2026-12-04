import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../contexts/LanguageContext';
import { GaushalaService, Gaushala } from '../services/GaushalaService';

export default function GaushalaScreen() {
  const { language } = useLanguage();
  const [gaushalas, setGaushalas] = useState<Gaushala[]>([]);
  const [filtered, setFiltered] = useState<Gaushala[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selected, setSelected] = useState<Gaushala | null>(null);

  const loadGaushalas = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await GaushalaService.getGaushalas();
      if (result.error) {
        setError(result.error.message);
      } else {
        setGaushalas(result.data || []);
        setFiltered(result.data || []);
      }
    } catch (err) {
      setError('Failed to load gaushalas');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadGaushalas();
  }, [loadGaushalas]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setFiltered(gaushalas);
      return;
    }
    const q = searchQuery.toLowerCase();
    setFiltered(
      gaushalas.filter(
        (g) =>
          g.name.toLowerCase().includes(q) ||
          (g.name_local || '').toLowerCase().includes(q) ||
          (g.address || '').toLowerCase().includes(q) ||
          (g.district || '').toLowerCase().includes(q)
      )
    );
  }, [searchQuery, gaushalas]);

  const handleCall = (phone: string | null) => {
    if (!phone) return;
    Linking.openURL(`tel:${phone}`).catch(() =>
      Alert.alert('Error', 'Could not open dialer')
    );
  };

  const handleDirections = (g: Gaushala) => {
    if (g.latitude && g.longitude) {
      Linking.openURL(
        `https://www.google.com/maps/search/?api=1&query=${g.latitude},${g.longitude}`
      ).catch(() => Alert.alert('Error', 'Could not open maps'));
    } else if (g.address) {
      Linking.openURL(
        `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(g.address)}`
      ).catch(() => Alert.alert('Error', 'Could not open maps'));
    }
  };

  const renderCard = (g: Gaushala) => (
    <TouchableOpacity key={g.id} style={styles.card} onPress={() => setSelected(g)}>
      <View style={styles.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{g.name_local || g.name}</Text>
          {g.name_local && g.name_local !== g.name && (
            <Text style={styles.cardSubtitle}>{g.name}</Text>
          )}
        </View>
        {g.verified && (
          <View style={styles.verifiedBadge}>
            <Ionicons name="checkmark-circle" size={16} color="#10b981" />
            <Text style={styles.verifiedText}>Verified</Text>
          </View>
        )}
      </View>

      {g.address && (
        <View style={styles.infoRow}>
          <Ionicons name="location" size={16} color="#6b7280" />
          <Text style={styles.infoText} numberOfLines={1}>
            {[g.address, g.district].filter(Boolean).join(', ')}
          </Text>
        </View>
      )}

      <View style={styles.badgeRow}>
        {g.accepts_donations && (
          <View style={styles.badge}>
            <Ionicons name="heart" size={12} color="#4f46e5" />
            <Text style={styles.badgeText}>
              {language === 'hi' ? 'दान' : language === 'cg' ? 'दान' : 'Donations'}
            </Text>
          </View>
        )}
        {g.offers_adoption && (
          <View style={styles.badge}>
            <Ionicons name="paw" size={12} color="#10b981" />
            <Text style={styles.badgeText}>
              {language === 'hi' ? 'गोद' : language === 'cg' ? 'गोद' : 'Adoption'}
            </Text>
          </View>
        )}
        {g.capacity != null && (
          <View style={styles.badge}>
            <Ionicons name="people" size={12} color="#6b7280" />
            <Text style={styles.badgeText}>
              {g.current_count ?? 0}/{g.capacity}
            </Text>
          </View>
        )}
      </View>

      {g.phone && (
        <TouchableOpacity style={styles.callButton} onPress={() => handleCall(g.phone)}>
          <Ionicons name="call" size={18} color="#fff" />
          <Text style={styles.callButtonText}>{g.phone}</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#4f46e5" />
        <Text style={styles.loadingText}>
          {language === 'hi' ? 'लोड हो रहा है...' : language === 'cg' ? 'लोड होरहा है...' : 'Loading...'}
        </Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle" size={48} color="#ef4444" />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.retryButton} onPress={loadGaushalas}>
          <Text style={styles.retryButtonText}>
            {language === 'hi' ? 'पुनः कोशिश करें' : language === 'cg' ? 'फेर कोशिश करें' : 'Retry'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {language === 'hi' ? 'गौशाला निर्देशिका' : language === 'cg' ? 'गौशाला निर्देशिका' : 'Gaushala Directory'}
        </Text>
        <Text style={styles.subtitle}>
          {language === 'hi'
            ? 'नजदीकी गौशाला खोजें'
            : language === 'cg'
            ? 'नजिक के गौशाला खोजब'
            : 'Find cow shelters near you'}
        </Text>
      </View>

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#9ca3af" style={{ marginRight: 8 }} />
        <TextInput
          style={styles.searchInput}
          placeholder={
            language === 'hi'
              ? 'गौशाला, जिला या पता खोजें...'
              : language === 'cg'
              ? 'गौशाला, जिला या ठिकाना खोजब...'
              : 'Search gaushala, district or address...'
          }
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholderTextColor="#9ca3af"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color="#9ca3af" />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView style={styles.content}>
        {filtered.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="business-outline" size={64} color="#d1d5db" />
            <Text style={styles.emptyText}>
              {searchQuery
                ? (language === 'hi' ? 'कोई परिणाम नहीं' : language === 'cg' ? 'कोई नतीजा नाहीं' : 'No results found')
                : (language === 'hi' ? 'कोई गौशाला पंजीकृत नहीं' : language === 'cg' ? 'कोई गौशाला पंजीकृत नाहीं' : 'No gaushalas registered yet')}
            </Text>
          </View>
        ) : (
          filtered.map(renderCard)
        )}
      </ScrollView>

      {/* Detail Modal */}
      {selected && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{selected.name_local || selected.name}</Text>
              <TouchableOpacity onPress={() => setSelected(null)}>
                <Ionicons name="close" size={24} color="#111827" />
              </TouchableOpacity>
            </View>

            <ScrollView>
              {selected.address && (
                <View style={styles.detailRow}>
                  <Ionicons name="location" size={18} color="#6b7280" />
                  <Text style={styles.detailText}>
                    {[selected.address, selected.district, selected.state].filter(Boolean).join(', ')}
                  </Text>
                </View>
              )}
              {selected.phone && (
                <View style={styles.detailRow}>
                  <Ionicons name="call" size={18} color="#6b7280" />
                  <Text style={styles.detailText}>{selected.phone}</Text>
                </View>
              )}
              {selected.email && (
                <View style={styles.detailRow}>
                  <Ionicons name="mail" size={18} color="#6b7280" />
                  <Text style={styles.detailText}>{selected.email}</Text>
                </View>
              )}
              {selected.capacity != null && (
                <View style={styles.detailRow}>
                  <Ionicons name="people" size={18} color="#6b7280" />
                  <Text style={styles.detailText}>
                    {selected.current_count ?? 0} / {selected.capacity} animals
                  </Text>
                </View>
              )}

              <View style={styles.modalButtons}>
                {selected.phone && (
                  <TouchableOpacity
                    style={styles.modalButton}
                    onPress={() => handleCall(selected.phone)}
                  >
                    <Ionicons name="call" size={18} color="#fff" />
                    <Text style={styles.modalButtonText}>Call</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  style={[styles.modalButton, { backgroundColor: '#10b981' }]}
                  onPress={() => handleDirections(selected)}
                >
                  <Ionicons name="navigate" size={18} color="#fff" />
                  <Text style={styles.modalButtonText}>Directions</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f9fafb' },
  header: { padding: 16, paddingBottom: 8 },
  title: { fontSize: 26, fontWeight: '700', color: '#111827' },
  subtitle: { fontSize: 14, color: '#6b7280', marginTop: 4 },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 16,
    marginTop: 8,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 15, color: '#111827' },
  content: { flex: 1, paddingHorizontal: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: '600', color: '#111827' },
  cardSubtitle: { fontSize: 12, color: '#6b7280', marginTop: 2 },
  verifiedBadge: { flexDirection: 'row', alignItems: 'center' },
  verifiedText: { fontSize: 12, color: '#10b981', marginLeft: 4, fontWeight: '500' },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  infoText: { fontSize: 13, color: '#6b7280', marginLeft: 6, flex: 1 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: { fontSize: 11, color: '#374151', marginLeft: 4 },
  callButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4f46e5',
    paddingVertical: 10,
    borderRadius: 8,
    marginTop: 12,
  },
  callButtonText: { color: '#fff', fontWeight: '600', marginLeft: 8, fontSize: 14 },
  emptyContainer: { alignItems: 'center', paddingVertical: 60 },
  emptyText: { fontSize: 15, color: '#9ca3af', marginTop: 12, textAlign: 'center' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 12, fontSize: 14, color: '#6b7280' },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 32 },
  errorText: { marginTop: 12, fontSize: 14, color: '#ef4444', textAlign: 'center' },
  retryButton: {
    marginTop: 16,
    backgroundColor: '#4f46e5',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: { color: '#fff', fontWeight: '600' },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#111827', flex: 1 },
  detailRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  detailText: { fontSize: 15, color: '#374151', marginLeft: 12, flex: 1 },
  modalButtons: { flexDirection: 'row', gap: 12, marginTop: 16 },
  modalButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4f46e5',
    paddingVertical: 12,
    borderRadius: 10,
  },
  modalButtonText: { color: '#fff', fontWeight: '600', marginLeft: 8, fontSize: 15 },
});
