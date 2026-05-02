import React, { useState, useEffect } from 'react';
import BookmarkScreen from './src/screens/BookmarkScreen';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Dimensions, Alert, Modal } from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import AddRecordScreen from './src/screens/AddRecordScreen';
import RecordDetailScreen from './src/screens/RecordDetailScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import StatsScreen from './src/screens/StatsScreen';
import SearchScreen from './src/screens/SearchScreen';
import AppLockScreen from './src/screens/AppLockScreen'; // AppLockScreen import 추가
import * as Notifications from 'expo-notifications';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// 한국어 설정
LocaleConfig.locales['ko'] = {
  monthNames: ['1월','2월','3월','4월','5월','6월','7월','8월','9월','10월','11월','12월'],
  monthNamesShort: ['1월','2월','3월','4월','5월','6월','7월','8월','9월','10월','11월','12월'],
  dayNames: ['일요일','월요일','화요일','수요일','목요일','금요일','토요일'],
  dayNamesShort: ['일','월','화','수','목','금','토'],
};
LocaleConfig.defaultLocale = 'ko';

const { width } = Dimensions.get('window');

// 알림 설정
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

// 알림 권한 요청 함수
const registerForPushNotificationsAsync = async () => {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;
  
  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  if (finalStatus !== 'granted') {
    console.log('알림 권한이 거부되었습니다');
    return;
  }
};

// 앱 잠금 화면 컴포넌트 제거 (별도 파일로 분리됨)

// 홈 화면 스택
function HomeStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen 
        name="HomeMain" 
        component={HomeScreen} 
        options={{ headerShown: false }}
      />
      <Stack.Screen 
        name="RecordDetail" 
        component={RecordDetailScreen} 
        options={{ headerShown: false }}
      />
    </Stack.Navigator>
  );
}

