import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiErrorMessage } from '@/components/ApiErrorMessage';
import { ItemCard } from '@/components/ItemCard';
import { StudentBottomNav } from '@/components/StudentBottomNav';
import { CAMPUS_CATEGORIES } from '@/constants/initialData';
import { AppRadius, Colors, getHeaderTopPadding, Typography } from '@/constants/theme';
import { useAppPreferences } from '@/context/AppPreferencesContext';
import { useCampusData } from '@/context/CampusDataContext';

import { useAuth } from '@/context/AuthContext';
import { usePerfBeforeMode } from '@/hooks/use-render-count';

export default function ExploreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const { items, refreshData } = useCampusData();
  const {
    preferences,
    resolvedTheme,
    setPreferredFilterType,
    setPreferredCategory,
  } = useAppPreferences();
  const palette = Colors[resolvedTheme];

  useEffect(() => {
    if (!isLoadingAuth && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, isLoadingAuth, router]);

  const [search, setSearch] = useState('');
  const [selectedFaculty] = useState('Semua Fakultas');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<unknown>(null);

  const selectedCategory = preferences.preferredCategory;
  const selectedType = preferences.preferredFilterType;

  const handleSelectType = (nextType: 'all' | 'lost' | 'found') => {
    setPreferredFilterType(nextType).catch(() => {});
  };

  const handleSelectCategory = (cat: string) => {
    setPreferredCategory(cat).catch(() => {});
  };

  // Rubrik: Custom Async Function dengan .then(), .catch(), .finally()
  const handleRefresh = () => {
    setIsRefreshing(true);
    setLoadError(null);
    refreshData()
      .then(() => {
        // Data berhasil dimuat ulang
      })
      .catch((err) => {
        setLoadError(err);
      })
      .finally(() => {
        setIsRefreshing(false);
      });
  };

  const beforeMode = usePerfBeforeMode();

  // Optimasi Task 02: useMemo untuk filter katalog pada ExploreScreen
  const filteredItems = useMemo(() => {
    const publicItems = items.filter(
      (item) => item.type === 'found' || item.verificationStatus === 'Disetujui' || !item.verificationStatus
    );
    const q = search.trim().toLowerCase();
    return publicItems.filter((item) => {
      const matchCat = selectedCategory === 'Semua' || item.category === selectedCategory;
      const matchFac =
        selectedFaculty === 'Semua Fakultas' ||
        item.faculty.toLowerCase().includes(selectedFaculty.toLowerCase());
      const matchType = selectedType === 'all' || item.type === selectedType;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.faculty.toLowerCase().includes(q);
      return matchCat && matchFac && matchType && matchSearch;
    });
  }, [items, selectedCategory, selectedFaculty, selectedType, search]);

  const keyExtractor = useCallback((item: (typeof items)[0]) => item.id, []);
  const renderExploreItem = useCallback(
    ({ item }: { item: (typeof items)[0] }) => (
      <View style={styles.cardWrap}>
        <ItemCard item={item} />
      </View>
    ),
    []
  );

  return (
    <View style={[styles.container, { backgroundColor: palette.background }]}>
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />

      {/* Top Header */}
      <View
        style={[
          styles.header,
          {
            backgroundColor: palette.surface,
            borderBottomColor: palette.border,
            paddingTop: getHeaderTopPadding(insets.top),
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: palette.text }]}>Cari & Eksplorasi</Text>
        <Text style={[styles.headerSubtitle, { color: palette.textSecondary }]}>
          Temukan barang hilang atau temuan di Universitas Muhammadiyah Malang
        </Text>

        {/* Search Bar */}
        <View
          style={[
            styles.searchBox,
            { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
          ]}
        >
          <Ionicons name="search" size={18} color={palette.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: palette.text }]}
            placeholder="Cari kata kunci, nama pemilik, lokasi..."
            placeholderTextColor={palette.textMuted}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={palette.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Tipe Pills */}
        <View style={styles.typeFilterRow}>
          <TouchableOpacity
            style={[
              styles.typeBtn,
              {
                backgroundColor:
                  selectedType === 'all' ? palette.primary : palette.surfaceMuted,
                borderColor: selectedType === 'all' ? palette.primary : palette.border,
              },
            ]}
            onPress={() => handleSelectType('all')}
          >
            <Text
              style={[
                styles.typeBtnText,
                { color: selectedType === 'all' ? '#FFFFFF' : palette.textSecondary },
              ]}
            >
              Semua ({items.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.typeBtn,
              {
                backgroundColor:
                  selectedType === 'found' ? palette.primary : palette.surfaceMuted,
                borderColor: selectedType === 'found' ? palette.primary : palette.border,
              },
            ]}
            onPress={() => handleSelectType('found')}
          >
            <Text
              style={[
                styles.typeBtnText,
                { color: selectedType === 'found' ? '#FFFFFF' : palette.textSecondary },
              ]}
            >
              Temuan ({items.filter((i) => i.type === 'found').length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.typeBtn,
              {
                backgroundColor:
                  selectedType === 'lost' ? palette.primary : palette.surfaceMuted,
                borderColor: selectedType === 'lost' ? palette.primary : palette.border,
              },
            ]}
            onPress={() => handleSelectType('lost')}
          >
            <Text
              style={[
                styles.typeBtnText,
                { color: selectedType === 'lost' ? '#FFFFFF' : palette.textSecondary },
              ]}
            >
              Hilang ({items.filter((i) => i.type === 'lost').length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Category Pills */}
      <View
        style={[
          styles.categoryBarWrap,
          { backgroundColor: palette.surface, borderBottomColor: palette.border },
        ]}
      >
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={CAMPUS_CATEGORIES}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.categoryScroll}
          renderItem={({ item: cat }) => {
            const isSelected = selectedCategory === cat;
            return (
              <TouchableOpacity
                style={[
                  styles.catChip,
                  {
                    backgroundColor: isSelected ? palette.primary : palette.surfaceMuted,
                    borderColor: isSelected ? palette.primary : palette.border,
                  },
                ]}
                onPress={() => handleSelectCategory(cat)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.catChipText,
                    { color: isSelected ? '#FFFFFF' : palette.textSecondary },
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Result Counter */}
      <View style={styles.resultsInfoRow}>
        <Text style={[styles.resultsCount, { color: palette.textSecondary }]}>
          Ditemukan{' '}
          <Text style={[styles.resultsBold, { color: palette.text }]}>{filteredItems.length}</Text>{' '}
          laporan
        </Text>
        {(selectedCategory !== 'Semua' || selectedType !== 'all' || search.length > 0) && (
          <TouchableOpacity
            onPress={() => {
              handleSelectCategory('Semua');
              handleSelectType('all');
              setSearch('');
            }}
          >
            <Text style={[styles.resetFilterText, { color: palette.primary }]}>Reset Filter</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Error Message jika pengambilan data gagal */}
      {loadError ? (
        <View style={{ paddingHorizontal: 16 }}>
          <ApiErrorMessage
            error={loadError}
            onRetry={handleRefresh}
            onDismiss={() => setLoadError(null)}
          />
        </View>
      ) : null}

      {/* Items List */}
      <FlatList
        data={filteredItems}
        keyExtractor={beforeMode ? (item) => item.id : keyExtractor}
        initialNumToRender={beforeMode ? 10 : 8}
        maxToRenderPerBatch={beforeMode ? 10 : 6}
        windowSize={beforeMode ? 21 : 5}
        removeClippedSubviews={!beforeMode && Platform.OS === 'android'}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[palette.primary]}
            tintColor={palette.primary}
          />
        }
        renderItem={
          beforeMode
            ? ({ item }) => (
                <View style={styles.cardWrap}>
                  <ItemCard item={item} />
                </View>
              )
            : renderExploreItem
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="folder-open-outline" size={44} color={palette.textMuted} />
            <Text style={[styles.emptyTitle, { color: palette.text }]}>
              Laporan tidak ditemukan
            </Text>
            <Text style={[styles.emptySubtitle, { color: palette.textSecondary }]}>
              Tidak ada data yang cocok dengan kriteria pencarian Anda.
            </Text>
          </View>
        }
      />

      <StudentBottomNav activeTab="explore" />
    </View>
  );
}



const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  header: {
    backgroundColor: Colors.light.surface,
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  headerTitle: {
    fontSize: Typography.size.title,
    fontWeight: '800',
    color: Colors.light.text,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: Typography.size.caption,
    color: Colors.light.textSecondary,
    marginTop: 2,
    marginBottom: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.light.surfaceMuted,
    borderRadius: AppRadius.small,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: 8,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: Colors.light.text,
    paddingVertical: 0,
  },
  typeFilterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typeBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: AppRadius.small,
    backgroundColor: Colors.light.surfaceMuted,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  typeBtnActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  typeBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.textSecondary,
  },
  typeBtnTextActive: {
    color: '#FFFFFF',
  },
  categoryBarWrap: {
    backgroundColor: Colors.light.surface,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  categoryScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: AppRadius.small,
    backgroundColor: Colors.light.surfaceMuted,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  catChipActive: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  catChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.light.textSecondary,
  },
  catChipTextActive: {
    color: '#FFFFFF',
  },
  resultsInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  resultsCount: {
    fontSize: 12,
    color: Colors.light.textSecondary,
  },
  resultsBold: {
    fontWeight: '700',
    color: Colors.light.text,
  },
  resetFilterText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.light.primary,
  },
  listContent: {
    paddingBottom: 24,
  },
  cardWrap: {
    paddingHorizontal: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
    paddingHorizontal: 30,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.light.text,
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.light.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
});