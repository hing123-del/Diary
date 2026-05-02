import React, { useState, useEffect } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { 
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Switch
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

export default function AddRecordScreen({ navigation, route }) {
  const editRecord = route.params?.editRecord; 
  const isEditMode = !!editRecord;
  
  const getInitialState = () => { 
    if (editRecord) { 
      return { ...editRecord }; 
    }
    
    const bookmarkData = route.params?.bookmarkData;
    const selectedDate = route.params?.selectedDate || new Date().toISOString().split('T')[0];
    
    // 날짜 체크
    const today = new Date().toISOString().split('T')[0];
    const isFutureDate = new Date(selectedDate) > new Date(today);
    
    if (bookmarkData) {
      return {
        id: Date.now().toString(), 
        date: selectedDate,
        type: isFutureDate ? 'scheduled' : 'completed',
        region: bookmarkData.region || '', 
        themeName: bookmarkData.themeName || '', 
        location: bookmarkData.location || '', 
        branch: '', 
        result: isFutureDate ? '' : '성공',
        hintCount: '', 
        time: { hours: '', minutes: '', seconds: '' }, 
        teamMemberCount: '', 
        teamMemberNames: '', 
        memo: '',
        hasReminder: false,
        bookmarkId: bookmarkData.bookmarkId
      };
    }
    
    return {
      id: Date.now().toString(), 
      date: selectedDate,
      type: isFutureDate ? 'scheduled' : 'completed',
      region: '', 
      themeName: '', 
      location: '', 
      branch: '', 
      result: isFutureDate ? '' : '성공',
      hintCount: '', 
      time: { hours: '', minutes: '', seconds: '' }, 
      teamMemberCount: '', 
      teamMemberNames: '', 
      memo: '',
      hasReminder: false
    }; 
  };

  const [record, setRecord] = useState(getInitialState());
  
  // 미래 날짜인지 체크
  const today = new Date().toISOString().split('T')[0];
  const isFutureDate = new Date(record.date) > new Date(today);
  
  useEffect(() => {
    // 알림 권한 요청
    (async () => {
      const { status } = await Notifications.requestPermissionsAsync();
      if (status !== 'granted') {
        console.log('알림 권한이 거부되었습니다');
      }
    })();
  }, []);
  
  useFocusEffect(
React.useCallback(() => { 
    if (isEditMode && editRecord) {
      setRecord({ ...editRecord });
    } 
    else if (route.params?.bookmarkData) {
      const bookmarkData = route.params.bookmarkData;
      const selectedDate = route.params?.selectedDate || new Date().toISOString().split('T')[0];
      const isFuture = new Date(selectedDate) > new Date(today);
      
      setRecord({
        id: Date.now().toString(), 
        date: selectedDate,
        type: isFuture ? 'scheduled' : 'completed',
        region: bookmarkData.region || '', 
        themeName: bookmarkData.themeName || '', 
        location: bookmarkData.location || '', 
        branch: '', 
        result: isFuture ? '' : '성공', // 미래 날짜면 result 비움
        hintCount: '', 
        time: { hours: '', minutes: '', seconds: '' }, 
        teamMemberCount: '', 
        teamMemberNames: '', 
        memo: '',
        hasReminder: false,
        bookmarkId: bookmarkData.bookmarkId
      });
    }
    else if (!isEditMode) {
      const selectedDate = route.params?.selectedDate || new Date().toISOString().split('T')[0];
      const isFuture = new Date(selectedDate) > new Date(today);
      
      setRecord({
        id: Date.now().toString(), 
        date: selectedDate,
        type: isFuture ? 'scheduled' : 'completed',
        region: '', 
        themeName: '', 
        location: '', 
        branch: '', 
        result: isFuture ? '' : '성공', // 미래 날짜면 result 비움
        hintCount: '', 
        time: { hours: '', minutes: '', seconds: '' }, 
        teamMemberCount: '', 
        teamMemberNames: '', 
        memo: '',
        hasReminder: false
      });
    }
    
    return () => {
      navigation.setParams({ selectedDate: undefined, editRecord: undefined, bookmarkData: undefined });
    };
  }, [isEditMode, editRecord, route.params?.selectedDate, route.params?.bookmarkData, navigation]) 
);
const saveRecord = async () => {
  if (!record.themeName || !record.location) {
    Alert.alert('알림', '테마명과 매장명은 필수입니다.');
    return;
  }
  
  try {
    const existingData = await AsyncStorage.getItem('escapeRecords');
    const records = existingData ? JSON.parse(existingData) : [];
    
    // 예약 타입이고 알림이 켜져있으면 알림 예약
    if (isFutureDate && record.hasReminder) {
      // 실제 알림 설정 (전날 오후 8시)
      const notificationDate = new Date(record.date);
      notificationDate.setDate(notificationDate.getDate() - 1); // 전날
      notificationDate.setHours(20, 0, 0, 0); // 오후 8시
      
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: '🔓 내일 방탈출 예약',
          body: `${record.themeName} - ${record.location}`,
          data: { recordId: record.id },
        },
        trigger: notificationDate,
      });
      
      console.log('알림 예약됨:', notificationId, '날짜:', notificationDate);
    }
    
    if (isEditMode) {
      const index = records.findIndex(r => r.id === record.id);
      if (index !== -1) {
        records[index] = record;
      }
    } else {
      const newRecord = {
        ...record,
        id: Date.now().toString() + '_' + Math.random().toString(36).substr(2, 9),
        type: isFutureDate ? 'scheduled' : 'completed'
      };
      delete newRecord.bookmarkId;
      records.push(newRecord);
    }
    
    await AsyncStorage.setItem('escapeRecords', JSON.stringify(records));
    
    if (record.bookmarkId) {
      const bookmarksData = await AsyncStorage.getItem('escapeBookmarks');
      if (bookmarksData) {
        const bookmarks = JSON.parse(bookmarksData);
        const updatedBookmarks = bookmarks.filter(b => b.id !== record.bookmarkId);
        await AsyncStorage.setItem('escapeBookmarks', JSON.stringify(updatedBookmarks));
      }
    }
    
    const message = isEditMode ? '기록이 수정되었습니다.' : 
                   isFutureDate ? '예약이 등록되었습니다.' :
                   (record.bookmarkId ? '기록이 저장되고 위시리스트에서 제거되었습니다.' : '기록이 저장되었습니다.');
    
    Alert.alert(
      isEditMode ? '수정 완료' : (isFutureDate ? '예약 완료' : '저장 완료'), 
      message,
      [{ 
        text: 'OK', 
        onPress: () => {
          navigation.setParams({ selectedDate: undefined, editRecord: undefined, bookmarkData: undefined });
          navigation.navigate('홈');
        }
      }]
    );
  } catch (error) {
    Alert.alert('오류', '저장에 실패했습니다.');
    console.error(error);
  }
};
  // 미래 날짜용 간단한 폼
  if (isFutureDate && !isEditMode) {
    return (
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20} 
      >
        <ScrollView style={styles.container}>
          {/* 헤더 */}
          <View style={styles.header}>
            <TouchableOpacity onPress={() => navigation.navigate('홈')}>
              <Ionicons name="arrow-back" size={24} color="#2C3E50" /> 
            </TouchableOpacity>
            <Text style={styles.headerTitle}>방탈출 예약</Text>
            <View style={{ width: 24 }} />
          </View>

          {/* 예약 안내 */}
          <View style={styles.infoSection}>
            <Ionicons name="calendar-outline" size={24} color="#3498DB" />
            <Text style={styles.infoText}>미래 날짜의 방탈출을 예약합니다</Text>
          </View>

          {/* 날짜 */}
          <View style={styles.section}>
            <Text style={styles.label}>예약 날짜</Text>
            <TextInput
              style={styles.input}
              value={record.date}
              onChangeText={(text) => setRecord({...record, date: text})}
              placeholder="YYYY-MM-DD"
            />
          </View>

          {/* 테마명 */}
          <View style={styles.section}>
            <Text style={styles.label}>테마명 <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={styles.input}
              value={record.themeName}
              onChangeText={(text) => setRecord({...record, themeName: text})}
              placeholder="예약할 테마명 입력"
            />
          </View>

          {/* 매장명 */}
          <View style={styles.section}>
            <Text style={styles.label}>매장명 <Text style={styles.required}>*</Text></Text>
            <TextInput
              style={styles.input}
              value={record.location}
              onChangeText={(text) => setRecord({...record, location: text})}
              placeholder="방문할 매장명 입력"
            />
          </View>

          {/* 알림 설정 */}
          <View style={styles.section}>
            <View style={styles.switchRow}>
              <Text style={styles.label}>알림 설정</Text>
              <Switch
                value={record.hasReminder}
                onValueChange={(value) => setRecord({...record, hasReminder: value})}
                trackColor={{ false: "#ECF0F1", true: "#3498DB" }}
                thumbColor={record.hasReminder ? "#2980B9" : "#95A5A6"}
              />
            </View>
            {record.hasReminder && (
              <Text style={styles.reminderInfo}>예약 전날 오후 8시에 알림을 받습니다</Text>
            )}
          </View>

          {/* 하단 버튼 */}
          <View style={styles.buttonContainer}>
            <TouchableOpacity 
              style={styles.cancelButton} 
              onPress={() => navigation.navigate('홈')} 
            >
              <Text style={styles.cancelButtonText}>취소</Text> 
            </TouchableOpacity>
            <TouchableOpacity style={styles.saveButton} onPress={saveRecord}>
              <Text style={styles.saveButtonText}>예약하기</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  // 기존 상세 폼 (과거/오늘 날짜 또는 편집 모드)
  return (
    <KeyboardAvoidingView 
      style={{ flex: 1 }} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'} 
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20} 
    >
      <ScrollView 
        style={styles.container} 
        contentContainerStyle={{ paddingBottom: 100 }} 
      >
        {/* 헤더 */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.navigate('홈')}>
            <Ionicons name="arrow-back" size={24} color="#2C3E50" /> 
          </TouchableOpacity>
          <Text style={styles.headerTitle}> 
            {isEditMode ? '기록 수정' : '기록 추가'} 
          </Text>
          <View style={{ width: 24 }} />
        </View>

        {/* 날짜 */}
        <View style={styles.section}>
          <Text style={styles.label}>날짜</Text>
          <TextInput
            style={styles.input}
            value={record.date}
            onChangeText={(text) => setRecord({...record, date: text})}
            placeholder="YYYY-MM-DD"
          />
        </View>

        {/* 지역 */}
        <View style={styles.section}>
          <Text style={styles.label}>지역</Text>
          <TextInput
            style={styles.input}
            value={record.region}
            onChangeText={(text) => setRecord({...record, region: text})}
            placeholder="텍스트 입력"
          />
        </View>

        {/* 테마명 */}
        <View style={styles.section}>
          <Text style={styles.label}>테마명 <Text style={styles.required}>*</Text></Text>
          <TextInput
            style={styles.input}
            value={record.themeName}
            onChangeText={(text) => setRecord({...record, themeName: text})}
            placeholder="텍스트 입력"
          />
        </View>

        {/* 매장명 */}
        <View style={styles.section}>
          <Text style={styles.label}>매장명 <Text style={styles.required}>*</Text></Text>
          <TextInput
            style={styles.input}
            value={record.location}
            onChangeText={(text) => setRecord({...record, location: text})}
            placeholder="텍스트 입력"
          />
        </View>

        {/* 결과 */}
        <View style={styles.section}>
          <Text style={styles.label}>결과</Text>
          <View style={styles.resultContainer}>
            {['성공', '실패', '중도포기'].map((result) => (
              <TouchableOpacity
                key={result}
                style={[
                  styles.resultButton,
                  record.result === result && styles.resultButtonActive
                ]}
                onPress={() => setRecord({...record, result})}
              >
                <Text style={[
                  styles.resultText,
                  record.result === result && styles.resultTextActive
                ]}>
                  {result}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* 나머지 필드들... (힌트, 남은시간, 팀원 등) */}
        {/* 기존 코드와 동일 */}
        
        {/* 힌트 */}
        <View style={styles.section}>
          <Text style={styles.label}>힌트</Text>
          <TextInput
            style={styles.input}
            value={record.hintCount}
            onChangeText={(text) => setRecord({...record, hintCount: text})}
            placeholder="숫자 입력"
            keyboardType="number-pad"
          />
        </View>

        {/* 남은시간 */}
        <View style={styles.section}>
          <Text style={styles.label}>남은시간</Text>
          <View style={styles.timeContainer}>
            <TextInput
              style={styles.timeInput}
              value={record.time?.hours || ''}
              onChangeText={(text) => setRecord({...record, time: {...(record.time || {}), hours: text}})}
              placeholder="00"
              keyboardType="number-pad"
              maxLength={2}
            />
            <Text style={styles.timeSeparator}>:</Text>
            <TextInput
              style={styles.timeInput}
              value={record.time?.minutes || ''}
              onChangeText={(text) => setRecord({...record, time: {...(record.time || {}), minutes: text}})}
              placeholder="00"
              keyboardType="number-pad"
              maxLength={2}
            />
            <Text style={styles.timeSeparator}>:</Text>
            <TextInput
              style={styles.timeInput}
              value={record.time?.seconds || ''}
              onChangeText={(text) => setRecord({...record, time: {...(record.time || {}), seconds: text}})}
              placeholder="00"
              keyboardType="number-pad"
              maxLength={2}
            />
            <Text style={styles.timeUnit}>(시/분/초 입력)</Text>
          </View>
        </View>

        {/* 팀원 수 */}
        <View style={styles.section}>
          <Text style={styles.label}>팀원 수</Text>
          <TextInput
            style={styles.input}
            value={record.teamMemberCount}
            onChangeText={(text) => setRecord({...record, teamMemberCount: text})}
            placeholder="숫자 입력"
            keyboardType="number-pad"
          />
        </View>

        {/* 팀원 이름 */}
        <View style={styles.section}>
          <Text style={styles.label}>팀원 이름</Text>
          <TextInput
            style={styles.input}
            value={record.teamMemberNames}
            onChangeText={(text) => setRecord({...record, teamMemberNames: text})}
            placeholder="홍길동, 김철수, 이영희 (쉼표로 구분)"
          />
        </View>

        {/* 메모 */}
        <View style={styles.section}>
          <Text style={styles.label}>메모</Text>
          <TextInput
            style={[styles.input, styles.memoInput]}
            value={record.memo}
            onChangeText={(text) => {
              if (text.length <= 10000) {
                setRecord({...record, memo: text});
              }
            }}
            placeholder="여러 줄 입력 가능
(최대 10,000자)"
            multiline
            numberOfLines={6}
          />
          <Text style={styles.charCount}>{(record.memo || '').length} / 10,000</Text>
        </View>

        {/* 하단 버튼 */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity 
            style={styles.cancelButton} 
            onPress={() => navigation.navigate('홈')} 
          >
            <Text style={styles.cancelButtonText}>취소</Text> 
          </TouchableOpacity>
          <TouchableOpacity style={styles.saveButton} onPress={saveRecord}>
            <Text style={styles.saveButtonText}>저장하기</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
  infoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EBF5FB',
    padding: 15,
    margin: 20,
    borderRadius: 10,
    gap: 10,
  },
  infoText: {
    color: '#3498DB',
    fontSize: 14,
    fontWeight: '500',
  },
  section: {
    backgroundColor: 'white',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#ECF0F1',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 10,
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
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reminderInfo: {
    marginTop: 10,
    fontSize: 12,
    color: '#7F8C8D',
  },
  resultContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  resultButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ECF0F1',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  resultButtonActive: {
    backgroundColor: '#34495E',
    borderColor: '#34495E',
  },
  resultText: {
    fontSize: 14,
    color: '#7F8C8D',
  },
  resultTextActive: {
    color: 'white',
    fontWeight: '600',
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeInput: {
    width: 50,
    borderWidth: 1,
    borderColor: '#ECF0F1',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#2C3E50',
    backgroundColor: '#F8F9FA',
    textAlign: 'center',
  },
  timeSeparator: {
    fontSize: 20,
    marginHorizontal: 5,
    color: '#2C3E50',
  },
  timeUnit: {
    marginLeft: 15,
    color: '#7F8C8D',
    fontSize: 12,
  },
  memoInput: {
    height: 150,
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: 12,
    color: '#7F8C8D',
    textAlign: 'right',
    marginTop: 5,
  },
  buttonContainer: {
    flexDirection: 'row',
    padding: 20,
    gap: 10,
    backgroundColor: 'white',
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

