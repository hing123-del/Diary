import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Platform,
  Switch,
  TextInput,
  Modal
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import * as LocalAuthentication from 'expo-local-authentication';

export default function SettingsScreen({ navigation }) {
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [lastBackupDate, setLastBackupDate] = useState(null);
  const [recordCount, setRecordCount] = useState(0);


  const [appLockEnabled, setAppLockEnabled] = useState(false);
  const [appPassword, setAppPassword] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showCurrentPasswordModal, setShowCurrentPasswordModal] = useState(false);
  const [showNewPasswordModal, setShowNewPasswordModal] = useState(false);
  const [currentPasswordInput, setCurrentPasswordInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [isBiometricAvailable, setIsBiometricAvailable] = useState(false);

  useEffect(() => {
    loadBackupInfo();
    loadSecuritySettings();
    checkBiometric();

    const unsubscribe = navigation.addListener('focus', () => {
      loadBackupInfo();
    });
    return unsubscribe;
  }, [navigation]);

  const checkBiometric = async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      setIsBiometricAvailable(hasHardware && isEnrolled);
    } catch (error) {
      console.log('Biometric check error:', error);
      setIsBiometricAvailable(false);
    }
  };

  const loadSecuritySettings = async () => {
    try {
      const settings = await AsyncStorage.getItem('securitySettings');
      if (settings) {
        const parsed = JSON.parse(settings);
        setAppLockEnabled(parsed.appLockEnabled || false);
        setAppPassword(parsed.appPassword || '');
        setBiometricEnabled(parsed.biometricEnabled || false);
      }
    } catch (error) {
      console.error('보안 설정 로드 실패:', error);
    }
  };

  const loadBackupInfo = async () => {
    try {
      const backupDate = await AsyncStorage.getItem('lastBackupDate');
      if (backupDate) setLastBackupDate(backupDate);

      const records = await AsyncStorage.getItem('escapeRecords');
      if (records) setRecordCount(JSON.parse(records).length);
    } catch (error) {
      console.error('백업 정보 로드 실패:', error);
    }
  };

  const handleAppLockToggle = async (value) => {
    if (value && !appPassword) {
      setShowPasswordModal(true);
    } else if (!value) {
      Alert.alert(
        '앱 잠금 해제',
        '정말 앱 잠금을 해제하시겠습니까?',
        [
          { text: '취소', style: 'cancel' },
          {
            text: '해제',
            style: 'destructive',
            onPress: async () => {
              setAppLockEnabled(false);
              setAppPassword('');
              setBiometricEnabled(false);
              await AsyncStorage.removeItem('securitySettings');
            }
          }
        ]
      );
    }
  };

  const handleCurrentPasswordCheck = () => {
    if (currentPasswordInput === appPassword) {
      setShowCurrentPasswordModal(false);
      setCurrentPasswordInput('');
      setShowNewPasswordModal(true);
    } else {
      Alert.alert('오류', '현재 비밀번호가 일치하지 않습니다.');
      setCurrentPasswordInput('');
    }
  };

  const handleInitialPasswordSet = async () => {
    if (passwordInput.length < 4) {
      Alert.alert('오류', '비밀번호는 최소 4자리 이상이어야 합니다.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      Alert.alert('오류', '비밀번호가 일치하지 않습니다.');
      return;
    }
    const settings = { appLockEnabled: true, appPassword: passwordInput, biometricEnabled: false };
    await AsyncStorage.setItem('securitySettings', JSON.stringify(settings));
    setAppPassword(passwordInput);
    setAppLockEnabled(true);
    setShowPasswordModal(false);
    setPasswordInput('');
    setConfirmPasswordInput('');
    Alert.alert('설정 완료', '앱 잠금이 설정되었습니다.');
    loadSecuritySettings();
  };

  const handleNewPasswordSet = async () => {
    if (passwordInput.length < 4) {
      Alert.alert('오류', '새 비밀번호는 최소 4자리 이상이어야 합니다.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      Alert.alert('오류', '새 비밀번호가 일치하지 않습니다.');
      return;
    }
    const settings = { appLockEnabled: true, appPassword: passwordInput, biometricEnabled: biometricEnabled };
    await AsyncStorage.setItem('securitySettings', JSON.stringify(settings));
    setAppPassword(passwordInput);
    setShowNewPasswordModal(false);
    setPasswordInput('');
    setConfirmPasswordInput('');
    Alert.alert('변경 완료', '비밀번호가 변경되었습니다.');
    loadSecuritySettings();
  };

  const handleBiometricToggle = async (value) => {
    if (value && !appLockEnabled) {
      Alert.alert('알림', '먼저 앱 잠금을 설정해주세요.');
      return;
    }
    setBiometricEnabled(value);
    const settings = { appLockEnabled, appPassword, biometricEnabled: value };
    await AsyncStorage.setItem('securitySettings', JSON.stringify(settings));
  };

  const exportData = async () => {
    setIsBackingUp(true);
    try {
      const records = await AsyncStorage.getItem('escapeRecords');
      if (!records || JSON.parse(records).length === 0) {
        Alert.alert('알림', '백업할 데이터가 없습니다.');
        setIsBackingUp(false);
        return;
      }
      const parsed = JSON.parse(records);
      const backupData = {
        version: '1.0',
        appName: 'RoomDiary',
        exportDate: new Date().toISOString(),
        recordCount: parsed.length,
        records: parsed
      };
      const fileName = `roomdiary_backup_${new Date().toISOString().split('T')[0]}.json`;
      const fileUri = FileSystem.documentDirectory + fileName;

      await FileSystem.writeAsStringAsync(fileUri, JSON.stringify(backupData, null, 2));

      const sharingAvailable = await Sharing.isAvailableAsync();
      if (sharingAvailable) {
        try {
          await Sharing.shareAsync(fileUri, {
            mimeType: 'application/json',
            dialogTitle: '백업 파일 저장',
            UTI: 'public.json'
          });
          const now = new Date().toLocaleString('ko-KR');
          await AsyncStorage.setItem('lastBackupDate', now);
          setLastBackupDate(now);
          loadBackupInfo();
          Alert.alert('백업 완료', `${backupData.recordCount}개의 기록이 저장되었습니다.\n파일명: ${fileName}`);
        } catch {
          // 공유 취소
        }
      } else {
        Alert.alert('오류', '공유 기능을 사용할 수 없습니다.');
      }
    } catch (error) {
      console.error('백업 실패:', error);
      Alert.alert('오류', '백업 중 문제가 발생했습니다.\n' + error.message);
    } finally {
      setIsBackingUp(false);
    }
  };

  const importData = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/plain', '*/*'],
        copyToCacheDirectory: true
      });

      if (result.type === 'cancel' || result.canceled) return;

      if (result.type === 'success' || result.assets) {
        setIsRestoring(true);
        const fileUri = result.assets ? result.assets[0].uri : result.uri;

        const fileContent = await FileSystem.readAsStringAsync(fileUri);
        const backupData = JSON.parse(fileContent);

        if (!backupData.records || backupData.appName !== 'RoomDiary') {
          Alert.alert('오류', '올바른 백업 파일이 아닙니다.');
          setIsRestoring(false);
          return;
        }

        Alert.alert(
          '복원 확인',
          `${backupData.recordCount}개의 기록을 복원하시겠습니까?`,
          [
            { text: '취소', style: 'cancel', onPress: () => setIsRestoring(false) },
            {
              text: '복원',
              style: 'destructive',
              onPress: async () => {
                try {
                  await AsyncStorage.setItem('escapeRecords', JSON.stringify(backupData.records));
                  Alert.alert('복원 완료', `${backupData.recordCount}개의 기록이 복원되었습니다.`);
                  loadBackupInfo();
                  navigation.navigate('홈');
                } catch {
                  Alert.alert('오류', '복원 중 문제가 발생했습니다.');
                } finally {
                  setIsRestoring(false);
                }
              }
            }
          ]
        );
      }
    } catch (error) {
      console.error('복원 실패:', error);
      Alert.alert('오류', '파일을 불러오는 중 문제가 발생했습니다.');
      setIsRestoring(false);
    }
  };

  const clearAllData = () => {
    Alert.alert(
      '⚠️ 데이터 초기화',
      '모든 기록이 삭제됩니다. 이 작업은 되돌릴 수 없습니다.',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '초기화',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.removeItem('escapeRecords');
              await AsyncStorage.removeItem('lastBackupDate');
              setRecordCount(0);
              setLastBackupDate(null);
              Alert.alert('초기화 완료', '모든 데이터가 삭제되었습니다.');
              navigation.navigate('홈');
            } catch (e) {
              Alert.alert('오류', '초기화 중 문제가 발생했습니다.');
            }
          }
        }
      ]
    );
  };

  // UI 렌더링 부분은 동일하게 유지 (스크롤뷰 및 모달 구조 변경 없음)
  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>설정</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>보안</Text>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Ionicons name="lock-closed-outline" size={20} color="#34495E" />
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>앱 잠금</Text>
              <Text style={styles.settingDescription}>비밀번호로 앱 보호</Text>
            </View>
          </View>
          <Switch
            value={appLockEnabled}
            onValueChange={handleAppLockToggle}
            trackColor={{ false: '#BDC3C7', true: '#27AE60' }}
            thumbColor={appLockEnabled ? 'white' : '#f4f3f4'}
          />
        </View>

        {appLockEnabled && (
          <TouchableOpacity 
            style={styles.settingItem}
            onPress={() => {
              setCurrentPasswordInput('');
              setPasswordInput('');
              setConfirmPasswordInput('');
              setShowCurrentPasswordModal(true);
            }}
          >
            <View style={styles.settingInfo}>
              <Ionicons name="key-outline" size={20} color="#34495E" />
              <Text style={styles.settingTitle}>비밀번호 변경</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#BDC3C7" />
          </TouchableOpacity>
        )}

        {isBiometricAvailable && (
          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Ionicons name="finger-print-outline" size={20} color="#34495E" />
              <View style={styles.settingText}>
                <Text style={styles.settingTitle}>생체 인증</Text>
                <Text style={styles.settingDescription}>지문/Face ID 사용</Text>
              </View>
            </View>
            <Switch
              value={biometricEnabled}
              onValueChange={handleBiometricToggle}
              trackColor={{ false: '#BDC3C7', true: '#27AE60' }}
              thumbColor={biometricEnabled ? 'white' : '#f4f3f4'}
              disabled={!appLockEnabled}
            />
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>데이터 정보</Text>
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>저장된 기록</Text>
            <Text style={styles.infoValue}>{recordCount}개</Text>
          </View>
          {lastBackupDate && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>마지막 로컬 백업</Text>
              <Text style={styles.infoValue}>{lastBackupDate}</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>백업 및 복원</Text>
        
        <TouchableOpacity
          style={[styles.button, isBackingUp && styles.buttonDisabled]}
          onPress={exportData}
          disabled={isBackingUp || isRestoring}
        >
          <Ionicons name="download-outline" size={20} color="#34495E" />
          <Text style={styles.buttonText}>{isBackingUp ? '백업 중...' : '로컬 백업'}</Text>
          <Text style={styles.buttonSubtext}>JSON 파일로 내보내기</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, isRestoring && styles.buttonDisabled]}
          onPress={importData}
          disabled={isBackingUp || isRestoring}
        >
          <Ionicons name="folder-open-outline" size={20} color="#34495E" />
          <Text style={styles.buttonText}>{isRestoring ? '복원 중...' : '로컬 복원'}</Text>
          <Text style={styles.buttonSubtext}>백업 파일에서 복원</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>데이터 관리</Text>
        
        <TouchableOpacity 
          style={[styles.button, styles.dangerButton]}
          onPress={clearAllData}
        >
          <Ionicons name="trash-outline" size={20} color="#E74C3C" />
          <Text style={[styles.buttonText, styles.dangerText]}>모든 데이터 초기화</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>앱 정보</Text>
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>버전</Text>
            <Text style={styles.infoValue}>1.0.0</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>제작</Text>
            <Text style={styles.infoValue}>odoomak</Text>
          </View>
        </View>
      </View>

      <View style={{ height: 50 }} />

      <Modal
        visible={showPasswordModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowPasswordModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>비밀번호 설정</Text>
              <TouchableOpacity onPress={() => {
                setShowPasswordModal(false);
                setPasswordInput('');
                setConfirmPasswordInput('');
              }}>
                <Ionicons name="close" size={24} color="#34495E" />
              </TouchableOpacity>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>비밀번호</Text>
              <TextInput
                style={styles.input}
                value={passwordInput}
                onChangeText={setPasswordInput}
                placeholder="4자리 이상 입력"
                placeholderTextColor="#95A5A6"
                secureTextEntry={true}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>비밀번호 확인</Text>
              <TextInput
                style={styles.input}
                value={confirmPasswordInput}
                onChangeText={setConfirmPasswordInput}
                placeholder="비밀번호 재입력"
                placeholderTextColor="#95A5A6"
                secureTextEntry={true}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={() => {
                  setShowPasswordModal(false);
                  setPasswordInput('');
                  setConfirmPasswordInput('');
                }}
              >
                <Text style={styles.cancelButtonText}>취소</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.saveButton}
                onPress={handleInitialPasswordSet}
              >
                <Text style={styles.saveButtonText}>설정</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showCurrentPasswordModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowCurrentPasswordModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>현재 비밀번호 입력</Text>
              <TouchableOpacity onPress={() => {
                setShowCurrentPasswordModal(false);
                setCurrentPasswordInput('');
              }}>
                <Ionicons name="close" size={24} color="#34495E" />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalDescription}>
              비밀번호 변경을 위해 현재 비밀번호를 입력해주세요.
            </Text>

            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                value={currentPasswordInput}
                onChangeText={setCurrentPasswordInput}
                placeholder="현재 비밀번호"
                placeholderTextColor="#95A5A6"
                secureTextEntry={true}
                autoCapitalize="none"
                autoFocus={true}
                onSubmitEditing={handleCurrentPasswordCheck}
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={() => {
                  setShowCurrentPasswordModal(false);
                  setCurrentPasswordInput('');
                }}
              >
                <Text style={styles.cancelButtonText}>취소</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.saveButton}
                onPress={handleCurrentPasswordCheck}
              >
                <Text style={styles.saveButtonText}>다음</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showNewPasswordModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowNewPasswordModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>새 비밀번호 설정</Text>
              <TouchableOpacity onPress={() => {
                setShowNewPasswordModal(false);
                setPasswordInput('');
                setConfirmPasswordInput('');
              }}>
                <Ionicons name="close" size={24} color="#34495E" />
              </TouchableOpacity>
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>새 비밀번호</Text>
              <TextInput
                style={styles.input}
                value={passwordInput}
                onChangeText={setPasswordInput}
                placeholder="4자리 이상 입력"
                placeholderTextColor="#95A5A6"
                secureTextEntry={true}
                autoCapitalize="none"
                autoFocus={true}
              />
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>새 비밀번호 확인</Text>
              <TextInput
                style={styles.input}
                value={confirmPasswordInput}
                onChangeText={setConfirmPasswordInput}
                placeholder="새 비밀번호 재입력"
                placeholderTextColor="#95A5A6"
                secureTextEntry={true}
                autoCapitalize="none"
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={() => {
                  setShowNewPasswordModal(false);
                  setPasswordInput('');
                  setConfirmPasswordInput('');
                }}
              >
                <Text style={styles.cancelButtonText}>취소</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.saveButton}
                onPress={handleNewPasswordSet}
              >
                <Text style={styles.saveButtonText}>변경</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // 스타일 코드는 기존과 100% 동일하게 유지했습니다.
  container: { flex: 1, backgroundColor: '#F8F9FA' },
  header: { backgroundColor: 'white', padding: 20, borderBottomWidth: 1, borderBottomColor: '#ECF0F1' },
  headerTitle: { fontSize: 24, fontWeight: '600', color: '#2C3E50' },
  section: { marginTop: 20, paddingHorizontal: 20 },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: '#7F8C8D', marginBottom: 10, textTransform: 'uppercase' },
  subSectionTitle: { fontSize: 13, fontWeight: '500', color: '#95A5A6', marginBottom: 8, marginTop: 4 },
  userCard: { backgroundColor: 'white', borderRadius: 12, padding: 16 },
  userInfo: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  avatar: { width: 45, height: 45, borderRadius: 22.5, backgroundColor: '#3498DB', alignItems: 'center', justifyContent: 'center', marginRight: 12, position: 'relative' },
  premiumAvatar: { backgroundColor: '#6C63FF', borderWidth: 2, borderColor: '#FFD700' },
  crownIcon: { position: 'absolute', top: -8, right: -8 },
  avatarText: { color: 'white', fontSize: 18, fontWeight: '600' },
  userDetails: { flex: 1 },
  nameContainer: { flexDirection: 'row', alignItems: 'center' },
  userName: { fontSize: 16, fontWeight: '600', color: '#2C3E50', marginBottom: 2 },
  premiumBadge: { backgroundColor: '#FFD700', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10, marginLeft: 8 },
  premiumBadgeText: { fontSize: 10, fontWeight: '700', color: '#2C3E50' },
  userEmail: { fontSize: 13, color: '#7F8C8D' },
  premiumBanner: { backgroundColor: '#FFF7E6', borderRadius: 12, padding: 16, marginTop: 12, borderWidth: 1, borderColor: '#FFD700' },
  premiumBannerContent: { flexDirection: 'row', alignItems: 'center' },
  premiumBannerText: { flex: 1, marginLeft: 12 },
  premiumBannerTitle: { fontSize: 15, fontWeight: '600', color: '#2C3E50', marginBottom: 2 },
  premiumBannerSubtitle: { fontSize: 12, color: '#7F8C8D' },
  titleWithBadge: { flexDirection: 'row', alignItems: 'center' },
  premiumTag: { backgroundColor: '#FFD700', paddingHorizontal: 6, paddingVertical: 1, borderRadius: 4, marginLeft: 8 },
  premiumTagText: { fontSize: 9, fontWeight: '700', color: '#2C3E50' },
  disabledText: { color: '#BDC3C7' },
  logoutButton: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1, borderColor: '#E74C3C', alignSelf: 'flex-start' },
  logoutText: { color: '#E74C3C', fontSize: 13, fontWeight: '600' },
  loginSection: { backgroundColor: 'white', borderRadius: 12, padding: 16 },
  loginPrompt: { fontSize: 13, color: '#7F8C8D', textAlign: 'center', marginBottom: 12, lineHeight: 18 },
  loginButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 8, marginBottom: 8 },
  googleButton: { backgroundColor: '#4285F4' },
  loginButtonText: { color: 'white', fontSize: 15, fontWeight: '600', marginLeft: 8 },
  settingItem: { backgroundColor: 'white', borderRadius: 12, padding: 16, marginBottom: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  settingInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  settingText: { marginLeft: 12, flex: 1 },
  settingTitle: { fontSize: 15, color: '#2C3E50', fontWeight: '500' },
  settingDescription: { fontSize: 12, color: '#7F8C8D', marginTop: 2 },
  infoCard: { backgroundColor: 'white', borderRadius: 12, padding: 16 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  infoLabel: { fontSize: 14, color: '#7F8C8D' },
  infoValue: { fontSize: 14, color: '#2C3E50', fontWeight: '500' },
  button: { backgroundColor: 'white', borderRadius: 12, padding: 16, marginBottom: 10, flexDirection: 'row', alignItems: 'center' },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { fontSize: 16, color: '#2C3E50', fontWeight: '500', marginLeft: 12, flex: 1 },
  buttonSubtext: { fontSize: 12, color: '#7F8C8D' },
  dangerButton: { borderWidth: 1, borderColor: '#E74C3C' },
  dangerText: { color: '#E74C3C' },
  divider: { height: 1, backgroundColor: '#ECF0F1', marginVertical: 16 },
  modalContainer: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: 'white', borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: Platform.OS === 'ios' ? 40 : 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: '#ECF0F1' },
  modalTitle: { fontSize: 18, fontWeight: '600', color: '#2C3E50' },
  modalDescription: { fontSize: 14, color: '#7F8C8D', textAlign: 'center', marginVertical: 20, paddingHorizontal: 20, lineHeight: 20 },
  inputContainer: { paddingHorizontal: 20, marginTop: 20 },
  inputLabel: { fontSize: 14, fontWeight: '600', color: '#2C3E50', marginBottom: 8 },
  input: { borderWidth: 1, borderColor: '#ECF0F1', borderRadius: 8, padding: 12, fontSize: 16, color: '#2C3E50', backgroundColor: '#F8F9FA' },
  modalButtons: { flexDirection: 'row', paddingHorizontal: 20, marginTop: 30, gap: 10 },
  cancelButton: { flex: 1, padding: 16, borderRadius: 8, borderWidth: 1, borderColor: '#34495E', alignItems: 'center' },
  cancelButtonText: { color: '#34495E', fontSize: 16, fontWeight: '600' },
  saveButton: { flex: 1, backgroundColor: '#34495E', padding: 16, borderRadius: 8, alignItems: 'center' },
  saveButtonText: { color: 'white', fontSize: 16, fontWeight: '600' },
});