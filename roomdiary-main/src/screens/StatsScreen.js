import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width } = Dimensions.get('window');

// 세련된 색상 팔레트 - 그레이시 톤
const colors = {
  // 배경색
  background: '#FAFBFC',
  white: '#FFFFFF',
  
  // 텍스트 색상
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textLight: '#94A3B8',
  
  // 포인트 색상 - 스틸 블루 (네이비와 그레이 중간)
  accent: '#475569',
  accentLight: '#64748B',
  
  // 결과 카드 색상 (채도 낮춤)
  success: '#DCFCE7',
  successText: '#14532D',
  fail: '#FEE2E2',
  failText: '#7F1D1D',
  giveUp: '#F1F5F9',
  giveUpText: '#475569',
  
  // 테두리, 구분선
  border: 'rgba(0, 0, 0, 0.05)',
  divider: '#E5E7EB',
};

export default function StatsScreen({ navigation }) {
  const [stats, setStats] = useState({
    totalRecords: 0,
    successCount: 0,
    failCount: 0,
    giveUpCount: 0,
    successRate: 0,
    avgHints: 0,
    avgTime: 0,
    mostPlayedTheme: '',
    monthlyData: {},
    regionData: {},
    mostActiveMonth: '',
    mostActiveDay: '',
    consecutiveDays: 0,
    topTeammates: [],
    weekdayData: {}
  });
  useEffect(() => {
    loadStats();

    const unsubscribe = navigation.addListener('focus', () => {
      loadStats();
    });

    return unsubscribe;
  }, [navigation]);

  const loadStats = async () => {
    try {
      const data = await AsyncStorage.getItem('escapeRecords');
      if (data) {
        const records = JSON.parse(data);
        calculateStats(records);
      }
    } catch (error) {
      console.error('통계 로드 실패:', error);
    }
  };

const calculateStats = (records) => {
  // 예약된 기록은 제외하고 완료된 기록만 필터링
  const completedRecords = records.filter(r => r.type !== 'scheduled');
  
  if (completedRecords.length === 0) {
    setStats({
      totalRecords: 0,
      successCount: 0,
      failCount: 0,
      giveUpCount: 0,
      successRate: 0,
      avgHints: 0,
      avgTime: 0,
      mostActiveMonth: '',
      mostActiveDay: '',
      consecutiveDays: 0,
      topTeammates: [],
      monthlyData: {},
      regionData: {},
      weekdayData: {}
    });
    return;
  }

  // 기본 통계 (완료된 기록만)
  const totalRecords = completedRecords.length;
  const successCount = completedRecords.filter(r => r.result === '성공').length;
  const failCount = completedRecords.filter(r => r.result === '실패').length;
  const giveUpCount = completedRecords.filter(r => r.result === '중도포기').length;
  const successRate = totalRecords > 0 ? Math.round((successCount / totalRecords) * 100) : 0;

  // 평균 힌트 (완료된 기록만)
  const hintsArray = completedRecords.filter(r => r.hintCount).map(r => parseInt(r.hintCount) || 0);
  const avgHints = hintsArray.length > 0 
    ? (hintsArray.reduce((a, b) => a + b, 0) / hintsArray.length).toFixed(1)
    : 0;

  // 평균 남은시간 (완료된 기록만)
  const timeArray = completedRecords.filter(r => r.time && (r.time.minutes || r.time.hours))
    .map(r => {
      const hours = parseInt(r.time.hours) || 0;
      const minutes = parseInt(r.time.minutes) || 0;
      return hours * 60 + minutes;
    });
  const avgTime = timeArray.length > 0
    ? Math.round(timeArray.reduce((a, b) => a + b, 0) / timeArray.length)
    : 0;

  // 월별 데이터 (완료된 기록만)
  const monthlyData = {};
  let mostActiveMonth = '';
  let maxMonthCount = 0;
  
  completedRecords.forEach(r => {
    if (r.date) {
      const date = new Date(r.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { total: 0, success: 0 };
      }
      
      monthlyData[monthKey].total++;
      if (r.result === '성공') {
        monthlyData[monthKey].success++;
      }
      
      if (monthlyData[monthKey].total > maxMonthCount) {
        maxMonthCount = monthlyData[monthKey].total;
        const [year, month] = monthKey.split('-');
        mostActiveMonth = `${year}년 ${parseInt(month)}월`;
      }
    }
  });

  // 요일별 데이터 (완료된 기록만)
  const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
  const weekdayData = {};
  let mostActiveDay = '';
  let maxDayCount = 0;
  
  completedRecords.forEach(r => {
    if (r.date) {
      const date = new Date(r.date);
      const dayIndex = date.getDay();
      const dayName = weekdays[dayIndex];
      
      weekdayData[dayName] = (weekdayData[dayName] || 0) + 1;
      
      if (weekdayData[dayName] > maxDayCount) {
        maxDayCount = weekdayData[dayName];
        mostActiveDay = dayName + '요일';
      }
    }
  });

  // 연속 플레이 일수 (완료된 기록만)
  const sortedDates = [...new Set(completedRecords.map(r => r.date))].sort();
  let maxConsecutive = 0;
  let currentConsecutive = 1;
  
  for (let i = 1; i < sortedDates.length; i++) {
    const prevDate = new Date(sortedDates[i - 1]);
    const currDate = new Date(sortedDates[i]);
    const diffTime = Math.abs(currDate - prevDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
      currentConsecutive++;
      maxConsecutive = Math.max(maxConsecutive, currentConsecutive);
    } else {
      currentConsecutive = 1;
    }
  }
  maxConsecutive = Math.max(maxConsecutive, 1);

  // 팀원 통계 (완료된 기록만)
  const teammateCount = {};
  completedRecords.forEach(r => {
    if (r.teamMemberNames) {
      const teammates = r.teamMemberNames.split(',').map(name => name.trim());
      teammates.forEach(teammate => {
        if (teammate) {
          teammateCount[teammate] = (teammateCount[teammate] || 0) + 1;
        }
      });
    }
  });
  
  const topTeammates = Object.entries(teammateCount)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 3)
    .map(([name, count]) => ({ name, count }));

  // 지역별 데이터 (완료된 기록만)
  const regionData = {};
  completedRecords.forEach(r => {
    if (r.region) {
      regionData[r.region] = (regionData[r.region] || 0) + 1;
    }
  });
    setStats({
      totalRecords,
      successCount,
      failCount,
      giveUpCount,
      successRate,
      avgHints,
      avgTime,
      mostActiveMonth,
      mostActiveDay,
      consecutiveDays: maxConsecutive,
      topTeammates,
      monthlyData,
      regionData,
      weekdayData
    });
  };

  const StatCard = ({ title, value, icon, index = 0 }) => {
    // 카드별 미묘한 배경색 차이
    const cardBgColors = [
      '#FFFFFF',
      'rgba(248, 250, 252, 1)',
      'rgba(241, 245, 249, 1)',
      'rgba(248, 250, 252, 1)',
    ];
    
    return (
      <View style={[styles.statCard, { backgroundColor: cardBgColors[index % 4] }]}>
        <View style={styles.statHeader}>
          <Ionicons name={icon} size={16} color={colors.accent} />
          <Text style={styles.statTitle}>{title}</Text>
        </View>
        <Text style={styles.statValue}>{value}</Text>
      </View>
    );
  };

  const getRecentMonths = () => {
    const months = Object.keys(stats.monthlyData).sort().slice(-6);
    return months.map(month => {
      const [year, m] = month.split('-');
      return {
        label: `${parseInt(m)}월`,
        total: stats.monthlyData[month].total,
        success: stats.monthlyData[month].success
      };
    });
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>통계</Text>
        <Text style={styles.headerSubtitle}>나의 방탈출 기록 분석</Text>
      </View>

      {/* 요약 통계 */}
      <View style={styles.summarySection}>
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>총 방탈출 횟수</Text>
          <Text style={styles.totalValue}>{stats.totalRecords}회</Text>
          <View style={styles.totalDivider} />
          <Text style={styles.totalSubtext}>
            최근 30일 기준 평균보다 {stats.totalRecords > 10 ? '높음' : '낮음'}
          </Text>
        </View>
        
        <View style={styles.resultContainer}>
          <View style={[styles.resultCard, { backgroundColor: colors.success }]}>
            <Text style={[styles.resultLabel, { color: colors.successText }]}>성공</Text>
            <Text style={[styles.resultValue, { color: colors.successText }]}>{stats.successCount}</Text>
          </View>
          <View style={[styles.resultCard, { backgroundColor: colors.fail }]}>
            <Text style={[styles.resultLabel, { color: colors.failText }]}>실패</Text>
            <Text style={[styles.resultValue, { color: colors.failText }]}>{stats.failCount}</Text>
          </View>
          <View style={[styles.resultCard, { backgroundColor: colors.giveUp }]}>
            <Text style={[styles.resultLabel, { color: colors.giveUpText }]}>중도포기</Text>
            <Text style={[styles.resultValue, { color: colors.giveUpText }]}>{stats.giveUpCount}</Text>
          </View>
        </View>
      </View>

      {/* 성과 지표 */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>성과 지표</Text>
          <Text style={styles.sectionSubtitle}>평균 대비 분석</Text>
        </View>
        
        {/* 무료 사용자 통계 */}
        <View style={styles.freeStatsContainer}>
          <View style={styles.mainStatCard}>
            <View style={styles.mainStatHeader}>
              <View style={styles.iconContainer}>
                <Ionicons name="trophy" size={20} color={colors.accent} />
              </View>
              <Text style={styles.mainStatTitle}>성공률</Text>
            </View>
            <Text style={styles.mainStatValue}>{stats.successRate}%</Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${stats.successRate}%` }]} />
            </View>
          </View>
          
          <View style={styles.mainStatCard}>
            <View style={styles.mainStatHeader}>
              <View style={styles.iconContainer}>
                <Ionicons name="time" size={20} color={colors.accent} />
              </View>
              <Text style={styles.mainStatTitle}>평균 남은시간</Text>
            </View>
            <Text style={styles.mainStatValue}>{stats.avgTime}분</Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${Math.min(stats.avgTime / 60 * 100, 100)}%` }]} />
            </View>
          </View>
        </View>

        {/* 상세 통계 */}
        <View style={styles.premiumStatsGrid}>
          <StatCard
            title="평균 힌트"
            value={`${stats.avgHints}개`}
            icon="bulb"
            index={0}
          />
          <StatCard
            title="최다 활동"
            value={stats.mostActiveMonth || '-'}
            icon="calendar"
            index={1}
          />
          <StatCard
            title="선호 요일"
            value={stats.mostActiveDay || '-'}
            icon="today"
            index={2}
          />
          <StatCard
            title="연속 기록"
            value={`${stats.consecutiveDays || 0}일`}
            icon="flame"
            index={3}
          />
        </View>
      </View>

      {/* 월별 트렌드 */}
      {Object.keys(stats.monthlyData).length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>월별 활동</Text>
            <Text style={styles.sectionSubtitle}>최근 6개월</Text>
          </View>
          <View style={styles.chartCard}>
            <View style={styles.monthlyContainer}>
              {getRecentMonths().map((month, index) => {
                const maxValue = Math.max(...getRecentMonths().map(m => m.total), 1);
                const barHeight = (month.total / maxValue) * 80;
                const successHeight = month.success > 0 ? (month.success / maxValue) * 80 : 0;
                
                return (
                  <View key={index} style={styles.monthBar}>
                    <View style={styles.barContainer}>
                      <View 
                        style={[
                          styles.bar, 
                          { 
                            height: barHeight,
                            backgroundColor: colors.border
                          }
                        ]}
                      />
                      <View 
                        style={[
                          styles.bar, 
                          { 
                            height: successHeight,
                            backgroundColor: colors.accent,
                            position: 'absolute',
                            bottom: 0
                          }
                        ]}
                      />
                    </View>
                    <Text style={styles.monthLabel}>{month.label}</Text>
                    <Text style={styles.monthValue}>{month.total}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      )}

      {/* 지역별 통계 */}
      {Object.keys(stats.regionData).length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>지역별 방문</Text>
            <Text style={styles.sectionSubtitle}>TOP 5</Text>
          </View>
          <View style={styles.listCard}>
            {Object.entries(stats.regionData)
              .sort(([,a], [,b]) => b - a)
              .slice(0, 5)
              .map(([region, count], index) => (
                <View key={region} style={[
                  styles.regionItem,
                  index === Object.entries(stats.regionData).length - 1 && styles.lastItem
                ]}>
                  <View style={styles.regionRank}>
                    <Text style={styles.rankText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.regionName}>{region}</Text>
                  <View style={styles.regionBar}>
                    <View 
                      style={[
                        styles.regionProgress,
                        { width: `${(count / stats.totalRecords) * 100}%` }
                      ]}
                    />
                  </View>
                  <Text style={styles.regionCount}>{count}회</Text>
                </View>
              ))}
          </View>
        </View>
      )}

      {/* 팀원 통계 */}
      {stats.topTeammates && stats.topTeammates.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>베스트 팀원</Text>
            <Text style={styles.sectionSubtitle}>함께한 횟수 TOP 3</Text>
          </View>
          <View style={styles.listCard}>
            {stats.topTeammates.map((teammate, index) => (
              <View key={index} style={[
                styles.teammateItem,
                index === stats.topTeammates.length - 1 && styles.lastItem
              ]}>
                <View style={[
                  styles.teammateRank,
                  index === 0 && styles.goldRank,
                  index === 1 && styles.silverRank,
                  index === 2 && styles.bronzeRank
                ]}>
                  <Ionicons 
                    name="trophy" 
                    size={16} 
                    color={index === 0 ? '#FFB800' : index === 1 ? '#B8BFC6' : '#CD7F32'} 
                  />
                </View>
                <View style={styles.teammateInfo}>
                  <Text style={styles.teammateName}>{teammate.name}</Text>
                  <Text style={styles.teammateCount}>{teammate.count}회 함께</Text>
                </View>
                <View style={styles.teammateBadge}>
                  <Text style={styles.badgeText}>
                    {Math.round((teammate.count / stats.totalRecords) * 100)}%
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* 요일별 활동 패턴 */}
      {Object.keys(stats.weekdayData || {}).length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>요일별 패턴</Text>
            <Text style={styles.sectionSubtitle}>주간 활동 분포</Text>
          </View>
          <View style={styles.chartCard}>
            <View style={styles.weekdayContainer}>
              {['일', '월', '화', '수', '목', '금', '토'].map((day) => {
                const count = stats.weekdayData[day] || 0;
                const maxCount = Math.max(...Object.values(stats.weekdayData));
                const height = maxCount > 0 ? (count / maxCount) * 60 : 0;
                const isWeekend = day === '토' || day === '일';
                
                return (
                  <View key={day} style={styles.weekdayBar}>
                    <View style={styles.weekdayBarWrapper}>
                      <View 
                        style={[
                          styles.weekdayBarFill,
                          { 
                            height: height,
                            backgroundColor: isWeekend ? colors.accentLight : colors.accent
                          }
                        ]} 
                      />
                    </View>
                    <Text style={[
                      styles.weekdayLabel,
                      isWeekend && styles.weekendLabel
                    ]}>{day}</Text>
                    {count > 0 && <Text style={styles.weekdayCount}>{count}</Text>}
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      )}

      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.white,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: 4,
  },
  summarySection: {
    padding: 20,
  },
  totalCard: {
    backgroundColor: colors.accent,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  totalLabel: {
    color: colors.white,
    fontSize: 12,
    opacity: 0.9,
    fontWeight: '500',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  totalValue: {
    color: colors.white,
    fontSize: 32,
    fontWeight: '700',
    marginTop: 8,
  },
  totalDivider: {
    width: 40,
    height: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    marginVertical: 12,
  },
  totalSubtext: {
    color: colors.white,
    fontSize: 12,
    opacity: 0.8,
  },
  resultContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  resultCard: {
    flex: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  resultLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  resultValue: {
    fontSize: 24,
    fontWeight: '700',
    marginTop: 4,
  },
  section: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  sectionHeader: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 2,
  },
  freeStatsContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  mainStatCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  mainStatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(71, 85, 105, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainStatTitle: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  mainStatValue: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  progressBar: {
    height: 6,
    backgroundColor: colors.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 3,
  },
  premiumLockCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 20,
    marginTop: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
  },
  lockIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  premiumLockContent: {
    flex: 1,
  },
  premiumLockText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  premiumLockSubtext: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  premiumStatsGrid: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    borderRadius: 12,
    padding: 16,
    width: (width - 52) / 2,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
    elevation: 1,
  },
  statHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statTitle: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 10,
  },
  chartCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  monthlyContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 120,
  },
  monthBar: {
    flex: 1,
    alignItems: 'center',
  },
  barContainer: {
    width: 32,
    height: 80,
    justifyContent: 'flex-end',
    position: 'relative',
  },
  bar: {
    width: '100%',
    borderRadius: 4,
  },
  monthLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 8,
    fontWeight: '500',
  },
  monthValue: {
    fontSize: 10,
    color: colors.textLight,
    marginTop: 2,
  },
  listCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  regionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  regionRank: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  rankText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.accent,
  },
  regionName: {
    width: 70,
    fontSize: 14,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  regionBar: {
    flex: 1,
    height: 6,
    backgroundColor: colors.background,
    borderRadius: 3,
    marginHorizontal: 12,
    overflow: 'hidden',
  },
  regionProgress: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 3,
  },
  regionCount: {
    fontSize: 13,
    color: colors.textSecondary,
    width: 40,
    textAlign: 'right',
    fontWeight: '500',
  },
  teammateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  teammateRank: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  goldRank: {
    backgroundColor: '#FFF7ED',
  },
  silverRank: {
    backgroundColor: '#F8FAFC',
  },
  bronzeRank: {
    backgroundColor: '#FEF3E7',
  },
  teammateInfo: {
    flex: 1,
  },
  teammateName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  teammateCount: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  teammateBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: colors.background,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.accent,
  },
  weekdayContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
  },
  weekdayBar: {
    alignItems: 'center',
    flex: 1,
  },
  weekdayBarWrapper: {
    width: 28,
    height: 60,
    justifyContent: 'flex-end',
  },
  weekdayBarFill: {
    width: '100%',
    borderRadius: 4,
    minHeight: 2,
  },
  weekdayLabel: {
    fontSize: 12,
    color: colors.textPrimary,
    marginTop: 8,
    fontWeight: '600',
  },
  weekendLabel: {
    color: colors.accent,
  },
  weekdayCount: {
    fontSize: 10,
    color: colors.textLight,
    marginTop: 2,
  },
  lastItem: {
    borderBottomWidth: 0,
  },
});
