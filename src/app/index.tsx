

import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import {
  addItem,
  deleteItem,
  ItemStatus,
  LostFoundItem,
  subscribeToItems,
  toggleItemStatus,
  updateItem,
} from "../services/itemService";

type FilterOption = "All" | ItemStatus;

export default function HomeScreen() {
  // Cloud data state
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterOption>("All");

  // Modal and form state
  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [contact, setContact] = useState("");
  const [status, setStatus] = useState<ItemStatus>("Lost");
  const [submitting, setSubmitting] = useState(false);

  // Subscribe to real-time Firestore updates
  useEffect(() => {
    const unsubscribe = subscribeToItems(
      (data) => {
        setItems(data);
        setLoading(false);
      },
      (error) => {
        console.error("Firestore Listener Error:", error);
        Alert.alert(
          "Connection Error",
          "Could not sync with Firebase."
        );
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // Filtered list
  const filteredItems = useMemo(() => {
    if (filter === "All") return items;
    return items.filter((item) => item.status === filter);
  }, [items, filter]);

  const lostCount = items.filter(
    (item) => item.status === "Lost"
  ).length;

  const foundCount = items.filter(
    (item) => item.status === "Found"
  ).length;

  // Open create modal
  const openCreateModal = () => {
    setEditingId(null);
    setTitle("");
    setLocation("");
    setContact("");
    setStatus("Lost");
    setModalVisible(true);
  };

  // Open edit modal
  const openEditModal = (item: LostFoundItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setLocation(item.location);
    setContact(item.contact);
    setStatus(item.status);
    setModalVisible(true);
  };

  // Save item
  const handleSave = async () => {
    if (!title.trim() || !location.trim() || !contact.trim()) {
      Alert.alert(
        "Missing Fields",
        "Please fill in all fields before saving."
      );
      return;
    }

    try {
      setSubmitting(true);

      if (editingId) {
        await updateItem(editingId, {
          title,
          location,
          contact,
          status,
        });
      } else {
        await addItem({
          title,
          location,
          contact,
          status,
        });
      }

      setModalVisible(false);
    } catch (error) {
      console.error("Save Error:", error);
      Alert.alert("Error", "Failed to save item to Firebase.");
    } finally {
      setSubmitting(false);
    }
  };

  // Toggle item status
  const handleToggleStatus = async (item: LostFoundItem) => {
    try {
      await toggleItemStatus(item.id, item.status);
    } catch (error) {
      console.error("Toggle Error:", error);
      Alert.alert("Error", "Could not update status.");
    }
  };

  // Delete item with confirmation
  const handleDelete = (item: LostFoundItem) => {
    Alert.alert(
      "Delete Notice",
      `Are you sure you want to delete "${item.title}"?`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteItem(item.id);
            } catch (error) {
              console.error("Delete Error:", error);
              Alert.alert("Error", "Could not delete item.");
            }
          },
        },
      ]
    );
  };

  // Render each item
  const renderItem = ({ item }: { item: LostFoundItem }) => {
    const isLost = item.status === "Lost";

    return (
      <View style={styles.itemCard}>
        <View style={styles.itemHeader}>
          <Text style={styles.itemTitle}>{item.title}</Text>

          <View
            style={[
              styles.statusBadge,
              isLost ? styles.lostBadge : styles.foundBadge,
            ]}
          >
            <Text
              style={[
                styles.statusText,
                isLost ? styles.lostText : styles.foundText,
              ]}
            >
              {item.status}
            </Text>
          </View>
        </View>

        <View style={styles.infoRow}>
          <Ionicons
            name="location-outline"
            size={17}
            color="#8993A4"
          />
          <Text style={styles.infoText}>{item.location}</Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons
            name="call-outline"
            size={16}
            color="#8993A4"
          />
          <Text style={styles.infoText}>{item.contact}</Text>
        </View>

        <View style={styles.cardDivider} />

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.toggleButton}
            onPress={() => handleToggleStatus(item)}
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={16}
              color="#3475D8"
            />
            <Text style={styles.toggleText}>
              Mark as {isLost ? "Found" : "Lost"}
            </Text>
          </TouchableOpacity>

          <View style={styles.rightActions}>
            <TouchableOpacity
              style={styles.editButton}
              onPress={() => openEditModal(item)}
            >
              <Ionicons
                name="create-outline"
                size={19}
                color="#64748B"
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => handleDelete(item)}
            >
              <Ionicons
                name="trash-outline"
                size={19}
                color="#E34D5B"
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

      {/* Dashboard Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>
            Campus Lost & Found
          </Text>
          <Text style={styles.headerSubtitle}>
            Live Cloud Sync via Firebase
          </Text>
        </View>

        <TouchableOpacity
          style={styles.postButton}
          onPress={openCreateModal}
        >
          <Ionicons name="add" size={23} color="#FFFFFF" />
          <Text style={styles.postButtonText}>Post</Text>
        </TouchableOpacity>
      </View>

      {/* Summary Cards */}
      <View style={styles.summaryContainer}>
        <View style={styles.summaryCardLost}>
          <Text style={styles.lostCount}>{lostCount}</Text>
          <Text style={styles.summaryLabel}>Lost Items</Text>
        </View>

        <View style={styles.summaryCardFound}>
          <Text style={styles.foundCount}>{foundCount}</Text>
          <Text style={styles.summaryLabel}>Found Items</Text>
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterContainer}>
        {(["All", "Lost", "Found"] as FilterOption[]).map(
          (option) => (
            <TouchableOpacity
              key={option}
              style={[
                styles.filterButton,
                filter === option && styles.activeFilter,
              ]}
              onPress={() => setFilter(option)}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === option && styles.activeFilterText,
                ]}
              >
                {option}
              </Text>
            </TouchableOpacity>
          )
        )}
      </View>

      {/* Real-time Items List */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.emptySubtitle}>
            Loading items from Firebase...
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredItems}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={
            filteredItems.length === 0
              ? styles.emptyList
              : styles.listContent
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons
                name="cloud-done-outline"
                size={48}
                color="#CBD5E1"
              />
              <Text style={styles.emptyTitle}>
                No items posted yet
              </Text>
              <Text style={styles.emptySubtitle}>
                Tap "+ Post" to add the first notice to Firebase.
              </Text>
            </View>
          }
        />
      )}

      {/* Create / Edit Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingId ? "Edit Notice" : "Post New Notice"}
              </Text>

              <TouchableOpacity
                onPress={() => setModalVisible(false)}
              >
                <Ionicons
                  name="close"
                  size={25}
                  color="#64748B"
                />
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Status</Text>

            <View style={styles.statusSelector}>
              <TouchableOpacity
                style={[
                  styles.statusOption,
                  status === "Lost" && styles.selectedLost,
                ]}
                onPress={() => setStatus("Lost")}
              >
                <Text
                  style={[
                    styles.statusOptionText,
                    status === "Lost" && styles.selectedStatusText,
                  ]}
                >
                  Lost
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.statusOption,
                  status === "Found" && styles.selectedFound,
                ]}
                onPress={() => setStatus("Found")}
              >
                <Text
                  style={[
                    styles.statusOptionText,
                    status === "Found" && styles.selectedStatusText,
                  ]}
                >
                  Found
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.inputLabel}>Item Name</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Enter item name"
              value={title}
              onChangeText={setTitle}
              placeholderTextColor="#94A3B8"
            />

            <Text style={styles.inputLabel}>Location</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Where was it lost or found?"
              value={location}
              onChangeText={setLocation}
              placeholderTextColor="#94A3B8"
            />

            <Text style={styles.inputLabel}>Contact Number</Text>
            <TextInput
              style={styles.textInput}
              placeholder="Enter contact number"
              value={contact}
              onChangeText={setContact}
              keyboardType="phone-pad"
              placeholderTextColor="#94A3B8"
            />

            <TouchableOpacity
              style={[
                styles.saveButton,
                submitting && styles.disabledButton,
              ]}
              onPress={handleSave}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.saveButtonText}>
                  {editingId ? "Update Notice" : "Publish to Cloud"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

// Styles
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingTop: 15,
    paddingBottom: 18,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#182235",
  },
  headerSubtitle: {
    fontSize: 12,
    color: "#8993A4",
    marginTop: 4,
  },
  postButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#2563EB",
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 12,
  },
  postButtonText: {
    color: "#FFFFFF",
    fontWeight: "600",
    marginLeft: 4,
  },
  summaryContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 17,
  },
  summaryCardLost: {
    flex: 1,
    backgroundColor: "#FFF1F1",
    borderRadius: 14,
    padding: 15,
    alignItems: "center",
  },
  summaryCardFound: {
    flex: 1,
    backgroundColor: "#ECFBF2",
    borderRadius: 14,
    padding: 15,
    alignItems: "center",
  },
  lostCount: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#DC2626",
  },
  foundCount: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#16A34A",
  },
  summaryLabel: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 3,
  },
  filterContainer: {
    flexDirection: "row",
    paddingHorizontal: 17,
    gap: 9,
    marginBottom: 14,
  },
  filterButton: {
    backgroundColor: "#E9EEF5",
    paddingHorizontal: 17,
    paddingVertical: 9,
    borderRadius: 22,
  },
  activeFilter: {
    backgroundColor: "#172033",
  },
  filterText: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "600",
  },
  activeFilterText: {
    color: "#FFFFFF",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 25,
  },
  itemCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 15,
    marginBottom: 13,
    borderWidth: 1,
    borderColor: "#E9EDF2",
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  itemTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: "bold",
    color: "#263244",
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
  },
  lostBadge: {
    backgroundColor: "#FEECEC",
  },
  foundBadge: {
    backgroundColor: "#E5F8EC",
  },
  statusText: {
    fontSize: 10,
    fontWeight: "bold",
  },
  lostText: {
    color: "#DC4444",
  },
  foundText: {
    color: "#16A34A",
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 7,
    gap: 7,
  },
  infoText: {
    fontSize: 12,
    color: "#64748B",
  },
  cardDivider: {
    height: 1,
    backgroundColor: "#EEF1F5",
    marginVertical: 10,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  toggleButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#EFF6FF",
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 8,
    gap: 5,
  },
  toggleText: {
    color: "#3475D8",
    fontSize: 11,
    fontWeight: "600",
  },
  rightActions: {
    flexDirection: "row",
    gap: 8,
  },
  editButton: {
    backgroundColor: "#F1F5F9",
    padding: 8,
    borderRadius: 8,
  },
  deleteButton: {
    backgroundColor: "#FFF1F2",
    padding: 8,
    borderRadius: 8,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 25,
    paddingBottom: 80,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#475569",
    marginTop: 15,
  },
  emptySubtitle: {
    fontSize: 11,
    color: "#94A3B8",
    textAlign: "center",
    marginTop: 7,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(15,23,42,0.48)",
  },
  modalContent: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 20,
    paddingTop: 22,
    paddingBottom: Platform.OS === "ios" ? 35 : 25,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 22,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "bold",
    color: "#1E293B",
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
    marginBottom: 8,
    marginTop: 13,
  },
  statusSelector: {
    flexDirection: "row",
    gap: 10,
  },
  statusOption: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#DCE2EA",
    padding: 12,
    alignItems: "center",
    borderRadius: 10,
  },
  selectedLost: {
    backgroundColor: "#DC2626",
    borderColor: "#DC2626",
  },
  selectedFound: {
    backgroundColor: "#16A34A",
    borderColor: "#16A34A",
  },
  statusOptionText: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "600",
  },
  selectedStatusText: {
    color: "#FFFFFF",
  },
  textInput: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#DCE2EA",
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 13,
    color: "#263244",
  },
  saveButton: {
    backgroundColor: "#2563EB",
    padding: 15,
    borderRadius: 11,
    alignItems: "center",
    marginTop: 22,
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
  },
});
