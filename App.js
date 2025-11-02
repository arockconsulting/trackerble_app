import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  Animated,
  Dimensions,
  RefreshControl,
} from 'react-native';
import { authApi, tagsApi, familiesApi } from './api';
import { Provider as PaperProvider, useTheme } from 'react-native-paper';
import { theme } from './src/theme/theme';
import { LinearGradient } from 'expo-linear-gradient';
let BleManagerCls = null;
try {
  // Optional dependency – only available after installing and building Dev Client
  // eslint-disable-next-line global-require
  BleManagerCls = require('react-native-ble-plx').BleManager;
} catch (_) {
  BleManagerCls = null;
}
import { PermissionsAndroid, Platform, Image, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';

const { width } = Dimensions.get('window');

// Hook para animar entrada de elementos
const useFadeIn = () => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);
  
  return fadeAnim;
};

// Hook para animar shake
const useShake = () => {
  const shakeAnim = useRef(new Animated.Value(0)).current;
  
  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };
  
  return [shakeAnim, shake];
};

// Removed mock data - only using real API data

function LoginScreen({ onLogin }) {
  const paperTheme = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Erro', 'Por favor, preencha todos os campos');
      return;
    }

    setLoading(true);
    try {
      const response = await authApi.login(email, password);
      const token = response?.access_token || response?.token;
      const user = response?.user;

      if (!token) {
        throw new Error('Credenciais inválidas');
      }

      // Salvar token no AsyncStorage
      await AsyncStorage.setItem('@auth_token', token);
      if (user) {
        await AsyncStorage.setItem('@user_data', JSON.stringify(user));
      }

      Alert.alert('Sucesso', 'Login realizado com sucesso!');
      onLogin();
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert('Erro', 'Credenciais inválidas ou erro de conexão');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={[styles.loginContainer, { backgroundColor: paperTheme.colors.background }]} contentContainerStyle={{flexGrow: 1}}>
      <LinearGradient
        colors={[paperTheme.colors.background, paperTheme.colors.surface]}
        style={styles.gradient}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <Text style={styles.logoText}>🏷️</Text>
              <View style={styles.logoGlow} />
            </View>
            <Text style={[styles.title, { color: paperTheme.colors.neonBlue }]}>SAFETYTAG</Text>
            <Text style={styles.subtitle}>Sistema de Rastreamento de Tags</Text>
          </View>

        <View style={styles.formContainer}>
          <Text style={styles.formTitle}>Entrar</Text>
          
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="Digite seu email"
              placeholderTextColor="#999"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Senha</Text>
            <TextInput
              style={styles.input}
              placeholder="Digite sua senha"
              placeholderTextColor="#999"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />
          </View>

          <LinearGradient
            colors={[paperTheme.colors.neonBlue, paperTheme.colors.neonPurple]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.loginButtonGradient}
          >
            <TouchableOpacity 
              style={[styles.loginButton, loading && styles.loginButtonDisabled]} 
              onPress={handleLogin}
              disabled={loading}
            >
              <Text style={styles.loginButtonText}>
                {loading ? 'Entrando...' : 'Entrar'}
              </Text>
            </TouchableOpacity>
          </LinearGradient>

          <Text style={styles.helpText}>
            Use: admin@teste.com / 123456
          </Text>
        </View>

        <View style={styles.featuresContainer}>
          <Text style={[styles.featuresTitle, { color: paperTheme.colors.neonGreen }]}>Recursos</Text>
          <View style={styles.featuresList}>
            <Text style={[styles.featureItem, { color: paperTheme.colors.onSurface }]}>📍 Rastreamento em tempo real</Text>
            <Text style={[styles.featureItem, { color: paperTheme.colors.onSurface }]}>👥 Gestão de usuários</Text>
            <Text style={[styles.featureItem, { color: paperTheme.colors.onSurface }]}>🔒 Segurança garantida</Text>
          </View>
        </View>
      </View>
      </LinearGradient>
    </ScrollView>
  );
}

