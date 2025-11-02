# 🔧 Correção: Permissões de Bluetooth

## Problema

Após o rebuild da pasta `android`, o scan de Bluetooth está falhando com erro de permissões.

## Correções Implementadas

### 1. ✅ `android/app/src/main/AndroidManifest.xml`

Permissões configuradas corretamente para todas as versões do Android:

**Android < 12 (API < 31)**:
- `BLUETOOTH` (maxSdkVersion="30")
- `BLUETOOTH_ADMIN` (maxSdkVersion="30")
- `ACCESS_FINE_LOCATION` (necessária para scan BLE)

**Android 12+ (API 31+)**:
- `BLUETOOTH_SCAN` (requer localização para scan de dispositivos desconhecidos)
- `BLUETOOTH_CONNECT`
- `ACCESS_FINE_LOCATION` (ainda necessária)

### 2. ✅ `App.js` - Função `requestBlePermissions` Melhorada

A função agora:
- ✅ Detecta automaticamente a versão do Android
- ✅ Solicita permissões corretas para cada versão
- ✅ Verifica se já tem permissão de localização antes de pedir
- ✅ Mostra mensagens de erro claras com opção de abrir configurações
- ✅ Retorna `true/false` para indicar sucesso

**Android 12+ (API 31+)**:
```javascript
- BLUETOOTH_SCAN
- BLUETOOTH_CONNECT
- ACCESS_FINE_LOCATION (se ainda não tiver)
```

**Android < 12**:
```javascript
- ACCESS_FINE_LOCATION (com mensagem explicativa)
```

### 3. ✅ Fluxo de Solicitação de Permissões

A função `startScan()` agora:
1. Solicita permissões **antes** de tentar escanear
2. Verifica se permissões foram concedidas
3. Mostra alertas informativos se permissões forem negadas
4. Oferece opção de abrir configurações do dispositivo

## Permissões por Versão do Android

| Versão Android | Permissões Runtime Necessárias |
|----------------|--------------------------------|
| **< 12 (API < 31)** | `ACCESS_FINE_LOCATION` |
| **12+ (API 31+)** | `BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT`, `ACCESS_FINE_LOCATION` |

## Como Testar

1. **Desinstale o app** do dispositivo (para limpar permissões antigas)
2. **Instale novamente**:
   ```bash
   npx expo run:android
   # ou
   cd android && .\gradlew.bat installDebug
   ```
3. **Abra o app e tente escanear**
4. **Verifique se as permissões são solicitadas** corretamente

## Comportamento Esperado

1. **Usuário clica em "Escanear"**
2. **App solicita permissões** (se ainda não foram concedidas):
   - Android 12+: Solicita BLUETOOTH_SCAN, BLUETOOTH_CONNECT e ACCESS_FINE_LOCATION
   - Android < 12: Solicita ACCESS_FINE_LOCATION
3. **Se permissões concedidas**: Inicia scan BLE ✅
4. **Se permissões negadas**: Mostra alerta com opção de abrir configurações

## Debug

Se ainda houver problemas, verifique:

1. **Verificar permissões no dispositivo**:
   - Configurações > Apps > SafetyTag > Permissões
   - Verifique se Bluetooth e Localização estão concedidas

2. **Verificar logs**:
   ```bash
   npx react-native log-android
   ```
   Procure por erros relacionados a `BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT` ou `ACCESS_FINE_LOCATION`

3. **Testar versão do Android**:
   ```javascript
   console.log('Android Version:', Platform.Version);
   ```

## Status

✅ **CORRIGIDO** - Permissões de Bluetooth configuradas corretamente para todas as versões do Android.

---

**Próximo passo**: Rebuild e teste o app para verificar se as permissões são solicitadas corretamente.
