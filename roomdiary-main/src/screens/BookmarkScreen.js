import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function BookmarkScreen({ navigation }) {
  const [bookmarks, setBookmarks] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newBookmark, setNewBookmark] = useState({
    id: '',
    region: '',
    location: '',
    themeName: '',
    isCompleted: false,
    createdAt: ''
  });
  const [editingBookmark, setEditingBookmark] = useState(null);

  useEffect(() => {
    loadBookmarks();
    
    const unsubscribe = navigation.addListener('focus', () => {
      loadBookmarks();
    });
    
    return unsubscribe;
  }, [navigation]);

  const loadBookmarks = async () => {
    try {
      const data = await AsyncStorage.getItem('escapeBookmarks');
      if (data) {
        const parsedBookmarks = JSON.parse(data);
        setBookmarks(parsedBookmarks);
      }
    } catch (error) {
      console.error('북마크 로드 실패:', error);
    }
  };

  const saveBookmarks = async (updatedBookmarks) => {
    try {
      await AsyncStorage.setItem('escapeBookmarks', JSON.stringify(updatedBookmarks));
      setBookmarks(updatedBookmarks);
    } catch (error) {
      console.error('북마크 저장 실패:', error);
    }
  };

  const addBookmark = () => {
    if (!newBookmark.themeName || !newBookmark.location) {
      Alert.alert('알림', '테마명과 매장명은 필수입니다.');
      return;
    }

    const bookmark = {
      ...newBookmark,
      id: editingBookmark ? editingBookmark.id : Date.now().toString(),
      createdAt: editingBookmark ? editingBookmark.createdAt : new Date().toISOString()
    };

    let updatedBookmarks;
    if (editingBookmark) {
      updatedBookmarks = bookmarks.map(b => 
        b.id === editingBookmark.id ? bookmark : b
      );
    } else {
      updatedBookmarks = [...bookmarks, bookmark];
    }

    saveBookmarks(updatedBookmarks);
    setShowAddModal(false);
    resetForm();
  };

  const resetForm = () => {
    setNewBookmark({
      id: '',
      region: '',
      location: '',
      themeName: '',
      isCompleted: false,
      createdAt: ''
    });
    setEditingBookmark(null);
  };

  const toggleComplete = (id) => {
    const updatedBookmarks = bookmarks.map(bookmark =>
      bookmark.id === id ? { ...bookmark, isCompleted: !bookmark.isCompleted } : bookmark
    );
    saveBookmarks(updatedBookmarks);
  };

  const editBookmark = (bookmark) => {
    setEditingBookmark(bookmark);
    setNewBookmark({
      ...bookmark
    });
    setShowAddModal(true);
  };

  const deleteBookmark = (id) => {
    Alert.alert(
      '삭제 확인',
      '이 북마크를 삭제하시겠습니까?',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '삭제',
          style: 'destructive',
          onPress: () => {
            const updatedBookmarks = bookmarks.filter(b => b.id !== id);
            saveBookmarks(updatedBookmarks);
          }
        }
      ]
    );
  };

  const moveToRecord = (bookmark) => {
    Alert.alert(
      '기록 작성',
      '이 방탈출을 완료하셨나요?',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '기록 작성',
          onPress: () => {
            navigation.navigate('기록', { 
              bookmarkData: {
                bookmarkId: bookmark.id,
                region: bookmark.region,
                themeName: bookmark.themeName,
                location: bookmark.location
              }
            });
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* 헤더 */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>위시리스트</Text>
        <Text style={styles.headerSubtitle}>가고 싶은 방탈출</Text>
      </View>

      {/* 통계 */}
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{bookmarks.length}</Text>
          <Text style={styles.statLabel}>전체</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{bookmarks.filter(b => b.isCompleted).length}</Text>
          <Text style={styles.statLabel}>완료</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{bookmarks.filter(b => !b.isCompleted).length}</Text>
          <Text style={styles.statLabel}>대기중</Text>
        </View>
      </View>

      {/* 북마크 리스트 */}
      <ScrollView style={styles.listContainer} showsVerticalScrollIndicator={false}>
        {bookmarks.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="bookmark-outline" size={48} color="#BDC3C7" />
            <Text style={styles.emptyText}>위시리스트가 비어있습니다</Text>
            <Text style={styles.emptySubtext}>가고 싶은 방탈출을 추가해보세요</Text>
          </View>
        ) : (
          bookmarks.map(bookmark => (
            <TouchableOpacity 
              key={bookmark.id}
              style={[styles.bookmarkItem, bookmark.isCompleted && styles.completedItem]}
              onPress={() => moveToRecord(bookmark)}
              onLongPress={() => {
                Alert.alert(
                  '옵션',
                  '선택하세요',
                  [
                    { text: '수정', onPress: () => editBookmark(bookmark) },
                    { text: '삭제', style: 'destructive', onPress: () => deleteBookmark(bookmark.id) },
                    { text: '취소', style: 'cancel' }
                  ]
                );
              }}
            >
              <TouchableOpacity 
                style={styles.checkboxContainer}
                onPress={() => toggleComplete(bookmark.id)}
              >
                <View style={[styles.checkbox, bookmark.isCompleted && styles.checkedBox]}>
                  {bookmark.isCompleted && (
                    <Ionicons name="checkmark" size={16} color="white" />
                  )}
                </View>
              </TouchableOpacity>
              
              <View style={styles.bookmarkInfo}>
                <Text style={[styles.themeName, bookmark.isCompleted && styles.completedText]}>
                  {bookmark.themeName}
                </Text>
                <View style={styles.subInfo}>
                  {bookmark.region ? (
                    <Text style={[styles.region, bookmark.isCompleted && styles.completedSubText]}>
                      {bookmark.region}
                    </Text>
                  ) : null}
                  <Text style={[styles.location, bookmark.isCompleted && styles.completedSubText]}>
                    {bookmark.location}
                  </Text>
                </View>
              </View>
              
              <Ionicons name="chevron-forward" size={20} color="#BDC3C7" />
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      {/* 추가 버튼 */}
      <TouchableOpacity 
        style={styles.fab}
        onPress={() => {
          resetForm();
          setShowAddModal(true);
        }}
      >
        <Ionicons name="add" size={30} color="white" />
      </TouchableOpacity>

      {/* 추가/수정 모달 */}
      <Modal
        visible={showAddModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <KeyboardAvoidingView 
          style={styles.modalContainer}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingBookmark ? '위시리스트 수정' : '위시리스트 추가'}
              </Text>
              <TouchableOpacity onPress={() => {
                setShowAddModal(false);
                resetForm();
              }}>
                <Ionicons name="close" size={24} color="#34495E" />
              </TouchableOpacity>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>테마명 <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.input}
                value={newBookmark.themeName}
                onChangeText={(text) => setNewBookmark({...newBookmark, themeName: text})}
                placeholder="테마명 입력"
                placeholderTextColor="#95A5A6"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>매장명 <Text style={styles.required}>*</Text></Text>
              <TextInput
                style={styles.input}
                value={newBookmark.location}
                onChangeText={(text) => setNewBookmark({...newBookmark, location: text})}
                placeholder="매장명 입력"
                placeholderTextColor="#95A5A6"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>지역</Text>
              <TextInput
                style={styles.input}
                value={newBookmark.region}
                onChangeText={(text) => setNewBookmark({...newBookmark, region: text})}
                placeholder="지역 입력 (선택사항)"
                placeholderTextColor="#95A5A6"
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={() => {
                  setShowAddModal(false);
                  resetForm();
                }}
              >
                <Text style={styles.cancelButtonText}>취소</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.saveButton}
                onPress={addBookmark}
              >
                <Text style={styles.saveButtonText}>
                  {editingBookmark ? '수정' : '추가'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    backgroundColor: 'white',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#ECF0F1',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#2C3E50',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#7F8C8D',
    marginTop: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingVertical: 20,
    paddingHorizontal: 20,
    marginBottom: 10,
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '600',
    color: '#34495E',
  },
  statLabel: {
    fontSize: 12,
    color: '#7F8C8D',
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: '#ECF0F1',
  },
  listContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  bookmarkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  completedItem: {
    backgroundColor: '#F8F9FA',
  },
  checkboxContainer: {
    marginRight: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#BDC3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkedBox: {
    backgroundColor: '#27AE60',
    borderColor: '#27AE60',
  },
  bookmarkInfo: {
    flex: 1,
  },
  themeName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 4,
  },
  completedText: {
    color: '#7F8C8D',
    textDecorationLine: 'line-through',
  },
  subInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  region: {
    fontSize: 13,
    color: '#7F8C8D',
    marginRight: 8,
  },
  location: {
    fontSize: 13,
    color: '#7F8C8D',
  },
  completedSubText: {
    color: '#95A5A6',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
  },
  emptyText: {
    fontSize: 16,
    color: '#7F8C8D',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#95A5A6',
    marginTop: 4,
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#34495E',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#ECF0F1',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2C3E50',
  },
  inputContainer: {
    paddingHorizontal: 20,
    marginTop: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 8,
  },
  required: {
    color: '#E74C3C',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ECF0F1',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#2C3E50',
    backgroundColor: '#F8F9FA',
  },
  modalButtons: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: 30,
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#34495E',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#34495E',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#34495E',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
});