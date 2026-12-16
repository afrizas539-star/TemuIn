import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';

import { AdminCameraPicker } from '@/components/AdminCameraPicker';
import { AdminShell } from '@/components/AdminShell';
import { ApiErrorMessage } from '@/components/ApiErrorMessage';
import { ItemCard } from '@/components/ItemCard';
import { CAMPUS_CATEGORIES, STATUS_COLORS } from '@/constants/initialData';
import { AppRadius, Spacing, Typography } from '@/constants/theme';
import { useAppPreferences } from '@/context/AppPreferencesContext';
import { useAuth } from '@/context/AuthContext';
import { useCampusData } from '@/context/CampusDataContext';
import { useTheme } from '@/hooks/use-theme';
import { deletePhotoFromStorage, isSupabaseStorageUrl } from '@/services/supabase/storageService';
import { CampusItem, ItemStatus } from '@/types';

const LOST_STATUSES: ItemStatus[] = [
  'DALAM PENCARIAN',
  'BARANG DITEMUKAN',
  'SELESAI',
];

const FOUND_STATUSES: ItemStatus[] = [
  'TERSEDIA',
  'DIAMBIL / SELESAI',
];

const ALL_STATUS_FILTERS: string[] = [
  'Semua Status',
  'TERSEDIA',
  'DALAM PENCARIAN',
  'BARANG DITEMUKAN',
  'DIAMBIL / SELESAI',
  'SELESAI',
];