function MainScreen({ onLogout }) {
  const paperTheme = useTheme();
  const [tags, setTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [macInput, setMacInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [devices, setDevices] = useState([]);
  const [manager, setManager] = useState(null);
  const [connectingId, setConnectingId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [syncStatus, setSyncStatus] = useState('idle'); // idle, syncing, success, error
  const bleAvailable = !!BleManagerCls;
  const syncIntervalRef = useRef(null);
  const fadeAnim = useFadeIn();
  const [shakeAnim, shake] = useShake();
  
  // Animação de pulse para a logo
  const pulseAnim = useRef(new Animated.Value(1)).current;
  
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  // Solicitar permissão de localização
  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({});
        setCurrentLocation(location);
      }
    } catch (error) {
      console.error('Error getting location:', error);
    }
  };

  // Sincronização contínua com a API
  const syncLocationToAPI = async () => {
    if (!currentLocation || tags.length === 0) return;
    
    setSyncStatus('syncing');
    try {
      // Atualizar localização de cada tag ativa
      for (const tag of tags) {
        if (tag.status === 'online' || tag.status === 'active') {
          await tagsApi.updateTagStatus(tag._id || tag.id, {
            location: {
              lat: currentLocation.coords.latitude,
              lng: currentLocation.coords.longitude,
            },
            lastSeen: new Date().toISOString(),
          });
        }
      }
      setSyncStatus('success');
      setTimeout(() => setSyncStatus('idle'), 2000);
    } catch (error) {
      console.error('Sync error:', error);
      setSyncStatus('error');
      setTimeout(() => setSyncStatus('idle'), 2000);
    }
  };

  // Carregar tags da API quando o componente montar
  useEffect(() => {
    requestLocationPermission();
    loadTags();
    
    // Inicializar BLE Manager
    if (bleAvailable && !manager) {
      try { 
        const newManager = new BleManagerCls();
        setManager(newManager);
        
        // Configurar listener de mudanças de estado
        newManager.onStateChange((state) => {
          console.log('BLE State changed:', state);
          if (state === 'PoweredOn') {
            console.log('Bluetooth está ativado e pronto');
          }
        }, true);
      } catch (error) {
        console.error('Error initializing BLE Manager:', error);
      }
    }

    // Iniciar sincronização contínua a cada 30 segundos
    syncIntervalRef.current = setInterval(() => {
      syncLocationToAPI();
    }, 30000);

    return () => {
      try { manager && manager.destroy(); } catch (_) {}
      if (syncIntervalRef.current) {
        clearInterval(syncIntervalRef.current);
      }
    };
  }, [currentLocation, tags]);

  const loadTags = async () => {
    try {
      const response = await tagsApi.getTags();
      setTags(response);
    } catch (error) {
      console.error('Error loading tags:', error);
      Alert.alert('Erro', 'Não foi possível carregar as tags');
      setTags([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await requestLocationPermission();
    await loadTags();
    await syncLocationToAPI();
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'online': return paperTheme.colors.neonGreen; // #00ff88
      case 'low-battery': return paperTheme.colors.neonOrange; // #ff6b35
      case 'offline': return paperTheme.colors.neonPink; // #ff0080
      default: return paperTheme.colors.tech500; // #64748b
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'online': return 'Online';
      case 'low-battery': return 'Bateria baixa';
      case 'offline': return 'Offline';
      default: return 'Desconhecido';
    }
  };

  const handleAddTag = () => {
    setShowAdd(true);
  };

  const handleSaveTag = async () => {
    if (!macInput) {
      Alert.alert('Erro', 'Informe o MAC Address da tag');
      return;
    }
    setSaving(true);
    try {
      // 1) Buscar membro vinculado ao usuário
      const member = await familiesApi.me();
      if (!member || !member._id) {
        throw new Error('Nenhum membro vinculado ao usuário atual');
      }

      // 2) Encontrar ou criar tag por MAC
      let tag = null;
      try {
        tag = await tagsApi.getTagByMacAddress(macInput);
      } catch (_) {}

      if (!tag || !tag._id) {
        tag = await tagsApi.createTag({
          name: nameInput || macInput,
          macAddress: macInput,
        });
      }

      // 3) Vincular ao membro
      await tagsApi.assignToMember(tag._id, member._id);

      // 4) Atualizar lista e fechar formulário
      await loadTags();
      setShowAdd(false);
      setMacInput('');
      setNameInput('');
      Alert.alert('Sucesso', 'Tag adicionada e vinculada');
    } catch (e) {
      console.error('Add tag error:', e);
      Alert.alert('Erro', e?.message || 'Falha ao adicionar tag');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await AsyncStorage.removeItem('@auth_token');
      await AsyncStorage.removeItem('@user_data');
      onLogout();
    } catch (error) {
      console.error('Logout error:', error);
      onLogout();
    }
  };

  const handleTagPress = (tag) => {
    Alert.alert(tag.name, `Status: ${getStatusText(tag.status)}\nBateria: ${tag.battery}%\nÚltima vez: ${tag.lastSeen}`);
  };

  const requestBlePermissions = async () => {
    if (Platform.OS !== 'android') return true;
    try {
      if (Platform.Version >= 31) {
        // Android 12+ (API 31+): BLUETOOTH_SCAN e BLUETOOTH_CONNECT
        const permissions = [
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
          PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        ];
        
        // Se ainda não temos permissão de localização, pedir também
        const hasLocation = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
        );
        if (!hasLocation) {
          permissions.push(PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION);
        }
        
        const granted = await PermissionsAndroid.requestMultiple(permissions);
        const scanOk = granted['android.permission.BLUETOOTH_SCAN'] === PermissionsAndroid.RESULTS.GRANTED;
        const connectOk = granted['android.permission.BLUETOOTH_CONNECT'] === PermissionsAndroid.RESULTS.GRANTED;
        
        if (!scanOk || !connectOk) {
          Alert.alert(
            'Permissões Necessárias',
            'Este app precisa das permissões de Bluetooth para escanear tags. Por favor, conceda as permissões nas configurações.',
            [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Abrir Configurações', onPress: () => Linking.openSettings() }
            ]
          );
          return false;
        }
        
        return true;
      }
      // Android 10/11 e inferiores: localização necessária para scan BLE
      const fine = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Permissão de Localização',
          message: 'Este app precisa de acesso à localização para escanear dispositivos Bluetooth.',
          buttonNeutral: 'Perguntar depois',
          buttonNegative: 'Cancelar',
          buttonPositive: 'OK',
        }
      );
      return fine === PermissionsAndroid.RESULTS.GRANTED;
    } catch (e) {
      console.error('Erro ao solicitar permissões BLE:', e);
      Alert.alert('Erro', 'Erro ao solicitar permissões de Bluetooth: ' + e.message);
      return false;
    }
  };

  const startScan = async () => {
    const ok = await requestBlePermissions();
    if (!ok) {
      return;
    }
    if (!bleAvailable || !manager) {
      Alert.alert('BLE não disponível', 'O Bluetooth não está disponível. Verifique se está ativado.');
      return;
    }

    try {
      // Em muitos dispositivos, o scan falha se os Serviços de Localização estiverem desligados
      try {
        const servicesOn = await Location.hasServicesEnabledAsync();
        if (!servicesOn) {
          Alert.alert(
            'Localização desativada',
            'Ative os serviços de localização para permitir o escaneamento BLE.',
            [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Abrir Configurações', onPress: () => Linking.openSettings() }
            ]
          );
          return;
        }
      } catch (_) {}

      // Verificar estado do Bluetooth
      const state = await manager.state();
      console.log('Bluetooth state:', state);
      
      if (state !== 'PoweredOn') {
        Alert.alert('Bluetooth Desativado', 'Por favor, ative o Bluetooth nas configurações do dispositivo.');
        return;
      }

      // Pequeno delay após permissões para estabilidade do adapter
      await new Promise(resolve => setTimeout(resolve, 600));

      setDevices([]);
      setIsScanning(true);
      
      // Tentar reiniciar o BLE Manager se necessário
      let scanManager = manager;
      
      try {
        // Tentar parar qualquer scan anterior
        try {
          await scanManager.stopDeviceScan();
        } catch (e) {
          console.log('Nenhum scan anterior para parar');
        }
        
        // Aguardar um pouco para estabilizar
        await new Promise(resolve => setTimeout(resolve, 200));
        
        console.log('Iniciando scan BLE...');
        
        // Opção 1: Scan com callback simplificado
        scanManager.startDeviceScan(null, null, (error, device) => {
          if (error) {
            console.error('Scan callback error:', error);
            // Tentar continuar mesmo com erro
            return;
          }
          if (device) {
            console.log('Dispositivo encontrado:', device.id, device.name);
            setDevices(prev => {
              if (prev.find(d => d.id === device.id)) {
                return prev.map(d => d.id === device.id ? device : d);
              }
              return [...prev, device];
            });
          }
        });
        
        console.log('✅ Scan iniciado com sucesso');
        
      } catch (scanError) {
        console.error('❌ Erro ao iniciar scan:', scanError);
        
        // Se o erro for o bug conhecido, tentar reconectar o manager
        if (scanError.reason && scanError.reason.includes('Parameter specified as non-null is null')) {
          console.log('🔄 Tentando reconectar BLE Manager...');
          
          try {
            // Destruir manager atual
            scanManager.destroy();
            
            // Aguardar
            await new Promise(resolve => setTimeout(resolve, 500));
            
            // Criar novo manager
            const newManager = new BleManagerCls();
            setManager(newManager);
            scanManager = newManager;
            
            // Aguardar estado pronto
            await new Promise(resolve => setTimeout(resolve, 500));
            
            // Tentar scan novamente
            scanManager.startDeviceScan(null, null, (error, device) => {
              if (!error && device) {
                setDevices(prev => {
                  if (prev.find(d => d.id === device.id)) {
                    return prev.map(d => d.id === device.id ? device : d);
                  }
                  return [...prev, device];
                });
              }
            });
            
            console.log('✅ Scan reiniciado com sucesso após reconexão');
          } catch (retryError) {
            console.error('❌ Erro ao reconectar manager:', retryError);
            throw retryError;
          }
        } else {
          throw scanError;
        }
      }
      
      // Parar scan após 15 segundos
      setTimeout(() => stopScan(), 15000);
    } catch (error) {
      console.error('Error starting scan:', error);
      console.error('Error details:', {
        message: error.message,
        reason: error.reason,
        code: error.errorCode,
        errorJSON: JSON.stringify(error, null, 2)
      });
      
      let errorMessage = 'Erro ao iniciar scan de Bluetooth.';
      
      if (error.reason) {
        errorMessage += `\n\nMotivo: ${error.reason}`;
      }
      
      if (error.errorCode) {
        errorMessage += `\n\nCódigo: ${error.errorCode}`;
      }
      
      Alert.alert(
        'Erro no Scan Bluetooth',
        errorMessage,
        [
          { text: 'OK', style: 'cancel' },
          { text: 'Ver Configurações', onPress: () => Linking.openSettings() }
        ]
      );
      setIsScanning(false);
    }
  };

  const stopScan = () => {
    try { manager && manager.stopDeviceScan(); } catch (_) {}
    setIsScanning(false);
  };

  const handleConnectDevice = async (device) => {
    try {
      setConnectingId(device.id);
      await device.connect();
      await device.discoverAllServicesAndCharacteristics();
      // Pair flow: member -> tag by MAC -> assign
      const member = await familiesApi.me();
      if (!member || !member._id) throw new Error('Nenhum membro vinculado ao usuário');
      let tag = null;
      try { tag = await tagsApi.getTagByMacAddress(device.id); } catch (_) {}
      if (!tag || !tag._id) {
        tag = await tagsApi.createTag({ name: device.name || device.id, macAddress: device.id });
      }
      await tagsApi.assignToMember(tag._id, member._id);
      Alert.alert('Pareado', `Tag vinculada: ${tag.name || device.id}`);
      setShowScanner(false);
      await loadTags();
    } catch (e) {
      console.error('Connect/pair error:', e);
      Alert.alert('Erro', e?.message || 'Falha ao conectar/parear');
    } finally {
      setConnectingId(null);
    }
  };

  const getSyncIndicatorColor = () => {
    switch (syncStatus) {
      case 'syncing': return '#00d4ff';
      case 'success': return '#00ff88';
      case 'error': return '#ff6b35';
      default: return '#64748b';
    }
  };

  const getSyncIndicatorText = () => {
    switch (syncStatus) {
      case 'syncing': return 'Sincronizando...';
      case 'success': return 'Sincronizado';
      case 'error': return 'Erro na sincronização';
      default: return 'Sincronização automática';
    }
  };

  return (
    <View style={[styles.mainContainer, { backgroundColor: paperTheme.colors.background }]}>
      <LinearGradient
        colors={['#0a0e1a', '#1e293b']}
        style={styles.gradient}
      >
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.headerLeft}>
              <Animated.View 
                style={[
                  styles.logoContainer,
                  { transform: [{ scale: pulseAnim }] }
                ]}
              >
                <Image 
                  source={require('./assets/logo-saf.png')} 
                  style={styles.logoImage}
                  resizeMode="contain"
                />
                <View style={styles.logoGlow} />
              </Animated.View>
              <View style={styles.headerTextContainer}>
                <Text style={styles.headerTitle}>SafetyTag</Text>
                <Text style={styles.headerSubtitle}>
                  {tags.length} tag{tags.length !== 1 ? 's' : ''} cadastrada{tags.length !== 1 ? 's' : ''}
                </Text>
              </View>
            </View>
            <TouchableOpacity 
              style={styles.logoutButton} 
              onPress={handleLogout}
              activeOpacity={0.7}
            >
              <Text style={styles.logoutText}>Sair</Text>
            </TouchableOpacity>
          </View>
          
          {/* Status de Sincronização */}
          <Animated.View 
            style={[
              styles.syncIndicator,
              { 
                opacity: fadeAnim,
                backgroundColor: getSyncIndicatorColor(),
              }
            ]}
          >
            <View style={[styles.syncDot, { backgroundColor: getSyncIndicatorColor() }]} />
            <Text style={styles.syncText}>{getSyncIndicatorText()}</Text>
          </Animated.View>
        </View>

        {showAdd && (
        <View style={styles.formContainer}>
          <Text style={styles.formTitle}>Adicionar Tag</Text>
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>MAC Address</Text>
            <TextInput
              style={styles.input}
              placeholder="AA:BB:CC:DD:EE:FF"
              placeholderTextColor="#999"
              value={macInput}
              onChangeText={setMacInput}
              autoCapitalize="characters"
            />
          </View>
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Nome (opcional)</Text>
            <TextInput
              style={styles.input}
              placeholder="Ex: Chaveiro João"
              placeholderTextColor="#999"
              value={nameInput}
              onChangeText={setNameInput}
            />
          </View>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <TouchableOpacity 
              style={[styles.loginButton, saving && styles.loginButtonDisabled]} 
              onPress={handleSaveTag}
              disabled={saving}
            >
              <Text style={styles.loginButtonText}>{saving ? 'Salvando...' : 'Salvar'}</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.loginButton, { backgroundColor: '#9ca3af' }]} 
              onPress={() => { setShowAdd(false); setMacInput(''); setNameInput(''); }}
            >
              <Text style={styles.loginButtonText}>Cancelar</Text>
            </TouchableOpacity>
          </View>
        </View>
        )}

        <ScrollView 
        style={styles.tagsContainer} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#00d4ff"
            colors={['#00d4ff']}
          />
        }
      >
        {tags.map((tag, index) => (
          <Animated.View
            key={tag.id}
            style={{
              opacity: fadeAnim,
              transform: [{
                translateY: fadeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [50, 0],
                }),
              }],
            }}
          >
            <TouchableOpacity
              onPress={() => handleTagPress(tag)}
              style={styles.tagCard}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#1e293b', '#0f172a']}
                style={styles.tagGradient}
              >
                <View style={styles.tagHeader}>
                  <Text style={styles.tagName}>{tag.name}</Text>
                  <View style={styles.tagStatus}>
                    <View 
                      style={[
                        styles.statusDot, 
                        { backgroundColor: getStatusColor(tag.status) }
                      ]} 
                    />
                    <Text style={styles.statusText}>
                      {getStatusText(tag.status)}
                    </Text>
                  </View>
                </View>

                <View style={styles.tagDetails}>
                  <Text style={styles.detailText}>📍 {tag.location || 'Localização não disponível'}</Text>
                  <Text style={styles.detailText}>⏰ {tag.lastSeen || 'Nunca'}</Text>
                  <Text style={styles.detailText}>🔋 {tag.battery || 0}%</Text>
                </View>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        ))}
        </ScrollView>

        <View style={styles.actionButtonsContainer}>
        <TouchableOpacity 
          style={styles.actionButton} 
          onPress={handleAddTag}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#00ff88', '#00d4ff']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.actionButtonGradient}
          >
            <Text style={styles.actionButtonIcon}>+</Text>
            <Text style={styles.actionButtonText}>Adicionar</Text>
          </LinearGradient>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.actionButton} 
          onPress={() => setShowScanner(true)}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#00d4ff', '#0ea5e9']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.actionButtonGradient}
          >
            <Text style={styles.actionButtonIcon}>🔎</Text>
            <Text style={styles.actionButtonText}>Escanear</Text>
          </LinearGradient>
        </TouchableOpacity>
        </View>

        {showScanner && (
        <View style={[styles.formContainer, { marginHorizontal: 20 }]}> 
          <Text style={styles.formTitle}>Scanner BLE</Text>
          
          {/* Botão para solicitar permissões */}
          <TouchableOpacity 
            style={[styles.loginButton, { backgroundColor: '#ff6b35', marginBottom: 12 }]} 
            onPress={async () => {
              console.log('🔧 Botão de permissões pressionado');
              await requestBlePermissions(true);
            }}
          >
            <Text style={styles.loginButtonText}>🔐 Solicitar Permissões</Text>
          </TouchableOpacity>
          
          <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
            <TouchableOpacity style={[styles.loginButton, !bleAvailable && styles.loginButtonDisabled]} onPress={isScanning ? stopScan : startScan} disabled={!bleAvailable}>
              <Text style={styles.loginButtonText}>{isScanning ? 'Parar' : 'Iniciar'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.loginButton, { backgroundColor: '#9ca3af' }]} onPress={() => { setShowScanner(false); stopScan(); }}>
              <Text style={styles.loginButtonText}>Fechar</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ maxHeight: 250 }}>
            {devices.map((d) => (
              <View key={d.id} style={{ paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' }}>
                <Text style={{ fontWeight: '600', color: '#111827' }}>{d.name || 'Dispositivo'}</Text>
                <Text style={{ color: '#6b7280', fontFamily: 'monospace' }}>{d.id}</Text>
                <View style={{ flexDirection: 'row', marginTop: 6, gap: 8 }}>
                  <TouchableOpacity 
                    style={[styles.loginButton, connectingId === d.id && styles.loginButtonDisabled]} 
                    onPress={() => handleConnectDevice(d)}
                    disabled={!!connectingId}
                  >
                    <Text style={styles.loginButtonText}>{connectingId === d.id ? 'Conectando...' : 'Conectar & Parear'}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
            {devices.length === 0 && (
              <Text style={{ color: '#6b7280' }}>
                {bleAvailable ? 'Nenhum dispositivo encontrado ainda.' : 'BLE não disponível neste build. Instale o Dev Client e a lib de BLE.'}
              </Text>
            )}
          </ScrollView>
        </View>
        )}
      </LinearGradient>
    </View>
  );
}

export default function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const handleLogin = () => {
    setIsLoggedIn(true);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
  };

  return (
    <PaperProvider theme={theme}>
      {isLoggedIn ? (
        <MainScreen onLogout={handleLogout} />
      ) : (
        <LoginScreen onLogin={handleLogin} />
      )}
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  loginContainer: {
    flex: 1,
    backgroundColor: '#0a0e1a',
  },
  gradient: {
    flex: 1,
  },
  mainContainer: {
    flex: 1,
    backgroundColor: '#0a0e1a',
  },
  content: {
    flex: 1,
    paddingHorizontal: 30,
    paddingVertical: 50,
    justifyContent: 'center',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
    alignItems: 'flex-start',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 8,
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 14,
    color: '#94a3b8',
  },
  formContainer: {
    backgroundColor: '#1e293b',
    borderRadius: 24,
    padding: 30,
    marginBottom: 30,
    borderWidth: 1,
    borderColor: '#334155',
    shadowColor: '#00d4ff',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  loginButtonGradient: {
    borderRadius: 12,
    marginTop: 10,
  },
  formTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    color: '#333',
    marginBottom: 8,
    fontWeight: '500',
  },
  input: {
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    paddingHorizontal: 15,
    paddingVertical: 15,
    fontSize: 16,
    color: '#333',
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  loginButton: {
    backgroundColor: '#6366f1',
    borderRadius: 14,
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    minHeight: 50,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  loginButtonDisabled: {
    backgroundColor: '#9ca3af',
    opacity: 0.6,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.3,
    textAlign: 'center',
  },
  helpText: {
    textAlign: 'center',
    color: '#666',
    fontSize: 14,
    marginTop: 15,
  },
  featuresContainer: {
    alignItems: 'center',
  },
  featuresTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
  },
  featuresList: {
    alignItems: 'flex-start',
  },
  featureItem: {
    color: 'white',
    fontSize: 16,
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#00d4ff',
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 4,
    fontWeight: '500',
  },
  logoutButton: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#ef4444',
    elevation: 2,
    shadowColor: '#ef4444',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  logoutText: {
    color: '#ef4444',
    fontWeight: '700',
    fontSize: 13,
    letterSpacing: 0.5,
  },
  tagsContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  tagCard: {
    backgroundColor: 'transparent',
    borderRadius: 20,
    marginBottom: 16,
    marginHorizontal: 4,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  tagHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  tagName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
    flex: 1,
  },
  tagStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  detailText: {
    fontSize: 12,
    color: '#cbd5e1',
    flex: 1,
    fontWeight: '500',
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  logoContainer: {
    width: 50,
    height: 50,
    borderRadius: 12,
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    position: 'relative',
    overflow: 'visible',
  },
  logoGlow: {
    position: 'absolute',
    width: 60,
    height: 60,
    borderRadius: 15,
    backgroundColor: '#00d4ff',
    opacity: 0.15,
    shadowColor: '#00d4ff',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 12,
    zIndex: 0,
  },
  logoEmoji: {
    fontSize: 28,
    zIndex: 1,
  },
  logoImage: {
    width: 38,
    height: 38,
    zIndex: 1,
  },
  headerTextContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  syncIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  syncDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  syncText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  addButton: {
    backgroundColor: '#6366f1',
    margin: 20,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  addButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
    backgroundColor: 'transparent',
  },
  actionButton: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  actionButtonGradient: {
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 60,
  },
  actionButtonIcon: {
    fontSize: 24,
    color: 'white',
    marginBottom: 4,
  },
  actionButtonText: {
    color: 'white',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  tagGradient: {
    padding: 20,
    borderRadius: 20,
  },
  tagDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(148, 163, 184, 0.2)',
  },
});
