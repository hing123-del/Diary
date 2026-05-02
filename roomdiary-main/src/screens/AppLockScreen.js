import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';

export default function AppLockScreen({ onUnlock }) {
  const [password, setPassword] = useState('');
  const [inputPassword, setInputPassword] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [biometricAvailable, setBiometricAvailable] = useState(false);

  useEffect(() => {
    loadPassword();
    checkBiometric();
  }, []);

  const loadPassword = async () => {
    try {
      const settings = await AsyncStorage.getItem('securitySettings');
      if (settings) {
        const parsed = JSON.parse(settings);
        setPassword(parsed.appPassword || '');
      }
    } catch (error) {
      console.error('비밀번호 로드 실패:', error);
    }
  };

  const checkBiometric = async () => {
    try {
      const settings = await AsyncStorage.getItem('securitySettings');
      if (settings) {
        const parsed = JSON.parse(settings);
        
        if (parsed.biometricEnabled) {
          const hasHardware = await LocalAuthentication.hasHardwareAsync();
          const isEnrolled = await LocalAuthentication.isEnrolledAsync();
          
          if (hasHardware && isEnrolled) {
            setBiometricAvailable(true);
            // 자동으로 생체 인증 시도
            handleBiometric();
          }
        }
      }
    } catch (error) {
      console.error('생체 인증 확인 실패:', error);
    }
  };

  const handleBiometric = async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Room Diary 잠금 해제',
        cancelLabel: '비밀번호 입력',
        fallbackLabel: '비밀번호 입력',
      });
      
      if (result.success) {
        onUnlock();
      }
    } catch (error) {
      console.error('생체 인증 실패:', error);
    }
  };

  const handlePasswordSubmit = () => {
    if (inputPassword === password) {
      onUnlock();
    } else {
      setAttempts(attempts + 1);
      setInputPassword('');
      
      if (attempts >= 2) {
        Alert.alert(
          '잠금 해제 실패',
          '비밀번호가 3회 틀렸습니다.\n앱 잠금을 해제하려면 설정에서 비활성화하세요.',
          [{ text: '확인' }]
        );
      } else {
        Alert.alert(
          '비밀번호 오류',
          `비밀번호가 일치하지 않습니다.\n남은 시도: ${3 - attempts - 1}회`,
          [{ text: '확인' }]
        );
      }
    }
  };

  // 비상 해제 (개발용 - 실제 앱에서는 제거)
  const emergencyUnlock = () => {
    Alert.alert(
      '비상 잠금 해제',
      '앱 잠금을 해제하시겠습니까?\n(개발 모드에서만 사용 가능)',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '해제',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.removeItem('securitySettings');
              onUnlock();
            } catch (error) {
              console.error('비상 해제 실패:', error);
            }
          }
        }
      ]
    );
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="lock-closed" size={60} color="#34495E" />
        </View>
        
        <Text style={styles.title}>앱 잠금</Text>
        <Text style={styles.subtitle}>비밀번호를 입력하세요</Text>
        
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={inputPassword}
            onChangeText={setInputPassword}
            placeholder="비밀번호"
            placeholderTextColor="#95A5A6"
            secureTextEntry={true}
            autoCapitalize="none"
            autoFocus={true}
            keyboardType="default"
            onSubmitEditing={handlePasswordSubmit}
          />
        </View>
        
        <TouchableOpacity 
          style={styles.unlockButton}
          onPress={handlePasswordSubmit}
        >
          <Text style={styles.unlockButtonText}>잠금 해제</Text>
        </TouchableOpacity>
        
        {biometricAvailable && (
          <TouchableOpacity 
            style={styles.biometricButton}
            onPress={handleBiometric}
          >
            <Ionicons name="finger-print" size={24} color="#3498DB" />
            <Text style={styles.biometricText}>생체 인증으로 해제</Text>
          </TouchableOpacity>
        )}
        
        {/* 비상 해제 버튼 (개발용) */}
        <TouchableOpacity 
          style={styles.emergencyButton}
          onPress={emergencyUnlock}
          onLongPress={emergencyUnlock}
        >
          <Text style={styles.emergencyText}>비밀번호를 잊으셨나요?</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  iconContainer: {
    marginBottom: 30,
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
    color: '#2C3E50',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#7F8C8D',
    marginBottom: 30,
  },
  inputContainer: {
    width: '100%',
    maxWidth: 300,
    marginBottom: 20,
  },
  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ECF0F1',
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 20,
    fontSize: 16,
    color: '#2C3E50',
  },
  unlockButton: {
    backgroundColor: '#34495E',
    paddingVertical: 15,
    paddingHorizontal: 40,
    borderRadius: 12,
    marginBottom: 20,
    width: '100%',
    maxWidth: 300,
    alignItems: 'center',
  },
  unlockButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  biometricButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginBottom: 20,
  },
  biometricText: {
    color: '#3498DB',
    fontSize: 14,
    marginLeft: 8,
  },
  emergencyButton: {
    padding: 12,
  },
  emergencyText: {
    color: '#95A5A6',
    fontSize: 12,
    textDecorationLine: 'underline',
  },
});