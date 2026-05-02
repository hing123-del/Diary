import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Dimensions,
  Modal,
  FlatList,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

export default function SearchScreen({ navigation }) {
  const [searchText, setSearchText] = useState('');
  const [records, setRecords] = useState([]);
  const [filteredRecords, setFilteredRecords] = useState([]);
  const [sortBy, setSortBy] = useState('최신순');
  const [filterResult, setFilterResult] = useState('전체'); // 전체, 성공, 실패
  const [showSortModal, setShowSortModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [hasSearched, setHasSearched] = useState(false); // 검색 여부 추가

  const sortOptions = [
    '최신순',
    '오래된순', 
    '팀원 적은순',
    '팀원 많은순',
    '지역순 (ㄱ→ㅎ)',
    '빠른탈출순',
    '아슬아슬순',
    '힌트 적은순',
    '힌트 많은순'
  ];

  const filterOptions = ['전체', '성공', '실패'];

  useEffect(() => {
    loadRecords();
    
    // 네비게이션 포커스 이벤트 리스너 추가
    const unsubscribe = navigation.addListener('focus', () => {
      loadRecords();
    });
    
    return unsubscribe;
  }, [navigation]);

  useEffect(() => {
    filterAndSortRecords();
  }, [searchText, records, sortBy, filterResult]);

  const loadRecords = async () => {
    try {
      const data = await AsyncStorage.getItem('escapeRecords');
      if (data) {
        const parsedRecords = JSON.parse(data);
        setRecords(parsedRecords);
      }
    } catch (error) {
      console.error('데이터 로드 실패:', error);
    }
  };
const filterAndSortRecords = () => {
  let filtered = [...records];
  let isSearching = false;
  
  // 오늘 날짜 가져오기
  const today = new Date().toISOString().split('T')[0];
  
  // 미래 날짜의 예약된 기록 필터링 (제외)
  filtered = filtered.filter(record => {
    // type이 'scheduled'이고 날짜가 미래인 경우 제외
    if (record.type === 'scheduled' && record.date > today) {
      return false;
    }
    // 그 외의 경우는 포함 (완료된 기록 또는 오늘/과거의 예약)
    return true;
  });

  // 검색 필터 (매장명 또는 테마명)
  if (searchText) {
    filtered = filtered.filter(record =>
      (record.themeName && record.themeName.toLowerCase().includes(searchText.toLowerCase())) ||
      (record.location && record.location.toLowerCase().includes(searchText.toLowerCase()))
    );
    isSearching = true;
  }

  // 결과 필터 (성공/실패)
  if (filterResult !== '전체') {
    filtered = filtered.filter(record => record.result === filterResult);
  }

  // 정렬
  filtered.sort((a, b) => {
    let primarySort = 0;
    
    switch (sortBy) {
      case '최신순':
        return b.date.localeCompare(a.date);
      case '오래된순':
        return a.date.localeCompare(b.date);
      case '팀원 적은순':
        const aCount = parseInt(a.teamMemberCount) || 1;
        const bCount = parseInt(b.teamMemberCount) || 1;
        primarySort = aCount - bCount;
        break;
      case '팀원 많은순':
        const aCount2 = parseInt(a.teamMemberCount) || 1;
        const bCount2 = parseInt(b.teamMemberCount) || 1;
        primarySort = bCount2 - aCount2;
        break;
      case '지역순 (ㄱ→ㅎ)':
        primarySort = (a.region || '').localeCompare(b.region || '', 'ko');
        break;
      case '빠른탈출순':
        const aTime = (parseInt(a.time?.hours || 0) * 3600) + 
                      (parseInt(a.time?.minutes || 0) * 60) + 
                      (parseInt(a.time?.seconds || 0));
        const bTime = (parseInt(b.time?.hours || 0) * 3600) + 
                      (parseInt(b.time?.minutes || 0) * 60) + 
                      (parseInt(b.time?.seconds || 0));
        primarySort = bTime - aTime;  // 큰 값(남은시간이 많은)이 먼저
        break;
      case '아슬아슬순':
        const aTime2 = (parseInt(a.time?.hours || 0) * 3600) + 
                       (parseInt(a.time?.minutes || 0) * 60) + 
                       (parseInt(a.time?.seconds || 0));
        const bTime2 = (parseInt(b.time?.hours || 0) * 3600) + 
                       (parseInt(b.time?.minutes || 0) * 60) + 
                       (parseInt(b.time?.seconds || 0));
        primarySort = aTime2 - bTime2;  // 작은 값(남은시간이 적은)이 먼저
        break;
      case '힌트 적은순':
        const aHint = parseInt(a.hintCount) || 0;
        const bHint = parseInt(b.hintCount) || 0;
        primarySort = aHint - bHint;
        break;
      case '힌트 많은순':
        const aHint2 = parseInt(a.hintCount) || 0;
        const bHint2 = parseInt(b.hintCount) || 0;
        primarySort = bHint2 - aHint2;
        break;
      default:
        return 0;
    }
    
    // 1차 정렬이 같으면 날짜(최신순)로 2차 정렬
    if (primarySort === 0) {
      return b.date.localeCompare(a.date); // 최신 날짜가 먼저
    }
    
    return primarySort;
  });

  setHasSearched(isSearching);
  setFilteredRecords(filtered);
};
  const RecordCard = ({ record }) => {
    // 홈 스택 네비게이터로 이동
    const handlePress = () => {
      // 홈 탭으로 먼저 이동 후 RecordDetail로 네비게이션
      navigation.navigate('홈', {
        screen: 'RecordDetail',
        params: { record }
      });
    };

    return (
      <TouchableOpacity 
        style={styles.recordCard}
        onPress={handlePress}
      >
        <View style={styles.cardHeader}>
          <View style={styles.cardTitleContainer}>
            <Text style={styles.themeName}>{record.themeName}</Text>
            <Text style={styles.location}>{record.location}</Text>
          </View>
          <View style={[
            styles.resultBadge,
            record.result === '성공' ? styles.successBadge : 
            record.result === '실패' ? styles.failBadge : styles.giveupBadge
          ]}>
            <Text style={[
              styles.resultText,
              record.result === '성공' ? styles.successText : 
              record.result === '실패' ? styles.failText : styles.giveupText
            ]}>
              {record.result}
            </Text>
          </View>
        </View>
        
        <View style={styles.cardInfo}>
          <View style={styles.infoItem}>
            <Ionicons name="calendar-outline" size={14} color="#7F8C8D" />
            <Text style={styles.infoText}>{record.date}</Text>
          </View>
          
          {record.teamMemberCount && (
            <View style={styles.infoItem}>
              <Ionicons name="people-outline" size={14} color="#7F8C8D" />
              <Text style={styles.infoText}>{record.teamMemberCount}인</Text>
            </View>
          )}
          
          {record.hintCount && (
            <View style={styles.infoItem}>
              <Ionicons name="bulb-outline" size={14} color="#7F8C8D" />
              <Text style={styles.infoText}>힌트 {record.hintCount}개</Text>
            </View>
          )}
          
          {(record.time?.hours || record.time?.minutes || record.time?.seconds) && (
            <View style={styles.infoItem}>
              <Ionicons name="time-outline" size={14} color="#7F8C8D" />
              <Text style={styles.infoText}>
                {record.time.hours || '0'}:
                {(record.time.minutes || '0').toString().padStart(2, '0')}:
                {(record.time.seconds || '0').toString().padStart(2, '0')}
              </Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      {/* 고정 헤더 영역 */}
      <View style={styles.fixedHeader}>
        {/* 타이틀 헤더 */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>검색</Text>
        </View>

        {/* 검색바 섹션 */}
        <View style={styles.searchSection}>
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={20} color="#7F8C8D" />
            <TextInput
              style={styles.searchInput}
              placeholder="매장명 또는 테마명으로 검색"
              value={searchText}
              onChangeText={setSearchText}
              placeholderTextColor="#95A5A6"
              returnKeyType="search"
            />
            {searchText.length > 0 && (
              <TouchableOpacity onPress={() => setSearchText('')}>
                <Ionicons name="close-circle" size={20} color="#95A5A6" />
              </TouchableOpacity>
            )}
          </View>

          {/* 필터 & 정렬 버튼 - 항상 표시 */}
          <View style={styles.filterContainer}>
            <TouchableOpacity 
              style={styles.filterButton}
              onPress={() => setShowFilterModal(true)}
            >
              <Text style={styles.filterButtonText}>{filterResult}</Text>
              <Ionicons name="chevron-down" size={16} color="#34495E" />
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={styles.filterButton}
              onPress={() => setShowSortModal(true)}
            >
              <Text style={styles.filterButtonText}>{sortBy}</Text>
              <Ionicons name="chevron-down" size={16} color="#34495E" />
            </TouchableOpacity>
          </View>

          {/* 검색 결과 개수 - 검색했거나 전체보기일 때만 표시 */}
          {(hasSearched || filteredRecords.length > 0) && (
            <View style={styles.resultCountContainer}>
              <Text style={styles.resultCount}>
                {hasSearched ? '검색 결과' : '전체 기록'} <Text style={styles.resultCountNumber}>{filteredRecords.length}</Text>개
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* 스크롤 가능한 결과 영역 */}
      <ScrollView 
        style={styles.scrollContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* 검색어가 없고 기록도 없는 경우 */}
        {!hasSearched && filteredRecords.length === 0 && records.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={48} color="#BDC3C7" />
            <Text style={styles.emptyText}>기록이 없습니다</Text>
            <Text style={styles.emptySubtext}>새로운 기록을 추가해보세요</Text>
          </View>
        ) : !hasSearched && filteredRecords.length === 0 ? (
          // 검색어가 없지만 전체 데이터는 있는 경우 - 초기 화면
          <View style={styles.initialContainer}>
            <Ionicons name="search" size={64} color="#BDC3C7" />
            <Text style={styles.initialText}>방탈출 기록을 검색해보세요</Text>
            <Text style={styles.initialSubtext}>매장명 또는 테마명으로 검색할 수 있습니다</Text>
            {records.length > 0 && (
              <TouchableOpacity 
                style={styles.showAllButton}
                onPress={() => setFilteredRecords(records)}
              >
                <Text style={styles.showAllButtonText}>전체 기록 보기 ({records.length}개)</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : filteredRecords.length > 0 ? (
          // 검색 결과 또는 전체 리스트
          <View style={styles.listContainer}>
            {filteredRecords.map((record, index) => (
              <RecordCard key={`${record.id}-${index}`} record={record} />
            ))}
          </View>
        ) : (
          // 검색했지만 결과 없음
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={48} color="#BDC3C7" />
            <Text style={styles.emptyText}>검색 결과가 없습니다</Text>
            <Text style={styles.emptySubtext}>다른 키워드로 검색해보세요</Text>
          </View>
        )}
      </ScrollView>

      {/* 정렬 모달 */}
      <Modal
        visible={showSortModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowSortModal(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowSortModal(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>정렬 기준</Text>
              <TouchableOpacity onPress={() => setShowSortModal(false)}>
                <Ionicons name="close" size={24} color="#34495E" />
              </TouchableOpacity>
            </View>
            
            {sortOptions.map(option => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.modalOption,
                  sortBy === option && styles.selectedOption
                ]}
                onPress={() => {
                  setSortBy(option);
                  setShowSortModal(false);
                }}
              >
                <Text style={[
                  styles.modalOptionText,
                  sortBy === option && styles.selectedOptionText
                ]}>
                  {option}
                </Text>
                {sortBy === option && (
                  <Ionicons name="checkmark" size={20} color="#34495E" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 필터 모달 */}
      <Modal
        visible={showFilterModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowFilterModal(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowFilterModal(false)}
        >
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>결과 필터</Text>
              <TouchableOpacity onPress={() => setShowFilterModal(false)}>
                <Ionicons name="close" size={24} color="#34495E" />
              </TouchableOpacity>
            </View>
            
            {filterOptions.map(option => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.modalOption,
                  filterResult === option && styles.selectedOption
                ]}
                onPress={() => {
                  setFilterResult(option);
                  setShowFilterModal(false);
                }}
              >
                <Text style={[
                  styles.modalOptionText,
                  filterResult === option && styles.selectedOptionText
                ]}>
                  {option}
                </Text>
                {filterResult === option && (
                  <Ionicons name="checkmark" size={20} color="#34495E" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  fixedHeader: {
    backgroundColor: '#F8F9FA',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#2C3E50',
  },
  searchSection: {
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#2C3E50',
    marginLeft: 8,
    paddingVertical: 0,
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'flex-end',
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
    justifyContent: 'space-between',
    minWidth: 90,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  filterButtonText: {
    fontSize: 14,
    color: '#34495E',
    fontWeight: '500',
    marginRight: 8,
  },
  resultCountContainer: {
    marginTop: 12,
  },
  resultCount: {
    fontSize: 13,
    color: '#7F8C8D',
  },
  resultCountNumber: {
    fontWeight: '600',
    color: '#34495E',
  },
  scrollContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  listContainer: {
    padding: 20,
    paddingTop: 12,
  },
  initialContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  initialText: {
    fontSize: 18,
    color: '#7F8C8D',
    marginTop: 20,
    fontWeight: '500',
  },
  initialSubtext: {
    fontSize: 14,
    color: '#95A5A6',
    marginTop: 8,
  },
  showAllButton: {
    marginTop: 20,
    backgroundColor: '#34495E',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  showAllButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  recordCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardTitleContainer: {
    flex: 1,
    marginRight: 10,
  },
  themeName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
  },
  location: {
    fontSize: 14,
    color: '#7F8C8D',
    marginTop: 2,
  },
  resultBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  successBadge: {
    backgroundColor: '#D5F4E6',
  },
  failBadge: {
    backgroundColor: '#FADBD8',
  },
  giveupBadge: {
    backgroundColor: '#E5E7E9',
  },
  resultText: {
    fontSize: 12,
    fontWeight: '600',
  },
  successText: {
    color: '#27AE60',
  },
  failText: {
    color: '#E74C3C',
  },
  giveupText: {
    color: '#7F8C8D',
  },
  cardInfo: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoText: {
    fontSize: 12,
    color: '#7F8C8D',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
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
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F8F9FA',
  },
  selectedOption: {
    backgroundColor: '#F8F9FA',
  },
  modalOptionText: {
    fontSize: 16,
    color: '#34495E',
  },
  selectedOptionText: {
    fontWeight: '600',
    color: '#34495E',
  },
});