export default function AdminItemsScreen() {
  const router = useRouter();
  const palette = useTheme();
  const { resolvedTheme } = useAppPreferences();
  const { width } = useWindowDimensions();
  const { isAdminAuthenticated, role, isLoadingAuth } = useAuth();
  const { items, updateItemStatus, updateItem, deleteItem, refreshData } = useCampusData();

  useEffect(() => {
    if (!isLoadingAuth && !isAdminAuthenticated) {
      if (role === 'student') {
        Alert.alert('Akses Ditolak', 'Mahasiswa tidak memiliki izin mengakses panel pengelolaan barang.');
        router.replace('/home');
      } else {
        router.replace('/login');
      }
    }
  }, [isAdminAuthenticated, role, isLoadingAuth, router]);

  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState<'all' | 'found' | 'lost'>('all');
  const [selectedCat, setSelectedCat] = useState('Semua');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState('Semua Status');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);

  const [selectedItemForStatus, setSelectedItemForStatus] = useState<CampusItem | null>(null);
  const [selectedItemForPhoto, setSelectedItemForPhoto] = useState<CampusItem | null>(null);

  // Edit Item Modal state
  const [editingItem, setEditingItem] = useState<CampusItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState(CAMPUS_CATEGORIES[1]);
  const [editLocation, setEditLocation] = useState('');
  const [editFaculty, setEditFaculty] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editReporter, setEditReporter] = useState('');
  const [editValidationError, setEditValidationError] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const isWideGrid = width >= 960;

  const filteredItems = items.filter((item) => {
    const matchType = selectedType === 'all' || item.type === selectedType;
    const matchCat = selectedCat === 'Semua' || item.category === selectedCat;
    const matchStatus =
      selectedStatusFilter === 'Semua Status' || item.status === selectedStatusFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.reporter.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);
    return matchType && matchCat && matchStatus && matchSearch;
  });

  const handleRefresh = () => {
    setIsRefreshing(true);
    setActionError(null);
    refreshData()
      .catch((err) => setActionError(err))
      .finally(() => setIsRefreshing(false));
  };

  const handleApplyStatusChange = async (newStatus: ItemStatus) => {
    if (!selectedItemForStatus) return;
    try {
      setActionError(null);
      await updateItemStatus(selectedItemForStatus.id, newStatus);
      setSelectedItemForStatus(null);
      Alert.alert('Sukses', `Status barang diubah menjadi: ${newStatus}`);
    } catch (err) {
      setActionError(err);
    }
  };

  const openEditModal = (item: CampusItem) => {
    setEditingItem(item);
    setEditTitle(item.title);
    setEditCategory(item.category);
    setEditLocation(item.location);
    setEditFaculty(item.faculty || '');
    setEditDescription(item.description);
    setEditReporter(item.reporter || '');
    setEditValidationError('');
  };

  const handleSaveEdit = async () => {
    if (!editingItem) return;
    if (!editTitle.trim()) {
      setEditValidationError('Nama barang wajib diisi.');
      return;
    }
    if (!editLocation.trim()) {
      setEditValidationError('Lokasi kejadian wajib diisi.');
      return;
    }
    if (!editDescription.trim()) {
      setEditValidationError('Deskripsi barang wajib diisi.');
      return;
    }

    try {
      setIsSavingEdit(true);
      setEditValidationError('');
      await updateItem(editingItem.id, {
        title: editTitle.trim(),
        category: editCategory,
        location: editLocation.trim(),
        faculty: editFaculty.trim() || undefined,
        description: editDescription.trim(),
        reporter: editReporter.trim() || editingItem.reporter,
      });
      setEditingItem(null);
      Alert.alert('Tersimpan', 'Perubahan data barang berhasil disimpan.');
    } catch (err) {
      setEditValidationError(
        err instanceof Error ? err.message : 'Gagal menyimpan perubahan data.'
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDeleteItem = (item: CampusItem) => {
    Alert.alert(
      'Hapus Barang',
      `Hapus "${item.title}" secara permanen dari katalog kampus?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              setActionError(null);
              await deleteItem(item.id);
              if (editingItem?.id === item.id) {
                setEditingItem(null);
              }
              if (item.image && isSupabaseStorageUrl(item.image)) {
                deletePhotoFromStorage(item.image).catch(() => {});
              }
            } catch (err) {
              setActionError(err);
            }
          },
        },
      ]
    );
  };

  const resetAllFilters = () => {
    setSearch('');
    setSelectedType('all');
    setSelectedCat('Semua');
    setSelectedStatusFilter('Semua Status');
  };

  if (isLoadingAuth || !isAdminAuthenticated) {
    return <View style={{ flex: 1, backgroundColor: palette.background }} />;
  }

  return (
    <AdminShell
      activeTab="items"
      title="Data Barang"
      subtitle={`Menampilkan ${filteredItems.length} dari ${items.length} barang`}
      rightAction={
        <TouchableOpacity
          style={[styles.headerAddBtn, { backgroundColor: palette.primary }]}
          onPress={() => router.push('/admin/create')}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={16} color={palette.onPrimary} />
          <Text style={[styles.headerAddBtnText, { color: palette.onPrimary }]}>
            Input
          </Text>
        </TouchableOpacity>
      }
    >
      <StatusBar style={resolvedTheme === 'dark' ? 'light' : 'dark'} />

      {/* Filter & Search Section */}
      <View
        style={[
          styles.filterSection,
          {
            backgroundColor: palette.surface,
            borderBottomColor: palette.border,
          },
        ]}
      >
        <View style={styles.searchAndTypeRow}>
          <View
            style={[
              styles.searchBar,
              {
                backgroundColor: palette.background,
                borderColor: palette.border,
              },
            ]}
          >
            <Ionicons name="search-outline" size={18} color={palette.textSecondary} />
            <TextInput
              style={[styles.searchInput, { color: palette.text }]}
              placeholder="Cari nama barang, lokasi, kategori, pelapor..."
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

          <View
            style={[
              styles.typeSwitchGroup,
              {
                backgroundColor: palette.background,
                borderColor: palette.border,
              },
            ]}
          >
            {(
              [
                { key: 'all', label: 'Semua' },
                { key: 'found', label: 'Temuan' },
                { key: 'lost', label: 'Hilang' },
              ] as const
            ).map((opt) => {
              const active = selectedType === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.typeSwitchBtn,
                    active && { backgroundColor: palette.primary },
                  ]}
                  onPress={() => setSelectedType(opt.key)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.typeSwitchText,
                      { color: active ? palette.onPrimary : palette.textSecondary },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Category Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollRow}
        >
          {CAMPUS_CATEGORIES.map((cat) => {
            const isSelected = selectedCat === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: isSelected ? palette.primaryLight : palette.background,
                    borderColor: isSelected ? palette.primary : palette.border,
                  },
                ]}
                onPress={() => setSelectedCat(cat)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    { color: isSelected ? palette.primary : palette.textSecondary },
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Status Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterScrollRow}
        >
          {ALL_STATUS_FILTERS.map((st) => {
            const isSelected = selectedStatusFilter === st;
            return (
              <TouchableOpacity
                key={st}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: isSelected ? palette.primary : palette.surface,
                    borderColor: isSelected ? palette.primary : palette.border,
                  },
                ]}
                onPress={() => setSelectedStatusFilter(st)}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    { color: isSelected ? palette.onPrimary : palette.textSecondary },
                  ]}
                >
                  {st}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Error feedback */}
      {actionError ? (
        <View style={{ paddingHorizontal: Spacing.three, paddingTop: Spacing.two }}>
          <ApiErrorMessage
            error={actionError}
            onRetry={handleRefresh}
            onDismiss={() => setActionError(null)}
          />
        </View>
      ) : null}

      {/* Items List / Grid */}
      <FlatList
        key={isWideGrid ? 'grid-2' : 'list-1'}
        data={filteredItems}
        numColumns={isWideGrid ? 2 : 1}
        columnWrapperStyle={isWideGrid ? styles.gridRow : undefined}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={palette.primary}
            colors={[palette.primary]}
          />
        }
        renderItem={({ item }) => (
          <View
            style={[
              styles.cardContainer,
              isWideGrid && { flex: 1 },
            ]}
          >
            <ItemCard item={item} isAdmin />

            <View
              style={[
                styles.cardAdminControls,
                {
                  backgroundColor: palette.surface,
                  borderColor: palette.border,
                },
              ]}
            >
              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  {
                    backgroundColor: palette.background,
                    borderColor: palette.border,
                  },
                ]}
                onPress={() => openEditModal(item)}
                activeOpacity={0.8}
              >
                <Ionicons name="create-outline" size={14} color={palette.text} />
                <Text style={[styles.actionBtnText, { color: palette.text }]}>Edit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  {
                    backgroundColor: palette.primaryLight,
                    borderColor: palette.border,
                  },
                ]}
                onPress={() => setSelectedItemForStatus(item)}
                activeOpacity={0.8}
              >
                <Ionicons name="swap-horizontal-outline" size={14} color={palette.primary} />
                <Text style={[styles.actionBtnText, { color: palette.primary }]}>
                  Status
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.actionBtn,
                  {
                    backgroundColor: palette.background,
                    borderColor: palette.border,
                  },
                ]}
                onPress={() => setSelectedItemForPhoto(item)}
                activeOpacity={0.8}
              >
                <Ionicons name="camera-outline" size={14} color={palette.primary} />
                <Text style={[styles.actionBtnText, { color: palette.primary }]}>
                  Foto
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.deleteBtn,
                  {
                    backgroundColor: palette.dangerLight,
                    borderColor: palette.danger,
                  },
                ]}
                onPress={() => handleDeleteItem(item)}
                activeOpacity={0.8}
              >
                <Ionicons name="trash-outline" size={14} color={palette.danger} />
                <Text style={[styles.actionBtnText, { color: palette.danger }]}>
                  Hapus
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View
            style={[
              styles.emptyContainer,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <Ionicons name="cube-outline" size={40} color={palette.textMuted} />
            <Text style={[styles.emptyTitle, { color: palette.text }]}>
              Tidak ada barang yang cocok
            </Text>
            <Text style={[styles.emptySubtitle, { color: palette.textSecondary }]}>
              Coba ubah filter kategori, status, atau kata kunci pencarian.
            </Text>
            {(search ||
              selectedType !== 'all' ||
              selectedCat !== 'Semua' ||
              selectedStatusFilter !== 'Semua Status') && (
              <TouchableOpacity
                style={[
                  styles.resetFilterBtn,
                  {
                    backgroundColor: palette.primaryLight,
                    borderColor: palette.primary,
                  },
                ]}
                onPress={resetAllFilters}
              >
                <Text style={[styles.resetFilterText, { color: palette.primary }]}>
                  Atur Ulang Filter
                </Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />

      {/* Modal Edit Data Barang */}
      <Modal
        visible={editingItem !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setEditingItem(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[styles.modalOverlay, { backgroundColor: palette.overlay }]}
        >
          <View
            style={[
              styles.modalDialog,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            {editingItem && (
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modalTitle, { color: palette.text }]}>
                      Edit Data Barang
                    </Text>
                    <Text style={[styles.modalItemTitle, { color: palette.textSecondary }]} numberOfLines={1}>
                      {editingItem.title}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setEditingItem(null)}
                    style={{ padding: Spacing.one }}
                  >
                    <Ionicons name="close" size={22} color={palette.text} />
                  </TouchableOpacity>
                </View>

                {editValidationError ? (
                  <View
                    style={[
                      styles.inlineErrorBox,
                      {
                        backgroundColor: palette.dangerLight,
                        borderColor: palette.danger,
                      },
                    ]}
                  >
                    <Ionicons name="alert-circle-outline" size={16} color={palette.danger} />
                    <Text style={[styles.inlineErrorText, { color: palette.danger }]}>
                      {editValidationError}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.editFieldGroup}>
                  <Text style={[styles.editLabel, { color: palette.text }]}>Nama Barang *</Text>
                  <TextInput
                    style={[
                      styles.editInput,
                      {
                        backgroundColor: palette.background,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={editTitle}
                    onChangeText={setEditTitle}
                    placeholder="Nama barang"
                    placeholderTextColor={palette.textMuted}
                  />
                </View>

                <View style={styles.editFieldGroup}>
                  <Text style={[styles.editLabel, { color: palette.text }]}>Kategori</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    <View style={styles.editCatRow}>
                      {CAMPUS_CATEGORIES.filter((c) => c !== 'Semua').map((cat) => {
                        const selected = editCategory === cat;
                        return (
                          <TouchableOpacity
                            key={cat}
                            style={[
                              styles.filterChip,
                              {
                                backgroundColor: selected ? palette.primary : palette.background,
                                borderColor: selected ? palette.primary : palette.border,
                              },
                            ]}
                            onPress={() => setEditCategory(cat)}
                          >
                            <Text
                              style={[
                                styles.filterChipText,
                                { color: selected ? palette.onPrimary : palette.textSecondary },
                              ]}
                            >
                              {cat}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </ScrollView>
                </View>

                <View style={styles.editFieldGroup}>
                  <Text style={[styles.editLabel, { color: palette.text }]}>Lokasi *</Text>
                  <TextInput
                    style={[
                      styles.editInput,
                      {
                        backgroundColor: palette.background,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={editLocation}
                    onChangeText={setEditLocation}
                    placeholder="Lokasi ditemukan / hilang"
                    placeholderTextColor={palette.textMuted}
                  />
                </View>

                <View style={styles.editFieldGroup}>
                  <Text style={[styles.editLabel, { color: palette.text }]}>
                    Fakultas / Unit (Opsional)
                  </Text>
                  <TextInput
                    style={[
                      styles.editInput,
                      {
                        backgroundColor: palette.background,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={editFaculty}
                    onChangeText={setEditFaculty}
                    placeholder="Contoh: Fakultas Teknik, GKB 3"
                    placeholderTextColor={palette.textMuted}
                  />
                </View>

                <View style={styles.editFieldGroup}>
                  <Text style={[styles.editLabel, { color: palette.text }]}>
                    Petugas / Pelapor
                  </Text>
                  <TextInput
                    style={[
                      styles.editInput,
                      {
                        backgroundColor: palette.background,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={editReporter}
                    onChangeText={setEditReporter}
                    placeholder="Nama petugas atau pelapor"
                    placeholderTextColor={palette.textMuted}
                  />
                </View>

                <View style={styles.editFieldGroup}>
                  <Text style={[styles.editLabel, { color: palette.text }]}>Deskripsi *</Text>
                  <TextInput
                    style={[
                      styles.editInput,
                      styles.editTextArea,
                      {
                        backgroundColor: palette.background,
                        borderColor: palette.border,
                        color: palette.text,
                      },
                    ]}
                    value={editDescription}
                    onChangeText={setEditDescription}
                    placeholder="Ciri fisik atau kondisi barang"
                    placeholderTextColor={palette.textMuted}
                    multiline
                    numberOfLines={4}
                  />
                </View>

                {/* Distinct Simpan, Batal, and Hapus buttons */}
                <View style={styles.editActionsRow}>
                  <TouchableOpacity
                    style={[
                      styles.editDeleteActionBtn,
                      {
                        backgroundColor: palette.dangerLight,
                        borderColor: palette.danger,
                      },
                    ]}
                    onPress={() => handleDeleteItem(editingItem)}
                    disabled={isSavingEdit}
                  >
                    <Ionicons name="trash-outline" size={16} color={palette.danger} />
                    <Text style={[styles.editActionText, { color: palette.danger }]}>
                      Hapus
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.editRightActions}>
                    <TouchableOpacity
                      style={[
                        styles.editCancelBtn,
                        {
                          backgroundColor: palette.background,
                          borderColor: palette.border,
                        },
                      ]}
                      onPress={() => setEditingItem(null)}
                      disabled={isSavingEdit}
                    >
                      <Text style={[styles.editActionText, { color: palette.textSecondary }]}>
                        Batal
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.editSaveBtn,
                        { backgroundColor: palette.primary },
                        isSavingEdit && { opacity: 0.65 },
                      ]}
                      onPress={handleSaveEdit}
                      disabled={isSavingEdit}
                    >
                      <Text style={[styles.editActionText, { color: palette.onPrimary }]}>
                        {isSavingEdit ? 'Menyimpan...' : 'Simpan'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </ScrollView>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Modal Ubah Status */}
      <Modal
        visible={selectedItemForStatus !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedItemForStatus(null)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: palette.overlay }]}>
          <View
            style={[
              styles.modalDialog,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            {selectedItemForStatus && (
              <>
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modalTitle, { color: palette.text }]}>
                      Ubah Status Barang
                    </Text>
                    <Text
                      style={[styles.modalItemTitle, { color: palette.textSecondary }]}
                      numberOfLines={1}
                    >
                      {selectedItemForStatus.title}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setSelectedItemForStatus(null)}
                    style={{ padding: Spacing.one }}
                  >
                    <Ionicons name="close" size={22} color={palette.text} />
                  </TouchableOpacity>
                </View>

                <Text style={[styles.modalDesc, { color: palette.textSecondary }]}>
                  Pilih status baru. Perubahan langsung tampil di katalog mahasiswa.
                </Text>

                {(selectedItemForStatus.type === 'lost'
                  ? LOST_STATUSES
                  : FOUND_STATUSES
                ).map((st) => {
                  const isCurrent = selectedItemForStatus.status === st;
                  const dotColor = STATUS_COLORS[st]?.text || palette.primary;
                  return (
                    <TouchableOpacity
                      key={st}
                      style={[
                        styles.statusOptionBtn,
                        {
                          backgroundColor: isCurrent ? palette.primaryLight : palette.background,
                          borderColor: isCurrent ? palette.primary : palette.border,
                        },
                      ]}
                      onPress={() => handleApplyStatusChange(st)}
                    >
                      <View style={[styles.statusOptionDot, { backgroundColor: dotColor }]} />
                      <Text
                        style={[
                          styles.statusOptionBtnText,
                          { color: isCurrent ? palette.primary : palette.text },
                        ]}
                      >
                        {st}
                      </Text>
                      {isCurrent && (
                        <Ionicons name="checkmark-circle" size={18} color={palette.primary} />
                      )}
                    </TouchableOpacity>
                  );
                })}

                <TouchableOpacity
                  style={[
                    styles.modalCancelFullBtn,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.border,
                    },
                  ]}
                  onPress={() => setSelectedItemForStatus(null)}
                >
                  <Text style={[styles.editActionText, { color: palette.textSecondary }]}>
                    Batal
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Modal Perbarui Foto Barang */}
      <Modal
        visible={selectedItemForPhoto !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedItemForPhoto(null)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: palette.overlay }]}>
          <View
            style={[
              styles.modalDialog,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            {selectedItemForPhoto && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.modalTitle, { color: palette.text }]}>
                      Perbarui Foto Barang
                    </Text>
                    <Text
                      style={[styles.modalItemTitle, { color: palette.textSecondary }]}
                      numberOfLines={1}
                    >
                      {selectedItemForPhoto.title}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setSelectedItemForPhoto(null)}
                    style={{ padding: Spacing.one }}
                  >
                    <Ionicons name="close" size={22} color={palette.text} />
                  </TouchableOpacity>
                </View>

                <Text style={[styles.modalDesc, { color: palette.textSecondary }]}>
                  Ambil foto kondisi fisik barang dengan kamera atau pilih dari galeri.
                </Text>

                <AdminCameraPicker
                  imageUri={selectedItemForPhoto.image}
                  onImageUploaded={async (newUrl) => {
                    try {
                      const oldUrl = selectedItemForPhoto.image;
                      await updateItem(selectedItemForPhoto.id, { image: newUrl });
                      if (oldUrl && oldUrl !== newUrl && isSupabaseStorageUrl(oldUrl)) {
                        deletePhotoFromStorage(oldUrl).catch(() => {});
                      }
                      setSelectedItemForPhoto(null);
                      Alert.alert('Sukses', 'Foto barang berhasil diperbarui.');
                    } catch (err) {
                      setActionError(err);
                    }
                  }}
                  onImageRemoved={async () => {
                    try {
                      const oldUrl = selectedItemForPhoto.image;
                      const fallbackPlaceholder =
                        selectedItemForPhoto.type === 'found'
                          ? 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?q=80&w=600&auto=format&fit=crop'
                          : 'https://images.unsplash.com/photo-1594980596870-8aa52a78d8cd?q=80&w=600&auto=format&fit=crop';
                      await updateItem(selectedItemForPhoto.id, {
                        image: fallbackPlaceholder,
                      });
                      if (oldUrl && isSupabaseStorageUrl(oldUrl)) {
                        deletePhotoFromStorage(oldUrl).catch(() => {});
                      }
                      setSelectedItemForPhoto(null);
                      Alert.alert('Info', 'Foto barang diganti gambar default.');
                    } catch (err) {
                      setActionError(err);
                    }
                  }}
                  title="Kamera & Foto Barang"
                  subtitle="Ambil foto fisik barang atau pilih dari galeri"
                  storageFolder={
                    selectedItemForPhoto.type === 'found' ? 'items/found' : 'items/lost'
                  }
                />

                <TouchableOpacity
                  style={[
                    styles.modalCancelFullBtn,
                    {
                      backgroundColor: palette.background,
                      borderColor: palette.border,
                      marginTop: Spacing.three,
                    },
                  ]}
                  onPress={() => setSelectedItemForPhoto(null)}
                >
                  <Text style={[styles.editActionText, { color: palette.textSecondary }]}>
                    Tutup
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </AdminShell>
  );
}

const styles = StyleSheet.create({
  headerAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: AppRadius.small,
  },
  headerAddBtnText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  filterSection: {
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.three,
    borderBottomWidth: 1,
    gap: Spacing.two,
  },
  searchAndTypeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    alignItems: 'center',
  },
  searchBar: {
    flex: 1,
    minWidth: 220,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: AppRadius.small,
    paddingHorizontal: Spacing.three,
    height: 44,
    borderWidth: 1,
    gap: Spacing.two,
  },
  searchInput: {
    flex: 1,
    fontSize: Typography.size.body,
    fontWeight: '500',
  },
  typeSwitchGroup: {
    flexDirection: 'row',
    borderRadius: AppRadius.small,
    borderWidth: 1,
    padding: 3,
    gap: 3,
  },
  typeSwitchBtn: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 6,
    borderRadius: AppRadius.small,
  },
  typeSwitchText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  filterScrollRow: {
    gap: Spacing.one,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 6,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: Typography.size.caption,
    fontWeight: '600',
  },
  listContent: {
    padding: Spacing.three,
    paddingBottom: Spacing.five,
  },
  gridRow: {
    gap: Spacing.three,
  },
  cardContainer: {
    marginBottom: Spacing.three,
  },
  cardAdminControls: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.one,
    marginTop: Spacing.one,
    padding: Spacing.two,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  actionBtn: {
    flex: 1,
    minWidth: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.two,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    gap: 5,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    gap: 5,
  },
  actionBtnText: {
    fontSize: Typography.size.caption,
    fontWeight: '700',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.five,
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    marginTop: Spacing.four,
  },
  emptyTitle: {
    fontSize: Typography.size.subtitle,
    fontWeight: '700',
    marginTop: Spacing.three,
  },
  emptySubtitle: {
    fontSize: Typography.size.body,
    marginTop: Spacing.one,
    textAlign: 'center',
  },
  resetFilterBtn: {
    marginTop: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  resetFilterText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.three,
  },
  modalDialog: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '90%',
    borderRadius: AppRadius.medium,
    borderWidth: 1,
    padding: Spacing.four,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.two,
  },
  modalTitle: {
    fontSize: Typography.size.title,
    fontWeight: '700',
  },
  modalItemTitle: {
    fontSize: Typography.size.body,
    fontWeight: '500',
    marginTop: 2,
  },
  modalDesc: {
    fontSize: Typography.size.body,
    lineHeight: Typography.lineHeight.body,
    marginBottom: Spacing.three,
  },
  inlineErrorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.two,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    marginBottom: Spacing.three,
  },
  inlineErrorText: {
    flex: 1,
    fontSize: Typography.size.body,
    fontWeight: '600',
  },
  editFieldGroup: {
    marginBottom: Spacing.three,
  },
  editLabel: {
    fontSize: Typography.size.body,
    fontWeight: '600',
    marginBottom: 6,
  },
  editInput: {
    borderRadius: AppRadius.small,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    fontSize: Typography.size.body,
  },
  editTextArea: {
    height: 96,
    textAlignVertical: 'top',
  },
  editCatRow: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  editActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.two,
    gap: Spacing.two,
  },
  editRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  editDeleteActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  editCancelBtn: {
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
    borderRadius: AppRadius.small,
    borderWidth: 1,
  },
  editSaveBtn: {
    paddingHorizontal: Spacing.four,
    paddingVertical: 10,
    borderRadius: AppRadius.small,
  },
  editActionText: {
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  statusOptionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.three,
    borderRadius: AppRadius.small,
    marginBottom: Spacing.two,
    borderWidth: 1,
    gap: Spacing.two,
  },
  statusOptionDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusOptionBtnText: {
    flex: 1,
    fontSize: Typography.size.body,
    fontWeight: '700',
  },
  modalCancelFullBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: AppRadius.small,
    borderWidth: 1,
    marginTop: Spacing.one,
  },
});