function HomeScreen({ navigation }) {
  const getKoreanToday = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  
  const [today] = useState(getKoreanToday());
  const [currentDate, setCurrentDate] = useState(today); 
  const [selected, setSelected] = useState(today);
  const [records, setRecords] = useState([]);
  const [recordCounts, setRecordCounts] = useState({});
  const [scheduledCounts, setScheduledCounts] = useState({});
  const [markedDates, setMarkedDates] = useState({});
  const [completedRecordCount, setCompletedRecordCount] = useState(0);

  // 개발자 메뉴 상태
  const [showDevMenu, setShowDevMenu] = useState(false);
  const [tapCount, setTapCount] = useState(0);
  const [lastTapTime, setLastTapTime] = useState(0);
 
  const loadRecords = async () => {
    try { 
      const data = await AsyncStorage.getItem('escapeRecords'); 
      if (data) { 
        const parsedRecords = JSON.parse(data); 
        setRecords(parsedRecords); 
        
        const counts = {}; 
        const scheduledCounts = {}; 
        const marks = {}; 
        let completedCount = 0;
        
        parsedRecords.forEach(record => { 
          const date = record.date; 
          const recordType = record.type || 'completed';
          
          if (recordType === 'scheduled') {
            scheduledCounts[date] = (scheduledCounts[date] || 0) + 1;
          } else {
            counts[date] = (counts[date] || 0) + 1;
            completedCount++;
          }
          
          marks[date] = { marked: true, dotColor: '#34495E' }; 
        }); 
        
        setRecordCounts(counts); 
        setScheduledCounts(scheduledCounts);
        setCompletedRecordCount(completedCount);

        marks[today] = {
          ...marks[today],
          today: true,
          marked: true,
          dotColor: '#E74C3C'
        };
        
        marks[selected] = { 
          ...marks[selected], 
          selected: true, 
          selectedColor: '#34495E', 
          selectedTextColor: 'white' 
        }; 
        setMarkedDates(marks); 
      } else { 
        setRecords([]); 
        setRecordCounts({}); 
        setScheduledCounts({});
        setMarkedDates({}); 
        setCompletedRecordCount(0);
      } 
    } catch (error) { 
      console.error('데이터 로드 실패:', error); 
    } 
  };

  useEffect(() => {
    loadRecords();
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadRecords();
    });
    return unsubscribe;
  }, [navigation]);
  
  const handleDayPress = (day) => { 
    setSelected(day.dateString); 
    
    const marks = {}; 
    records.forEach(record => { 
      marks[record.date] = { marked: true, dotColor: '#34495E' }; 
    }); 
    
    marks[today] = { 
      ...marks[today],
      today: true,
      marked: true,
      dotColor: '#E74C3C'
    };
    
    marks[day.dateString] = { 
      ...marks[day.dateString], 
      selected: true, 
      selectedColor: '#34495E', 
      selectedTextColor: 'white' 
    }; 
    
    setMarkedDates(marks); 
  };

  const selectedRecords = records.filter(r => r.date === selected);
  const completedRecords = selectedRecords.filter(r => !r.type || r.type === 'completed');
  const scheduledRecords = selectedRecords.filter(r => r.type === 'scheduled');
  
  const isSunday = (dateString) => {
    const date = new Date(dateString);
    return date.getDay() === 0;
  };

  const isSaturday = (dateString) => {
    const date = new Date(dateString);
    return date.getDay() === 6;
  };

  const handleAddRecord = () => {
    navigation.navigate('기록', { selectedDate: selected });
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.headerSection}>
        <View style={styles.greetingContainer}>
          <Text style={styles.greetingText}>오늘도 새로운 방을 탈출해보세요</Text>
          <Text style={styles.subGreeting}>당신의 탈출 기록을 남겨보세요</Text>
        </View>
        <View style={styles.headerRight}>
          <View style={styles.totalCountBadge}>
            <Ionicons name="lock-closed" size={16} color="#34495E" />
            <Text style={styles.totalCountText}>+{completedRecordCount}</Text>
          </View>
        </View>
      </View>

      {/* 개발자 메뉴 토글 버튼 - 숨김 처리 */}
      <TouchableOpacity 
        onPress={() => {
          const now = Date.now();
          
          if (now - lastTapTime < 500) {
            const newTapCount = tapCount + 1;
            
            if (newTapCount >= 5) {  // 5번 탭으로 변경
              setShowDevMenu(!showDevMenu);
              setTapCount(0);
            } else {
              setTapCount(newTapCount);
            }
          } else {
            setTapCount(1);
          }
          
          setLastTapTime(now);
        }}
        style={styles.devMenuTrigger}
      >
        <Text style={styles.devMenuTriggerText}> </Text>
      </TouchableOpacity>

      {/* 개발자 메뉴 */}
      {showDevMenu && (
        <View style={styles.devMenu}>
          <Text style={styles.devMenuTitle}>🔧 개발자 옵션</Text>
          <TouchableOpacity 
            style={styles.devButton}
            onPress={async () => {
              const testRecords = [];
              const baseDate = new Date();
              
              for(let i = 0; i < 10; i++) {
                const recordDate = new Date(baseDate);
                recordDate.setDate(recordDate.getDate() - i);
                
                testRecords.push({
                  id: `test_${Date.now()}_${i}`,
                  date: recordDate.toISOString().split('T')[0],
                  type: 'completed',
                  themeName: `테스트 방탈출 ${i + 1}`,
                  location: `테스트 장소 ${i + 1}`,
                  result: ['성공', '실패', '포기'][i % 3],
                  hintCount: String(i % 4),
                  teamMemberNames: '테스트 팀원'
                });
              }
              
              const existing = await AsyncStorage.getItem('escapeRecords');
              const current = existing ? JSON.parse(existing) : [];
              const newRecords = [...current, ...testRecords];
              await AsyncStorage.setItem('escapeRecords', JSON.stringify(newRecords));
              loadRecords();
              Alert.alert('테스트 데이터', '10개의 테스트 기록이 추가되었습니다.');
            }}
          >
            <Ionicons name="add-circle" size={20} color="#666" />
            <Text style={styles.devButtonText}>테스트 데이터 추가</Text>
            <Text style={styles.devButtonSubtext}>샘플 기록 10개 추가</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.devButton, styles.dangerButton]}
            onPress={async () => {
              Alert.alert(
                '데이터 초기화',
                '모든 기록을 삭제하시겠습니까?',
                [
                  { text: '취소', style: 'cancel' },
                  { 
                    text: '삭제', 
                    style: 'destructive',
                    onPress: async () => {
                      await AsyncStorage.removeItem('escapeRecords');
                      loadRecords();
                    }
                  }
                ]
              );
            }}
          >
            <Ionicons name="trash" size={20} color="#E74C3C" />
            <Text style={[styles.devButtonText, { color: '#E74C3C' }]}>
              모든 데이터 삭제
            </Text>
            <Text style={styles.devButtonSubtext}>
              복구 불가
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.calendarContainer}>
        <Calendar
          current={currentDate}
          monthFormat={'yyyy년 M월'}
          markedDates={markedDates}
          onDayPress={handleDayPress}
          dayComponent={({date, state}) => {
            const dateString = date.dateString;
            const completedCount = recordCounts[dateString] || 0;
            const scheduledCount = scheduledCounts[dateString] || 0;
            const isSelected = selected === dateString;
            const isSun = isSunday(dateString);
            const isSat = isSaturday(dateString);
            const isToday = dateString === today;
            
            return (
              <TouchableOpacity 
                style={styles.dayContainer}
                onPress={() => handleDayPress({dateString})}
              >
                <View style={[
                  styles.dayCircle, 
                  isSelected && styles.selectedCircle,
                  isToday && styles.todayCircle
                ]}>
                  <Text style={[
                    styles.dayText,
                    isSun && styles.sundayText,
                    isSat && styles.saturdayText,
                    isSelected && styles.selectedDayText,
                    isToday && styles.todayText,
                    (completedCount > 0 || scheduledCount > 0) && styles.hasRecordText
                  ]}>
                    {date.day}
                  </Text>
                </View>
                
                {completedCount > 0 && (
                  <View style={[styles.countBadge, { bottom: scheduledCount > 0 ? 12 : 0 }]}>
                    <Ionicons name="lock-closed" size={8} color="#666" />
                    <Text style={styles.countText}>+{completedCount}</Text>
                  </View>
                )}
                
                {scheduledCount > 0 && (
                  <View style={[styles.countBadge, styles.scheduledBadge, { bottom: 0 }]}>
                    <Ionicons name="notifications-outline" size={8} color="#7F8C8D" />
                    <Text style={styles.scheduledText}>+{scheduledCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          }}
          theme={{
            backgroundColor: '#ffffff',
            calendarBackground: '#ffffff',
            textSectionTitleColor: '#2C3E50',
            todayTextColor: '#E74C3C',
            dayTextColor: '#2C3E50',
            textDisabledColor: '#BDC3C7',
            arrowColor: '#34495E',
            monthTextColor: '#2C3E50',
            textDayFontWeight: '500',
            textMonthFontWeight: '600',
            textDayHeaderFontWeight: '500',
          }}
        />
      </View>
      
      <View style={styles.selectedDateContainer}>
        <Text style={styles.selectedDateTitle}>
          {selected === today ? '오늘' : selected} 기록
        </Text>
        
        {/* 예약된 방탈출 */}
        {scheduledRecords.length > 0 && (
          <View style={styles.recordSection}>
            <Text style={styles.recordSectionTitle}>
              <Ionicons name="time-outline" size={16} color="#7F8C8D" /> 예정된 방탈출
            </Text>
            {scheduledRecords.map((record, index) => (
              <TouchableOpacity 
                key={record.id || `scheduled-${index}`} 
                style={[styles.recordCard, styles.scheduledCard]}
                onPress={() => navigation.navigate('RecordDetail', { record })}
              >
                <View>
                  <Text style={styles.roomTitle}>{record.themeName}</Text>
                  <Text style={styles.roomLocation}>{record.location}</Text>
                  <View style={styles.tagContainer}>
                    <View style={[styles.tag, styles.scheduledTag]}>
                      <Text style={styles.tagText}>예약</Text>
                    </View>
                    {record.hasReminder && (
                      <View style={[styles.tag, styles.reminderTag]}>
                        <Ionicons name="notifications" size={10} color="#3498DB" />
                        <Text style={styles.tagText}> 알림</Text>
                      </View>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
        
        {/* 완료된 방탈출 */}
        {completedRecords.length > 0 && (
          <View style={styles.recordSection}>
            {scheduledRecords.length > 0 && (
              <Text style={styles.recordSectionTitle}>
                <Ionicons name="lock-closed" size={16} color="#34495E" /> 완료된 방탈출
              </Text>
            )}
            {completedRecords.map((record, index) => (
              <TouchableOpacity 
                key={record.id || `completed-${index}`} 
                style={styles.recordCard}
                onPress={() => navigation.navigate('RecordDetail', { record })}
              >
                <View>
                  <Text style={styles.roomTitle}>{record.themeName}</Text>
                  <Text style={styles.roomLocation}>{record.location}</Text>
                  <View style={styles.tagContainer}>
                    {record.teamMemberCount && (
                      <View style={styles.tag}>
                        <Text style={styles.tagText}>{record.teamMemberCount}인</Text>
                      </View>
                    )}
                    <View style={[
                      styles.tag, 
                      record.result === '성공' ? styles.successTag : 
                      record.result === '실패' ? styles.failTag : styles.giveupTag
                    ]}>
                      <Text style={styles.tagText}>
                        {record.result} {record.result === '성공' && '✓'}
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
        
        {selectedRecords.length === 0 && (
          <Text style={styles.noRecord}>기록이 없습니다</Text>
        )}
      </View>
      
      <TouchableOpacity 
        style={styles.fab}
        onPress={handleAddRecord}
      >
        <Ionicons name="add" size={30} color="white" />
      </TouchableOpacity>
      
    </ScrollView>
  );
}
// 메인 App 컴포넌트
export default function App() {
  const [isLocked, setIsLocked] = useState(false);
  const [isCheckingLock, setIsCheckingLock] = useState(true);
  
  // 앱 시작시 설정 확인
  useEffect(() => {
    checkAppLock();
    registerForPushNotificationsAsync();
  }, []);

  const checkAppLock = async () => {
    try {
      const settings = await AsyncStorage.getItem('securitySettings');
      if (settings) {
        const parsed = JSON.parse(settings);
        if (parsed.appLockEnabled && parsed.appPassword) {
          setIsLocked(true);
        }
      }
    } catch (error) {
      console.error('앱 잠금 확인 실패:', error);
    } finally {
      setIsCheckingLock(false);
    }
  };
  
  if (isCheckingLock) {
    return (
      <View style={styles.centerContainer}>
        <Ionicons name="lock-closed" size={60} color="#34495E" />
      </View>
    );
  }
  
  if (isLocked) {
    return <AppLockScreen onUnlock={() => setIsLocked(false)} />;
  }

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          tabBarIcon: ({ focused, color, size }) => {
            let iconName;
            if (route.name === '홈') {
              iconName = focused ? 'home' : 'home-outline';
            } else if (route.name === '검색') {
              iconName = focused ? 'search' : 'search-outline';
            } else if (route.name === '기록') {
              iconName = focused ? 'create' : 'create-outline';
            } else if (route.name === '북마크') {
              iconName = focused ? 'bookmark' : 'bookmark-outline';
            } else if (route.name === '통계') {
              iconName = focused ? 'bar-chart' : 'bar-chart-outline';
            } else if (route.name === '설정') {
              iconName = focused ? 'settings' : 'settings-outline';
            }
            return <Ionicons name={iconName} size={size} color={color} />;
          },
          tabBarActiveTintColor: '#34495E',
          tabBarInactiveTintColor: '#95A5A6',
          headerStyle: {
            backgroundColor: '#34495E',
          },
          headerTintColor: '#fff',
          headerTitleStyle: {
            fontWeight: '600',
          },
        })}
      >
        <Tab.Screen name="홈" component={HomeStack} options={{ title: '룸다이어리' }} />
        <Tab.Screen name="검색" component={SearchScreen} />
        <Tab.Screen name="기록" component={AddRecordScreen} />
        <Tab.Screen name="북마크" component={BookmarkScreen} />
        <Tab.Screen name="통계" component={StatsScreen} />
        <Tab.Screen name="설정" component={SettingsScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

// 스타일
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  lockScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  lockTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#2C3E50',
    marginTop: 20,
  },
  lockSubtitle: {
    fontSize: 14,
    color: '#7F8C8D',
    marginTop: 8,
  },
  headerSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#ECF0F1',
  },
  greetingContainer: {
    flex: 1,
  },
  greetingText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 4,
  },
  subGreeting: {
    fontSize: 13,
    color: '#7F8C8D',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF9E6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FFD700',
  },
  premiumText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#F39C12',
    marginLeft: 4,
  },
  totalCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  totalCountText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#34495E',
    marginLeft: 4,
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF5E7',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F8C471',
  },
  warningText: {
    flex: 1,
    fontSize: 13,
    color: '#E67E22',
    marginLeft: 8,
    fontWeight: '500',
  },
  devMenuTrigger: {
    alignItems: 'center',
    padding: 5,
    backgroundColor: '#F8F9FA',
  },
  devMenuTriggerText: {
    fontSize: 10,
    color: '#BDC3C7',
  },
  devMenu: {
    backgroundColor: '#2C3E50',
    margin: 10,
    padding: 15,
    borderRadius: 10,
  },
  devMenuTitle: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 15,
  },
  devButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
  },
  premiumActive: {
    backgroundColor: '#FFF9E6',
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  dangerButton: {
    backgroundColor: '#FADBD8',
    borderWidth: 1,
    borderColor: '#E74C3C',
  },
  devButtonText: {
    marginLeft: 10,
    fontSize: 14,
    fontWeight: '600',
    color: '#2C3E50',
    flex: 1,
  },
  devButtonSubtext: {
    fontSize: 11,
    color: '#7F8C8D',
  },
  calendarContainer: {
    backgroundColor: 'white',
    paddingBottom: 10,
  },
  dayContainer: {
    width: 35,
    height: 45,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dayCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedCircle: {
    backgroundColor: '#34495E',
  },
  todayCircle: {
    borderWidth: 2,
    borderColor: '#E74C3C',
  },
  dayText: {
    fontSize: 14,
    color: '#2C3E50',
  },
  sundayText: {
    color: '#E74C3C',
  },
  saturdayText: {
    color: '#3498DB',
  },
  selectedDayText: {
    color: 'white',
    fontWeight: '600',
  },
  todayText: {
    fontWeight: '600',
  },
  hasRecordText: {
    fontWeight: '600',
  },
  countBadge: {
    position: 'absolute',
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF5E7',
    borderRadius: 6,
    paddingHorizontal: 3,
    paddingVertical: 1,
  },
  countText: {
    fontSize: 8,
    color: '#666',
    marginLeft: 1,
    fontWeight: '600',
  },
  scheduledBadge: {
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#ECF0F1',
  },
  scheduledText: {
    fontSize: 8,
    color: '#7F8C8D',
    marginLeft: 1,
    fontWeight: '600',
  },
  disabledText: {
    color: '#BDC3C7',
  },
  selectedDateContainer: {
    padding: 20,
  },
  selectedDateTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 15,
  },
  recordSection: {
    marginBottom: 20,
  },
  recordSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#7F8C8D',
    marginBottom: 10,
  },
  noRecord: {
    textAlign: 'center',
    color: '#95A5A6',
    paddingVertical: 30,
  },
  recordCard: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 15,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  scheduledCard: {
    borderWidth: 1,
    borderColor: '#ECF0F1',
    borderStyle: 'dashed',
  },
  roomTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
  },
  roomLocation: {
    fontSize: 14,
    color: '#7F8C8D',
    marginTop: 4,
  },
  tagContainer: {
    flexDirection: 'row',
    marginTop: 10,
  },
  tag: {
    backgroundColor: '#ECF0F1',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  successTag: {
    backgroundColor: '#D5F4E6',
  },
  failTag: { 
    backgroundColor: '#FADBD8', 
  }, 
  giveupTag: { 
    backgroundColor: '#E5E7E9', 
  },
  scheduledTag: {
    backgroundColor: '#F8F9FA',
  },
  reminderTag: {
    backgroundColor: '#EBF5FB',
  },
  tagText: {
    fontSize: 11,
    color: '#34495E',
    fontWeight: '500',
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
  // 프리미엄 모달 스타일
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  premiumModal: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 1,
  },
  premiumHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  premiumTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#2C3E50',
    marginTop: 12,
  },
  premiumPrice: {
    fontSize: 20,
    fontWeight: '700',
    color: '#E74C3C',
    marginTop: 8,
  },
  premiumFeatures: {
    marginBottom: 24,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  featureText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3E50',
    marginLeft: 12,
    flex: 1,
  },
  featureSubtext: {
    fontSize: 13,
    color: '#7F8C8D',
    marginLeft: 32,
    marginTop: 2,
  },
  subscribeButton: {
    backgroundColor: '#34495E',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  subscribeButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
  },
  disclaimer: {
    textAlign: 'center',
    fontSize: 12,
    color: '#95A5A6',
    lineHeight: 18,
  },
});


