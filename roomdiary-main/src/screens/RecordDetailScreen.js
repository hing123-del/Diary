import React, { useState, useEffect } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function RecordDetailScreen({ navigation, route }) {
  const initialRecord = route.params.record;
  const [record, setRecord] = useState(initialRecord);

  // 화면에 포커스될 때마다 최신 데이터 불러오기
  useFocusEffect(
    React.useCallback(() => {
      loadUpdatedRecord();
    }, [initialRecord.id])
  );

  const loadUpdatedRecord = async () => {
    try {
      const existingData = await AsyncStorage.getItem('escapeRecords');
      if (existingData) {
        const records = JSON.parse(existingData);
        const updatedRecord = records.find(r => r.id === initialRecord.id);
        if (updatedRecord) {
          setRecord(updatedRecord);
        }
      }
    } catch (error) {
      console.error('기록 불러오기 실패:', error);
    }
  };

  const handleEdit = () => { 
    navigation.navigate('기록', { editRecord: record }); 
  };

  const handleDelete = () => {
    Alert.alert(
      '삭제 확인',
      '이 기록을 삭제하시겠습니까?',
      [
        { text: '취소', style: 'cancel' },
        { 
          text: '삭제', 
          style: 'destructive', 
          onPress: async () => {
            try {
              const existingData = await AsyncStorage.getItem('escapeRecords');
              if (existingData) {
                const records = JSON.parse(existingData);
                const filteredRecords = records.filter(r => r.id !== record.id);
                await AsyncStorage.setItem('escapeRecords', JSON.stringify(filteredRecords));
                
                Alert.alert('삭제 완료', '기록이 삭제되었습니다.', [
                  { text: 'OK', onPress: () => navigation.goBack() }
                ]);
              }
            } catch (error) {
              Alert.alert('오류', '삭제에 실패했습니다.');
              console.error(error);
            }
          }
        }
      ]
    );
  };

  // 결과에 따른 색상 결정
  const getResultColor = () => {
    switch(record.result) {
      case '성공':
        return '#27AE60';
      case '실패':
        return '#E74C3C';
      case '중도포기':
        return '#95A5A6';
      default:
        return '#34495E';
    }
  };

  return (
    <ScrollView style={styles.container}>
      {/* 헤더 */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#2C3E50" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>상세 정보</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* 메인 정보 */}
      <View style={styles.mainInfo}>
        <Text style={styles.themeName}>{record.themeName}</Text>
        <Text style={styles.location}>
          {record.location}{record.branch ? ` - ${record.branch}` : ''}
        </Text>
        <View style={[styles.resultBadge, { backgroundColor: getResultColor() + '20' }]}>
          <Text style={[styles.resultText, { color: getResultColor() }]}>
            {record.result} {record.result === '성공' && '✓'}
          </Text>
        </View>
      </View>

      {/* 상세 정보 */}
      <View style={styles.detailSection}>
        <View style={styles.detailRow}>
          <Text style={styles.label}>날짜</Text>
          <Text style={styles.value}>{record.date}</Text>
        </View>

        {record.region && (
          <View style={styles.detailRow}>
            <Text style={styles.label}>지역</Text>
            <Text style={styles.value}>{record.region}</Text>
          </View>
        )}

        {record.hintCount && (
          <View style={styles.detailRow}>
            <Text style={styles.label}>힌트</Text>
            <Text style={styles.value}>{record.hintCount}개</Text>
          </View>
        )}

        {(record.time?.hours || record.time?.minutes || record.time?.seconds) && (
          <View style={styles.detailRow}>
            <Text style={styles.label}>남은시간</Text>
            <Text style={styles.value}>
              {record.time.hours || '00'}:{record.time.minutes || '00'}:{record.time.seconds || '00'}
            </Text>
          </View>
        )}

        {record.teamMemberCount && (
          <View style={styles.detailRow}>
            <Text style={styles.label}>팀원 수</Text>
            <Text style={styles.value}>{record.teamMemberCount}명</Text>
          </View>
        )}

        {record.teamMemberNames && (
          <View style={styles.detailRow}>
            <Text style={styles.label}>팀원</Text>
            <Text style={styles.value}>{record.teamMemberNames}</Text>
          </View>
        )}
      </View>

      {/* 메모 */}
      {record.memo && (
        <View style={styles.memoSection}>
          <Text style={styles.memoTitle}>메모</Text>
          <Text style={styles.memoText}>{record.memo}</Text>
        </View>
      )}

      {/* 버튼 */}
      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.editButton} onPress={handleEdit}>
          <Ionicons name="create-outline" size={20} color="#34495E" />
          <Text style={styles.editButtonText}>수정</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
          <Ionicons name="trash-outline" size={20} color="#E74C3C" />
          <Text style={styles.deleteButtonText}>삭제</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#ECF0F1',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2C3E50',
  },
  mainInfo: {
    backgroundColor: 'white',
    padding: 20,
    alignItems: 'center',
    marginTop: 1,
  },
  themeName: {
    fontSize: 24,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 8,
    textAlign: 'center',
  },
  location: {
    fontSize: 16,
    color: '#7F8C8D',
    marginBottom: 12,
    textAlign: 'center',
  },
  resultBadge: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  resultText: {
    fontSize: 14,
    fontWeight: '600',
  },
  detailSection: {
    backgroundColor: 'white',
    marginTop: 10,
    padding: 20,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F8F9FA',
  },
  label: {
    fontSize: 14,
    color: '#7F8C8D',
    flex: 1,
  },
  value: {
    fontSize: 14,
    color: '#2C3E50',
    fontWeight: '500',
    flex: 2,
    textAlign: 'right',
  },
  memoSection: {
    backgroundColor: 'white',
    marginTop: 10,
    padding: 20,
  },
  memoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 10,
  },
  memoText: {
    fontSize: 14,
    color: '#34495E',
    lineHeight: 20,
  },
  buttonContainer: {
    flexDirection: 'row',
    padding: 20,
    gap: 10,
  },
  editButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#34495E',
    gap: 8,
  },
  editButtonText: {
    color: '#34495E',
    fontSize: 16,
    fontWeight: '600',
  },
  deleteButton: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E74C3C',
    gap: 8,
  },
  deleteButtonText: {
    color: '#E74C3C',
    fontSize: 16,
    fontWeight: '600',
  },
});